import React from 'react';
import { body, heading } from '@/components/creators/constants';

// Small building blocks shared by the creator dashboard sections.

export const formatRupees = (amount: number) =>
  `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export const inputClass =
  'w-full bg-white border border-[#231f20]/15 rounded-[12px] px-4 py-2.5 text-[14px] text-[#231f20] placeholder:text-[#231f20]/40 focus:outline-none focus:border-[#231f20] transition-colors';

export const textButton =
  'text-[13px] text-[#231f20]/50 hover:text-[#231f20] disabled:opacity-40 whitespace-nowrap transition-colors';

export const Card = ({
  title,
  action,
  children
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <section className="bg-white rounded-[24px] p-6 md:p-8">
    {(title || action) && (
      <div className="flex items-center justify-between gap-4 mb-6">
        {title && (
          <h2 className="text-[20px] text-[#231f20]" style={heading}>
            {title}
          </h2>
        )}
        {action}
      </div>
    )}
    {children}
  </section>
);

/**
 * A row of headline numbers, divided by hairlines.
 */
export const Stats = ({ items }: { items: { label: string; value: string }[] }) => (
  <div className="grid grid-cols-3 bg-white rounded-[24px] divide-x divide-[#231f20]/10" style={body}>
    {items.map((item) => (
      <div key={item.label} className="px-4 py-6 md:px-8 md:py-7">
        <p className="text-[12px] text-[#231f20]/50">{item.label}</p>
        <p className="mt-1 text-[24px] md:text-[32px] text-[#231f20] tabular-nums" style={heading}>
          {item.value}
        </p>
      </div>
    ))}
  </div>
);

const PILL_STYLES: Record<string, string> = {
  approved: 'bg-[#CFE6D2] text-[#2f5d37]',
  paid: 'bg-[#E3EEF9] text-[#24507a]',
  pending: 'bg-[#fac510]/20 text-[#7a5d00]',
  reversed: 'bg-[#231f20]/8 text-[#231f20]/60'
};

export const Pill = ({ status, children }: { status: string; children: React.ReactNode }) => (
  <span
    className={`inline-block shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] first-letter:uppercase ${PILL_STYLES[status] || PILL_STYLES.reversed}`}
    style={body}
  >
    {children}
  </span>
);

export const Message = ({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) => (
  <div className="max-w-[480px] mx-auto text-center py-16" style={body}>
    <h1 className="text-[30px] text-[#231f20]" style={heading}>
      {title}
    </h1>
    <p className="mt-3 text-[15px] text-[#231f20]/70">{text}</p>
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export const primaryButton =
  'inline-flex items-center justify-center bg-[#231f20] text-[#FAF7F0] rounded-[12px] px-5 py-2.5 text-[14px] font-[700] hover:bg-black transition-colors disabled:opacity-50';
