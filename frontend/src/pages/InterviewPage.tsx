import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Navbar from '../components/Navbar';
import { interviewApi, feedbackApi } from '../services/api';

export default function InterviewPage() {
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['questions'],
    queryFn: interviewApi.getQuestions,
    select: (d) => d.questions,
  });

  const questions = data ?? [];

  // Initialize answers when questions load
  if (questions.length > 0 && answers.length === 0) {
    setAnswers(new Array(questions.length).fill(''));
  }

  const submitMutation = useMutation({
    mutationFn: async () => {
      const qa = questions.map((question, i) => ({
        question,
        answer: answers[i],
        order: i,
      }));
      const interview = await interviewApi.submit(qa);
      await feedbackApi.generate(interview._id);
      await queryClient.refetchQueries({ queryKey: ['feedback-history'] });
      return interview._id;
    },
    onSuccess: (interviewId) => {navigate(`/feedback/${interviewId}`)},
  });

  if (isLoading) return <div className='loading-screen'><div className='spinner' /></div>;

  const isLast = current === questions.length - 1;
  const allAnswered = answers.length > 0 && answers.every((a) => a.trim().length > 0);
  const progress = questions.length > 0 ? ((current + 1) / questions.length) * 100 : 0;

  return (
    <div className='layout'>
      <Navbar />
      <main className='main-content'>
        <div className='interview-header'>
          <div className='page-title'>Your <em>AI Interview</em></div>
          <p className='page-desc'>Take your time. Answer honestly. There are no wrong answers.</p>
        </div>

        <div className='progress-bar-wrap'>
          <div className='progress-bar-fill' style={{ width: `${progress}%` }} />
        </div>

        <div className='question-card'>
          <div className='question-num'>Question {current + 1} of {questions.length}</div>
          <div className='question-text'>{questions[current]}</div>
          <textarea
            className='answer-area'
            value={answers[current] ?? ''}
            onChange={(e) => {
              const updated = [...answers];
              updated[current] = e.target.value;
              setAnswers(updated);
            }}
            placeholder='Type your answer here...'
          />
        </div>

        <div className='question-nav'>
          <div>
            {current > 0 && (
              <button className='btn btn-ghost' onClick={() => setCurrent(current - 1)}>
                ← Back
              </button>
            )}
          </div>

          <div className='question-dots'>
            {questions.map((_, i) => (
              <div
                key={i}
                className={`dot ${i === current ? 'active' : answers[i]?.trim() ? 'done' : ''}`}
                onClick={() => setCurrent(i)}
                style={{ cursor: 'pointer' }}
              />
            ))}
          </div>

          {isLast ? (
            <button
              className='btn-submit'
              onClick={() => submitMutation.mutate()}
              disabled={!allAnswered || submitMutation.isPending}
            >
              {submitMutation.isPending ? 'Analysing...' : 'Submit & Get Feedback →'}
            </button>
          ) : (
            <button
              className='btn-next'
              onClick={() => setCurrent(current + 1)}
              disabled={!answers[current]?.trim()}
            >
              Next →
            </button>
          )}
        </div>

        {submitMutation.isError && (
          <div className='error-msg' style={{ marginTop: '16px' }}>
            Something went wrong. Please try again.
          </div>
        )}
      </main>
    </div>
  );
}
