import React from 'react';
import { JOURNEY_STEPS } from './types';
import { sans } from './ui';

interface JourneyHeaderProps {
  step: number; // 1-based
  maxReachable: number;
  onBack: () => void;
  onStepClick: (step: number) => void;
}

const JourneyHeader: React.FC<JourneyHeaderProps> = ({ step, maxReachable, onBack, onStepClick }) => (
  <div className="flex items-center justify-between gap-4 py-4 sm:py-6" style={sans}>
    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-2 h-10 -ml-2 px-2 rounded-full text-[#132B1E] text-[14px] font-semibold hover:bg-[#F4EFE6] transition-colors cursor-pointer"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="M15 18l-6-6 6-6" />
      </svg>
      {step === 1 ? 'Subscription box' : 'Back'}
    </button>

    <nav aria-label="Progress">
      {/* phones: compact counter */}
      <span className="sm:hidden text-[#7A837A] text-[13px] font-semibold">
        {step} / {JOURNEY_STEPS.length} · <span className="text-[#132B1E]">{JOURNEY_STEPS[step - 1]}</span>
      </span>
      <ol className="hidden sm:flex items-center gap-3">
        {JOURNEY_STEPS.map((label, index) => {
          const number = index + 1;
          const isCurrent = number === step;
          const isDone = number < step;
          const isReachable = number <= maxReachable;
          return (
            <li key={label} className="flex items-center gap-3">
              {index > 0 && <span className="w-8 h-px bg-[#E5E0D5]" aria-hidden="true" />}
              <button
                type="button"
                disabled={!isReachable}
                onClick={() => onStepClick(number)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`inline-flex items-center gap-2 text-[14px] font-semibold transition-colors disabled:cursor-not-allowed ${
                  isCurrent
                    ? 'text-[#132B1E]'
                    : isReachable
                      ? 'text-[#7A837A] hover:text-[#132B1E] cursor-pointer'
                      : 'text-[#C9C2B2]'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-[12px] flex items-center justify-center border ${
                    isCurrent || isDone ? 'bg-[#132B1E] border-[#132B1E] text-white' : 'border-[#D9D3C6]'
                  }`}
                >
                  {number}
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  </div>
);

export default JourneyHeader;
