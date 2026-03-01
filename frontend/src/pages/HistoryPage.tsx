import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Navbar from '../components/Navbar';
import { feedbackApi } from '../services/api';
import { Feedback } from '../types';

export default function HistoryPage() {
  const { data: history = [], isLoading, isError } = useQuery({
    queryKey: ['feedback-history'],
    queryFn: feedbackApi.getAll,
  });

  if (isLoading) return <div className='loading-screen'><div className='spinner' /></div>;

  return (
    <div className='layout'>
      <Navbar />
      <main className='main-content'>
        <div className='interview-header'>
          <div className='page-title'>Interview <em>History</em></div>
          <p className='page-desc'>Review your past interviews and track your progress</p>
        </div>

        {isError && (
          <div className='error-msg'>Failed to load history. Please refresh.</div>
        )}

        {history.length === 0 ? (
          <div className='empty-state'>
            <div className='empty-icon'>📋</div>
            <div className='empty-title'>No interviews yet</div>
            <p style={{ marginBottom: '24px' }}>Complete your first interview to see results here.</p>
            <Link to='/' className='btn btn-primary' style={{ textDecoration: 'none', display: 'inline-flex' }}>
              Start Interview
            </Link>
          </div>
        ) : (
          <div className='history-grid'>
            {(history as Feedback[]).map((fb) => {
              const avg = Math.round(fb.scores.reduce((a, s) => a + s.score, 0) / fb.scores.length);
              return (
                <Link to={`/feedback/${fb.interviewId._id}`} key={fb._id} className='history-card'>
                  <div>
                    <div className='history-date'>
                      {new Date(fb.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric', month: 'long', day: 'numeric',
                      })}
                    </div>
                    <div className='history-status'><span>●</span> Completed</div>
                  </div>
                  <div className='history-scores'>
                    {fb.scores.map((s) => (
                      <div className='mini-score' key={s.skill}>
                        <div className='mini-score-val'>{s.score}</div>
                        <div className='mini-score-label'>{s.skill.split(' ')[0]}</div>
                      </div>
                    ))}
                    <div className='mini-score'>
                      <div className='mini-score-val' style={{ color: 'var(--accent)' }}>{avg}</div>
                      <div className='mini-score-label'>Average</div>
                    </div>
                  </div>
                  <span style={{ color: 'var(--accent)', fontSize: '20px' }}>→</span>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
