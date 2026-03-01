import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Navbar from '../components/Navbar';
import ScoreRing from '../components/ScoreRing';
import { feedbackApi } from '../services/api';

const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001';

interface StreamSkill {
  skill: string;
  score: number;
  explanation: string;
  partial?: string;
  done: boolean;
}

export default function FeedbackPage() {
  const { interviewId } = useParams<{ interviewId: string }>();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('Connecting...');
  const [skills, setSkills] = useState<StreamSkill[]>([]);
  const [summaryPartial, setSummaryPartial] = useState('');
  const [streamDone, setStreamDone] = useState(false);
  const esRef = useRef<EventSource | null>(null);

  // Once stream is done, fetch the finalized feedback from cache or server
  const { data: feedback } = useQuery({
    queryKey: ['feedback', interviewId],
    queryFn: () => feedbackApi.get(interviewId!),
    enabled: streamDone,
  });

  // Fallback mutation if SSE fails
  const generateMutation = useMutation({
    mutationFn: () => feedbackApi.generate(interviewId!),
    onSuccess: (data) => {
      queryClient.setQueryData(['feedback', interviewId], data);
      setStreamDone(true);
    },
  });

  useEffect(() => {
    if (!interviewId) return;
    const token = localStorage.getItem('token');

    const es = new EventSource(`${API_URL}/api/feedback/stream/${interviewId}?token=${token}`);
    esRef.current = es;

    es.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === 'status') {
          setStatus(msg.message);
        } else if (msg.type === 'skill_partial') {
          setSkills((prev) => {
            const exists = prev.find((s) => s.skill === msg.skill);
            if (exists) return prev.map((s) => s.skill === msg.skill ? { ...s, partial: msg.partial } : s);
            return [...prev, { skill: msg.skill, score: msg.score, explanation: '', partial: msg.partial, done: false }];
          });
        } else if (msg.type === 'skill_done') {
          setSkills((prev) => {
            const exists = prev.find((s) => s.skill === msg.skill);
            if (exists) return prev.map((s) => s.skill === msg.skill ? { ...s, explanation: msg.explanation, partial: undefined, done: true } : s);
            return [...prev, { skill: msg.skill, score: msg.score, explanation: msg.explanation, done: true }];
          });
        } else if (msg.type === 'summary_partial') {
          setSummaryPartial(msg.partial);
        } else if (msg.type === 'complete') {
          queryClient.setQueryData(['feedback', interviewId], msg.feedback);
          setStreamDone(true);
          es.close();
        } else if (msg.type === 'error') {
          es.close();
          generateMutation.mutate();
        }
      } catch {}
    };

    es.onerror = () => {
      es.close();
      generateMutation.mutate();
    };

    return () => es.close();
  }, [interviewId]);

  const displaySkills: StreamSkill[] = feedback
    ? feedback.scores.map((s: any) => ({ ...s, done: true }))
    : skills;

  const avg = displaySkills.length
    ? Math.round(displaySkills.reduce((a, s) => a + s.score, 0) / displaySkills.length)
    : 0;

  const isDone = streamDone && !!feedback;

  return (
    <div className='layout'>
      <Navbar />
      <main className='main-content'>
        <div className='feedback-header'>
          {isDone
            ? <div className='feedback-badge'>✓ Analysis Complete</div>
            : <div className='feedback-badge streaming'>⟳ Analysing...</div>
          }
          <div className='page-title'>Your <em>Feedback</em></div>
          <p className='page-desc'>{isDone ? "Here's how you performed" : status}</p>
        </div>

        {displaySkills.length > 0 ? (
          <div className='skills-grid'>
            {displaySkills.map((s) => (
              <div className={`skill-card ${s.done ? 'revealed' : 'streaming'}`} key={s.skill}>
                <div className='skill-header'>
                  <div className='skill-name'>{s.skill}</div>
                  <ScoreRing score={s.score} />
                </div>
                <p className='skill-explanation'>
                  {s.done ? s.explanation : (s.partial || '')}
                  {!s.done && <span className='cursor-blink'>|</span>}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className='analyzing-placeholder'>
            <div className='analyzing-dots'><span /><span /><span /></div>
            <p>{status}</p>
          </div>
        )}

        {(summaryPartial || feedback?.overallSummary) && (
          <div className='summary-card'>
            <div className='summary-title'>
              Overall Summary{isDone && avg ? ` — ${avg}/100` : ''}
            </div>
            <p className='summary-text'>
              {feedback?.overallSummary || summaryPartial}
              {!feedback?.overallSummary && summaryPartial && <span className='cursor-blink'>|</span>}
            </p>
          </div>
        )}

        {isDone && (
          <div style={{ display: 'flex', gap: '16px' }}>
            <Link to='/' className='btn btn-primary' style={{ textDecoration: 'none', display: 'inline-flex', padding: '14px 28px' }}>
              Take Another Interview
            </Link>
            <Link to='/history' className='btn btn-ghost' style={{ textDecoration: 'none' }}>
              View History
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
