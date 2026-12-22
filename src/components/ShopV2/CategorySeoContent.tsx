import React from 'react';
import { SeoFaqItem } from '@/utilities/types';

interface CategoryIntroProps {
  heading?: string | null;
  fallbackHeading: string;
  intro?: string | null;
}

// Heading + intro above the product grid, for search engines only: both are always rendered visually
// hidden so they never change the category page layout. The <h1> falls back to the category name, so
// every category page has exactly one.
export const CategoryIntro = ({ heading, fallbackHeading, intro }: CategoryIntroProps) => {
  const paragraphs = (intro || '')
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <section className="sr-only">
      <h1>{heading || fallbackHeading}</h1>
      {paragraphs.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </section>
  );
};

interface CategoryFaqProps {
  faq?: SeoFaqItem[] | null;
}

// FAQ shown below the product grid. Answers stay in the HTML while collapsed (<details>).
export const CategoryFaq = ({ faq }: CategoryFaqProps) => {
  if (!faq || faq.length === 0) return null;

  return (
    <section className="flex flex-col gap-[1vw] mob:gap-[3vw] w-full pt-[3vw] mob:pt-[8vw]">
      <h2 className="font-[Recoleta] font-semibold text-[1.8vw] mob:text-[5.5vw] text-[#231F20]">
        Frequently asked questions
      </h2>
      <div className="flex flex-col">
        {faq.map((item, index) => (
          <details key={index} className="border-b border-[#e5e5e5] py-[1vw] mob:py-[3vw]">
            <summary className="cursor-pointer font-[SofiaPro] font-semibold text-[1.1vw] mob:text-[4vw] text-[#231F20]">
              {item.question}
            </summary>
            <p className="pt-[.6vw] mob:pt-[2vw] font-[SofiaPro] text-[1vw] mob:text-[3.8vw] leading-[1.5] text-[#4a4a4a]">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
};
