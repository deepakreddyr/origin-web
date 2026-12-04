import React from 'react';
import { motion } from 'framer-motion';
import SectionHeading from './SectionHeading';
import { body, heading } from './constants';
import { fadeUp, stagger, viewport } from './motion';

const benefits = [
  {
    title: 'The Brand Collective',
    tag: 'Good chemistry. Great collaborations.',
    text: 'Work with us on exclusive launches, seasonal campaigns, special projects and longer-term creative partnerships.'
  },
  {
    title: 'Produce for Posts',
    tag: 'We bring the produce. You bring the plot.',
    text: 'A selection of Origin Fresh favourites, delivered to your doorstep, in exchange for content with your own spin.'
  },
  {
    title: 'The Affiliate Club',
    tag: 'Your influence has excellent taste.',
    text: 'Get your own referral link and earn a commission on every eligible purchase made through it.'
  },
  {
    title: 'The Fresh Drop',
    tag: 'A little surprise. A lot of freshness.',
    text: 'Seasonal produce boxes, early access to new arrivals and occasional surprises for selected partners.'
  }
];

const CreatorBenefits = () => (
  <section className="px-6 py-16 md:py-24">
    <div className="max-w-[960px] mx-auto">
      <SectionHeading
        title="A few ways to make things interesting."
        subtitle="From one-off content projects to ongoing partnerships, find a way to work with Origin Fresh that suits your style."
      />
      <motion.div
        variants={stagger(0.12)}
        initial="hidden"
        whileInView="show"
        viewport={viewport}
        className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2"
      >
        {benefits.map(({ title, tag, text }) => (
          <motion.div key={title} variants={fadeUp} className="border-t border-[#231f20]/15 pt-6">
            <p className="text-[24px] text-[#231f20] font-[500]" style={heading}>
              {title}
            </p>
            <p className="mt-1 text-[15px] text-[#619269]" style={body}>
              {tag}
            </p>
            <p className="mt-3 text-[15px] text-[#231f20]/70" style={body}>
              {text}
            </p>
          </motion.div>
        ))}
      </motion.div>
      <p className="mt-12 text-center text-[13px] text-[#231f20]/50" style={body}>
        Participation, selection and rewards are subject to programme eligibility and availability.
      </p>
    </div>
  </section>
);

export default CreatorBenefits;
