import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Observable, Subject } from 'rxjs';
import { MessageEvent } from '@nestjs/common';
import OpenAI from 'openai';
import { Feedback, FeedbackDocument } from './feedback.schema';
import { Interview, InterviewDocument } from '../interview/interview.schema';

const SYSTEM_PROMPT = `You are an expert interview coach analyzing a candidate's chat interview responses.
Evaluate the candidate across exactly 3 skills: Communication, Problem Solving, and Empathy.

For each skill, provide:
- A score from 0 to 100 (integer)
- A 2-3 sentence explanation in simple, encouraging language aimed directly at the candidate

Also provide an overall summary (2-3 sentences).

Respond ONLY with valid JSON in this exact format, no markdown, no extra text:
{
  "scores": [
    { "skill": "Communication", "score": 75, "explanation": "..." },
    { "skill": "Problem Solving", "score": 68, "explanation": "..." },
    { "skill": "Empathy", "score": 82, "explanation": "..." }
  ],
  "overallSummary": "..."
}`;

function buildUserPrompt(qa: { question: string; answer: string }[]): string {
  const transcript = qa
    .map((item, i) => `Q${i + 1}: ${item.question}\nA${i + 1}: ${item.answer}`)
    .join('\n\n');
  return `Please analyze the following interview transcript:\n\n${transcript}`;
}

