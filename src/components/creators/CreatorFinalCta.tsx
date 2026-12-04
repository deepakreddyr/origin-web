import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { body, heading } from './constants';
import { fadeUp, spring, stagger, viewport } from './motion';

const CreatorFinalCta = () => (
  <section className="px-6 pb-16 md:pb-24">
    <motion.div
      variants={stagger(0.12)}
      initial="hidden"
      whileInView="show"
      viewport={viewport}
      className="max-w-[1200px] mx-auto bg-[#231f20] rounded-[32px] md:rounded-[48px] px-6 py-14 md:py-20 text-center"
    >
      <motion.h2
        variants={fadeUp}
        className="max-w-[720px] mx-auto text-[30px] md:text-[48px] text-[#FAF7F0] font-[500]"
        style={heading}
      >
        Good stories deserve a good starting point.
      </motion.h2>
      <motion.p variants={fadeUp} className="mt-4 text-[16px] md:text-[18px] text-[#FAF7F0]/70" style={body}>
        Make yours with Origin Fresh.
      </motion.p>
      <motion.div variants={fadeUp} className="mt-8">
        <motion.a
          href="#apply"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          transition={spring}
          className="group inline-flex items-center justify-center gap-2 bg-[#fac510] text-[#231f20] rounded-full px-8 py-3.5 text-[15px] font-[700]"
          style={body}
        >
          Join the Creator Club
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1.5" />
        </motion.a>
      </motion.div>
      <motion.p variants={fadeUp} className="mt-12 text-[16px] text-[#FAF7F0]/60" style={heading}>
        For palates that don&apos;t do ordinary.
      </motion.p>
    </motion.div>
  </section>
);

export default CreatorFinalCta;
