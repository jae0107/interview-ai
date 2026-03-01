interface Props {
  score: number;
  size?: number;
}

const getColor = (score: number) => {
  if (score >= 75) return '#4ade80';
  if (score >= 50) return '#6c63ff';
  if (score >= 30) return '#fbbf24';
  return '#f87171';
};

export default function ScoreRing({ score, size = 64 }: Props) {
  const r = (size / 2) - 5;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = getColor(score);

  return (
    <div className='score-ring' style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle className='bg' cx={size/2} cy={size/2} r={r} strokeWidth='4' />
        <circle
          className='fill'
          cx={size/2} cy={size/2} r={r}
          strokeWidth='4'
          stroke={color}
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
      <div className='score-label' style={{ color }}>
        {score}
      </div>
    </div>
  );
}
