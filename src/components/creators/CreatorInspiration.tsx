import React from 'react';
import { motion } from 'framer-motion';
import SectionHeading from './SectionHeading';
import { body, heading } from './constants';
import { fadeUp, stagger, viewport } from './motion';

const ideas = [
  {
    title: 'The First Bite',
    text: 'Tasting sessions, food discoveries, product reviews and honest first impressions.'
  },
  {
    title: 'The Kitchen Experiment',
    text: 'Recipe collaborations, flavour pairings and unexpected ingredients finding their way into something delicious.'
  },
  {
    title: 'The Everyday Edit',
    text: 'Breakfasts, snacks, little rituals and lifestyle content that makes everyday moments more interesting.'
  },
  {
    title: 'The Art of Hosting',
    text: 'Grazing tables, beautiful spreads, entertaining ideas and seasonal tablescapes.'
  },
  {
    title: 'The Seasonal Obsession',
    text: 'Seasonal favourites, new arrivals and the ingredients inspiring your next creation.'
  }
];

const CreatorInspiration = () => (
  <section className="px-6 py-16 md:py-24">
    <div className="max-w-[960px] mx-auto">
      <SectionHeading
        title="The produce is extraordinary. The possibilities are yours."
        subtitle="A tasting worth filming. A recipe worth recreating. A table worth gathering around."
      />
      <motion.ul
        variants={stagger(0.1)}
        initial="hidden"
        whileInView="show"
        viewport={viewport}
        className="mt-12 border-t border-[#231f20]/15"
      >
        {ideas.map((idea) => (
          <motion.li
            key={idea.title}
            variants={fadeUp}
            className="grid gap-2 md:grid-cols-[280px_1fr] md:gap-10 py-6 border-b border-[#231f20]/15"
          >
            <p className="text-[22px] text-[#231f20] font-[500]" style={heading}>
              {idea.title}
            </p>
            <p className="text-[15px] text-[#231f20]/70 md:pt-1" style={body}>
              {idea.text}
            </p>
          </motion.li>
        ))}
      </motion.ul>
      <p className="mt-12 text-center text-[22px] md:text-[26px] text-[#619269]" style={heading}>
        Your style. Your format. Your story.
      </p>
    </div>
  </section>
);

export default CreatorInspiration;
