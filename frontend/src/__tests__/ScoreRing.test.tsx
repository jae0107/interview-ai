import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import ScoreRing from '../components/ScoreRing';

describe('ScoreRing', () => {
  it('renders the score value', () => {
    render(<ScoreRing score={75} />);
    expect(screen.getByText('75')).toBeInTheDocument();
  });

  it('renders with a custom size', () => {
    const { container } = render(<ScoreRing score={50} size={80} />);
    const ring = container.querySelector('.score-ring');
    expect(ring).toHaveStyle({ width: '80px', height: '80px' });
  });

  it('renders green color for high scores', () => {
    render(<ScoreRing score={80} />);
    const label = screen.getByText('80');
    expect(label).toHaveStyle({ color: '#4ade80' });
  });
});
