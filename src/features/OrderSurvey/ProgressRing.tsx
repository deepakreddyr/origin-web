import React from 'react';

interface Props {
  percent: number;
  size?: number;
}

const STROKE = 9;

const ProgressRing = ({ percent, size = 112 }: Props) => {
  const radius = (size - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percent));

  return (
    <div className="relative rounded-full bg-white" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="survey-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8BC53F" />
            <stop offset="100%" stopColor="#2E8B4A" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#EEEEEE" strokeWidth={STROKE} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#survey-ring)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped / 100)}
          style={{ transition: 'stroke-dashoffset 400ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-[#1b1f1d]">
        <span className="text-[30px] font-semibold leading-none">{Math.round(clamped)}</span>
        <span className="ml-[2px] mt-[8px] text-[16px] text-gray-400">%</span>
      </div>
    </div>
  );
};

export default ProgressRing;
