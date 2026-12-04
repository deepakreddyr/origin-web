import React from 'react';
import { motion } from 'framer-motion';
import SectionHeading from './SectionHeading';
import { body, heading } from './constants';
import { fadeUp, stagger, viewport } from './motion';

const paragraphs = [
  'Some things are better when shared: a brilliant find, a new favourite ingredient or a fresh take on the everyday.',
  "At Origin Fresh, we celebrate the world of food in all its variety, from familiar favourites to global finds. We're bringing together creators who share that appreciation and love expressing it in their own way.",
  "Whether you're a food storyteller, home chef, lifestyle creator or someone who loves bringing ideas to life, there's room for your kind of creativity here."
];

const CreatorIntro = () => (
  <section className="px-6 py-16 md:py-24">
    <div className="max-w-[760px] mx-auto">
      <SectionHeading title="Not your usual creator club." />
      <motion.div
        variants={stagger(0.12)}
        initial="hidden"
        whileInView="show"
        viewport={viewport}
        className="mt-8 space-y-4 text-center"
      >
        {paragraphs.map((text) => (
          <motion.p key={text} variants={fadeUp} className="text-[15px] md:text-[17px] text-[#231f20]/70" style={body}>
            {text}
          </motion.p>
        ))}
        <motion.p variants={fadeUp} className="pt-4 text-[22px] md:text-[26px] text-[#619269]" style={heading}>
          Good finds. Great stories. Even better company.
        </motion.p>
      </motion.div>
    </div>
  </section>
);

export default CreatorIntro;
