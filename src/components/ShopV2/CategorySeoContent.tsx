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

// FAQ below the product grid, for search engines only: rendered visually hidden like the intro, so it
// never changes the category page layout.
export const CategoryFaq = ({ faq }: CategoryFaqProps) => {
  if (!faq || faq.length === 0) return null;

  return (
    <section className="sr-only">
      <h2>Frequently asked questions</h2>
      {faq.map((item, index) => (
        <div key={index}>
          <h3>{item.question}</h3>
          <p>{item.answer}</p>
        </div>
      ))}
    </section>
  );
};
