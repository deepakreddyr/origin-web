import React, { FC } from 'react';
import { ArrowRight } from 'lucide-react';

// Basket products open the basket sheet instead of adding directly, so every listing shows "View →"
const BasketViewButton: FC<{
  onClick: (e: React.MouseEvent) => void;
  variant?: 'link' | 'cta';
  label?: string;
}> = ({ onClick, variant = 'link', label = 'View' }) => {
  if (variant === 'cta') {
    return (
      <button
        type="button"
        onClick={onClick}
        className="bg-primary text-black font-[SofiaPro] font-bold px-6 py-3 rounded-full hover:bg-yellow-400 transition-colors whitespace-nowrap flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/30"
      >
        {label}
        <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center justify-center gap-[.3vw] mob:gap-[1vw] h-[2.5vw] mob:h-[8.5vw] px-[.5vw] mob:px-[1vw] font-[SofiaPro] text-[1.1vw] mob:text-[4vw] font-semibold text-[#25874D] rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#25874D]/30"
    >
      {label}
      <ArrowRight
        className="w-[1.2vw] h-[1.2vw] mob:w-[4.4vw] mob:h-[4.4vw] transition-transform group-hover:translate-x-0.5"
        strokeWidth={2.5}
        aria-hidden="true"
      />
    </button>
  );
};

export default BasketViewButton;
