import React, { useRef } from 'react';
import { motion, MotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import SectionHeading from './SectionHeading';
import { ArrowRight } from 'lucide-react';
import { body, heading } from './constants';
import { pop, spring, stagger, viewport } from './motion';

const steps = [
  { title: 'Say hello', text: 'Tell us who you are, what you create and where your audience finds you.' },
  {
    title: "Let's get acquainted",
    text: 'Our team reviews your profile, content and audience to identify suitable opportunities.'
  },
  {
    title: 'Get your fresh start',
    text: 'Once selected, receive your creator kit, referral link where applicable and the details you need for your collaboration.'
  },
  {
    title: 'Make something worth sharing',
    text: 'Bring your ideas to life, create your content and share it with your community.'
  },
  {
    title: 'Good things come around',
    text: 'Earn through eligible affiliate referrals and explore opportunities to work with us on future projects.'
  }
];

// Connector from this step's circle centre to the next one; fills as the section scrolls into view.
const Connector = ({ progress, index }: { progress: MotionValue<number>; index: number }) => {
  const fill = useTransform(progress, [index / (steps.length - 1), (index + 1) / (steps.length - 1)], [0, 1]);
  return (
    <>
      <span className="md:hidden absolute z-0 left-[21px] top-[22px] -bottom-10 w-[2px] bg-[#231f20]/15" />
      <motion.span
        style={{ scaleY: fill }}
        className="md:hidden absolute z-0 left-[21px] top-[22px] -bottom-10 w-[2px] bg-[#619269] origin-top"
      />
      <span className="hidden md:block absolute z-0 top-[21px] left-[22px] w-[calc(100%+24px)] h-[2px] bg-[#231f20]/15" />
      <motion.span
        style={{ scaleX: fill }}
        className="hidden md:block absolute z-0 top-[21px] left-[22px] w-[calc(100%+24px)] h-[2px] bg-[#619269] origin-left"
      />
    </>
  );
};

const CreatorHowItWorks = () => {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 60%'] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 20 });

  return (
    <section id="how" className="px-6 py-16 md:py-24 bg-white scroll-mt-24">
      <div className="max-w-[1200px] mx-auto">
        <SectionHeading
          title="Five steps. You're in."
          subtitle="Here's how to get started with the Origin Fresh Creator Programme."
        />
        <motion.ol
          ref={ref}
          variants={stagger(0.2)}
          initial="hidden"
          whileInView="show"
          viewport={viewport}
          className="relative mt-14 grid gap-10 md:grid-cols-5 md:gap-6"
        >
          {steps.map((step, i) => (
            <li key={step.title} className="relative flex md:block gap-5">
              {i < steps.length - 1 && <Connector progress={progress} index={i} />}
              <motion.span
                variants={pop}
                whileHover={{ scale: 1.2, rotate: 8 }}
                className="relative z-10 shrink-0 w-11 h-11 rounded-full border border-[#231f20] flex items-center justify-center text-[18px] text-[#231f20] bg-[#fac510] md:mb-6 cursor-default"
                style={heading}
              >
                {i + 1}
              </motion.span>
              <motion.div variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}>
                <p className="text-[22px] text-[#231f20] font-[500]" style={heading}>
                  {step.title}
                </p>
                <p className="mt-2 text-[15px] text-[#231f20]/70" style={body}>
                  {step.text}
                </p>
              </motion.div>
            </li>
          ))}
        </motion.ol>
        <div className="mt-14 text-center">
          <motion.a
            href="#apply"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            transition={spring}
            className="group inline-flex items-center justify-center gap-2 bg-[#231f20] text-[#FAF7F0] rounded-full px-8 py-3.5 text-[15px] font-[700]"
            style={body}
          >
            So, where do I sign up?
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1.5" />
          </motion.a>
        </div>
      </div>
    </section>
  );
};

export default CreatorHowItWorks;
