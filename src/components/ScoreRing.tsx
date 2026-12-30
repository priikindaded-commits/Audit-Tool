interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function getScoreTone(score: number): { stroke: string; text: string; label: string } {
  if (score >= 75) return { stroke: '#16A34A', text: 'text-[#15803D]', label: 'Strong' };
  if (score >= 50) return { stroke: '#D97706', text: 'text-[#B45309]', label: 'Needs Work' };
  return { stroke: '#DC2626', text: 'text-[#B91C1C]', label: 'Critical' };
}

export function ScoreRing({ score, size = 84, strokeWidth = 7, label }: ScoreRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;
  const tone = getScoreTone(clamped);

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tone.stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-xl font-semibold tracking-tight text-[#111827] tabular-nums leading-none">
          {clamped}
        </span>
        {label && <span className="mt-1 text-[10px] font-medium text-slate-500">{label}</span>}
      </div>
    </div>
  );
}
