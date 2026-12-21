import React from 'react';

/**
 * The journey's small design system: one button size, one control size, one type scale.
 * Mobile-first; `sm:` (600px) switches to the desktop sizes.
 */

export const sans = { fontFamily: 'SofiaPro' } as const;
export const serif = { fontFamily: 'Recoleta' } as const;

type ButtonVariant = 'primary' | 'secondary' | 'cta';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-[#132B1E] text-white hover:bg-[#1E3F2F] disabled:bg-[#D9D3C6]',
  secondary: 'bg-white text-[#132B1E] border border-[#E5E0D5] hover:border-[#C9C2B2] disabled:text-[#C9C2B2]',
  cta: 'bg-[#FAC510] text-[#132B1E] hover:bg-[#EDB90A] disabled:bg-[#F3E2A3]'
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', className = '', style, ...props }) => (
  <button
    type="button"
    {...props}
    className={`h-11 sm:h-12 px-6 rounded-full inline-flex items-center justify-center gap-2 whitespace-nowrap text-[14px] sm:text-[15px] font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${BUTTON_VARIANTS[variant]} ${className}`}
    style={{ ...sans, ...style }}
  />
);

interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
  hint?: string;
  disabled?: boolean;
}

interface SegmentedProps<T extends string | number> {
  options: SegmentedOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  ariaLabel: string;
  activeColor?: string;
  // grid columns class; defaults to one row for up to three options
  columns?: string;
}

const DEFAULT_COLUMNS: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' };

// Equal-width choice control used for size, plan and continent
export const Segmented = <T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  activeColor = '#132B1E',
  columns
}: SegmentedProps<T>) => (
  <div
    role="radiogroup"
    aria-label={ariaLabel}
    className={`grid gap-2 ${columns || DEFAULT_COLUMNS[options.length] || 'grid-cols-2'}`}
  >
    {options.map((option) => {
      const isActive = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={isActive}
          disabled={option.disabled}
          onClick={() => onChange(option.value)}
          className={`min-h-[40px] sm:min-h-[44px] px-2 py-2 rounded-[12px] border flex flex-col items-center justify-center text-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            isActive ? 'text-white' : 'bg-white text-[#132B1E] border-[#E5E0D5] hover:border-[#C9C2B2]'
          }`}
          style={{ ...sans, ...(isActive ? { background: activeColor, borderColor: activeColor } : {}) }}
        >
          <span className="text-[13px] sm:text-[14px] font-semibold leading-tight">{option.label}</span>
          {option.hint && (
            <span
              className={`text-[11px] sm:text-[12px] leading-tight mt-0.5 ${isActive ? 'text-white/70' : 'text-[#7A837A]'}`}
            >
              {option.hint}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

export const Label: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <span
    className={`block text-[12px] uppercase tracking-[0.08em] font-semibold text-[#7A837A] ${className}`}
    style={sans}
  >
    {children}
  </span>
);

export const StepTitle: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => (
  <div className="mb-5 sm:mb-8">
    <h1 className="text-[#132B1E] text-[24px] sm:text-[32px] leading-[1.15] font-semibold" style={serif}>
      {title}
    </h1>
    {subtitle && (
      <p className="text-[#556057] text-[14px] sm:text-[15px] mt-1.5" style={sans}>
        {subtitle}
      </p>
    )}
  </div>
);

// Marks the hidden harvest as a free add-on
export const FreePill: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    className={`shrink-0 inline-flex items-center h-6 px-2.5 rounded-full bg-[#E8F3EC] text-[#1E6B45] text-[11px] font-bold uppercase tracking-[0.08em] ${className}`}
    style={sans}
  >
    Free
  </span>
);

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white rounded-[16px] border border-[#ECE7DC] ${className}`}>{children}</div>
);