function mockAnalyze(qa: { question: string; answer: string }[]) {
  const totalChars = qa.reduce((sum, item) => sum + item.answer.length, 0);
  const avg = totalChars / Math.max(qa.length, 1);
  const c = Math.min(100, Math.max(20, Math.round(40 + (avg / 50) * 30 + Math.random() * 20)));
  const p = Math.min(100, Math.max(20, Math.round(35 + (avg / 60) * 35 + Math.random() * 20)));
  const e = Math.min(100, Math.max(20, Math.round(30 + (avg / 40) * 40 + Math.random() * 20)));
  return {
    scores: [
      { skill: 'Communication', score: c, explanation: c >= 70 ? 'Excellent communication. You expressed ideas clearly with great structure.' : 'Good communication overall. Try to add more structure and specific examples.' },
      { skill: 'Problem Solving', score: p, explanation: p >= 70 ? 'Strong analytical thinking and methodical approach.' : 'Good instincts. Elaborate more on your step-by-step reasoning.' },
      { skill: 'Empathy', score: e, explanation: e >= 70 ? 'Great awareness of team dynamics and others perspectives.' : 'Show more consideration for stakeholder and team perspectives.' },
    ],
    overallSummary: Math.round((c + p + e) / 3) >= 70
      ? 'Strong performance across all areas. You demonstrated solid readiness for this role.'
      : 'Good foundation with clear growth areas. Focus on detailed, structured responses.',
  };
}

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);
  private openai: OpenAI | null = null;

  constructor(
    @InjectModel(Feedback.name) private feedbackModel: Model<FeedbackDocument>,
    @InjectModel(Interview.name) private interviewModel: Model<InterviewDocument>,
  ) {
    if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'sk-your-openai-api-key-here') {
      this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      this.logger.log('OpenAI integration enabled');
    } else {
      this.logger.warn('OPENAI_API_KEY not set — using mock analysis');
    }
  }

  private async analyzeWithOpenAI(qa: { question: string; answer: string }[]) {
    const response = await this.openai!.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildUserPrompt(qa) },
      ],
      temperature: 0.7,
      max_tokens: 800,
    });

    const text = response.choices[0]?.message?.content || '';
    const parsed = JSON.parse(text.trim());
    return parsed as { scores: { skill: string; score: number; explanation: string }[]; overallSummary: string };
  }

  async generateFeedback(interviewId: string, userId: string) {
    const interview = await this.interviewModel.findOne({ _id: interviewId, userId, status: 'completed' });
    if (!interview) throw new NotFoundException('Completed interview not found');

    const existing = await this.feedbackModel.findOne({ interviewId });
    if (existing) return existing;

    let analysis;
    if (this.openai) {
      try {
        analysis = await this.analyzeWithOpenAI(interview.qa);
      } catch (err) {
        this.logger.error('OpenAI failed, falling back to mock', err.message);
        analysis = mockAnalyze(interview.qa);
      }
    } else {
      analysis = mockAnalyze(interview.qa);
    }

    return this.feedbackModel.create({ interviewId, userId, ...analysis });
  }

  streamFeedback(interviewId: string, userId: string): Observable<MessageEvent> {
    const subject = new Subject<MessageEvent>();

    const run = async () => {
      try {
        const interview = await this.interviewModel.findOne({ _id: interviewId, userId, status: 'completed' });
        if (!interview) {
          subject.next({ data: JSON.stringify({ type: 'error', message: 'Interview not found' }) });
          subject.complete();
          return;
        }

        let feedback = await this.feedbackModel.findOne({ interviewId });

        if (!feedback) {
          subject.next({ data: JSON.stringify({ type: 'status', message: this.openai ? 'Sending to AI for analysis...' : 'Analysing your responses...' }) });
          await delay(400);

          let analysis;

          if (this.openai) {
            // Use OpenAI streaming
            analysis = await this.streamOpenAI(interview.qa, subject);
          } else {
            // Mock streaming fallback
            analysis = await this.streamMock(interview.qa, subject);
          }

          feedback = await this.feedbackModel.create({ interviewId, userId, ...analysis });
        }

        subject.next({ data: JSON.stringify({ type: 'complete', feedback }) });
        subject.complete();
      } catch (err) {
        this.logger.error('Stream error', err.message);
        subject.next({ data: JSON.stringify({ type: 'error', message: err.message }) });
        subject.complete();
      }
    };

    run();
    return subject.asObservable();
  }

  private async streamOpenAI(qa: { question: string; answer: string }[], subject: Subject<MessageEvent>) {
    subject.next({ data: JSON.stringify({ type: 'status', message: 'AI is reading your answers...' }) });

    // Use non-streaming call but fake word-by-word streaming of the result
    let analysis: any;
    try {
      analysis = await this.analyzeWithOpenAI(qa);
    } catch (err) {
      this.logger.error('OpenAI error, falling back to mock', err.message);
      return this.streamMock(qa, subject);
    }

    // Stream each skill word by word
    for (const score of analysis.scores) {
      subject.next({ data: JSON.stringify({ type: 'status', message: `Evaluating ${score.skill}...` }) });
      await delay(300);

      const words = score.explanation.split(' ');
      let partial = '';
      for (const word of words) {
        partial += (partial ? ' ' : '') + word;
        subject.next({ data: JSON.stringify({ type: 'skill_partial', skill: score.skill, score: score.score, partial }) });
        await delay(35);
      }
      subject.next({ data: JSON.stringify({ type: 'skill_done', skill: score.skill, score: score.score, explanation: score.explanation }) });
      await delay(200);
    }

    subject.next({ data: JSON.stringify({ type: 'status', message: 'Writing summary...' }) });
    await delay(300);

    const summaryWords = analysis.overallSummary.split(' ');
    let partialSummary = '';
    for (const word of summaryWords) {
      partialSummary += (partialSummary ? ' ' : '') + word;
      subject.next({ data: JSON.stringify({ type: 'summary_partial', partial: partialSummary }) });
      await delay(40);
    }

    return analysis;
  }

  private async streamMock(qa: { question: string; answer: string }[], subject: Subject<MessageEvent>) {
    await delay(800);
    const analysis = mockAnalyze(qa);

    for (const score of analysis.scores) {
      subject.next({ data: JSON.stringify({ type: 'status', message: `Evaluating ${score.skill}...` }) });
      await delay(600);

      const words = score.explanation.split(' ');
      let partial = '';
      for (const word of words) {
        partial += (partial ? ' ' : '') + word;
        subject.next({ data: JSON.stringify({ type: 'skill_partial', skill: score.skill, score: score.score, partial }) });
        await delay(40);
      }
      subject.next({ data: JSON.stringify({ type: 'skill_done', skill: score.skill, score: score.score, explanation: score.explanation }) });
      await delay(300);
    }

    subject.next({ data: JSON.stringify({ type: 'status', message: 'Generating overall summary...' }) });
    await delay(600);

    const summaryWords = analysis.overallSummary.split(' ');
    let partialSummary = '';
    for (const word of summaryWords) {
      partialSummary += (partialSummary ? ' ' : '') + word;
      subject.next({ data: JSON.stringify({ type: 'summary_partial', partial: partialSummary }) });
      await delay(50);
    }

    return analysis;
  }

  async getFeedback(interviewId: string, userId: string) {
    const feedback = await this.feedbackModel.findOne({ interviewId, userId });
    if (!feedback) throw new NotFoundException('Feedback not found');
    return feedback;
  }

  async getAllFeedbackByUser(userId: string) {
    return this.feedbackModel.find({ userId }).populate('interviewId').sort({ createdAt: -1 });
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
