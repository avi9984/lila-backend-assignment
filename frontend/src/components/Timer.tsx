import React from 'react';

interface TimerProps {
  current: number;
  total: number;
}

export function Timer({ current, total }: TimerProps) {
  if (total === 0) return null;

  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? current / total : 0;
  const offset = circumference * (1 - ratio);
  const isDanger = current <= 10;

  return (
    <div className="timer-wrap">
      <div className={`timer-ring${isDanger ? ' danger' : ''}`}>
        <svg width="56" height="56" viewBox="0 0 56 56">
          <circle
            className="timer-ring__bg"
            cx="28" cy="28" r={radius}
            strokeWidth="4"
            fill="none"
          />
          <circle
            className="timer-ring__circle"
            cx="28" cy="28" r={radius}
            strokeWidth="4"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="timer-text">{current}</div>
      </div>
    </div>
  );
}
