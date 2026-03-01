import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Interview, InterviewDocument } from './interview.schema';
import { SubmitInterviewDto } from './interview.dto';

export const INTERVIEW_QUESTIONS = [
  'Tell me about yourself and your background in software development.',
  'Describe a challenging technical problem you solved recently. How did you approach it?',
  'How do you handle disagreements with team members about technical decisions?',
  'Walk me through how you would debug a performance issue in a production system.',
  'Where do you see yourself professionally in the next 3-5 years?',
];

@Injectable()
export class InterviewService {
  constructor(
    @InjectModel(Interview.name)
    private interviewModel: Model<InterviewDocument>,
  ) {}

  getQuestions() {
    return { questions: INTERVIEW_QUESTIONS };
  }

  async create(userId: string) {
    const interview = await this.interviewModel.create({ userId });
    return interview;
  }

  async submit(userId: string, dto: SubmitInterviewDto) {
    const interview = await this.interviewModel.findOneAndUpdate(
      { userId, status: 'in_progress' },
      { qa: dto.qa, status: 'completed' },
      { new: true, upsert: true },
    );
    return interview;
  }

  async findAllByUser(userId: string) {
    return this.interviewModel.find({ userId }).sort({ createdAt: -1 });
  }

  async findOne(id: string, userId: string) {
    const interview = await this.interviewModel.findOne({ _id: id, userId });
    if (!interview) throw new NotFoundException('Interview not found');
    return interview;
  }
}
