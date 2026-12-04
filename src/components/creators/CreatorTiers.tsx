import React, { useEffect, useRef } from 'react';
import { animate, motion, useInView } from 'framer-motion';
import SectionHeading from './SectionHeading';
import { body, heading } from './constants';
import { fadeUp, stagger, viewport } from './motion';

const tiers = [
  {
    name: 'Nano',
    nick: 'The Nano Crowd',
    from: '1K – ',
    end: 10,
    suffix: 'K',
    note: 'Small circles. Strong opinions. Remarkable influence. We love creators who build genuine connections and inspire their communities.'
  },
  {
    name: 'Micro',
    nick: 'The Micro Collective',
    from: '10K – ',
    end: 100,
    suffix: 'K',
    note: 'A distinctive voice, a loyal audience and a knack for turning recommendations into conversations.'
  },
  {
    name: 'Macro',
    nick: 'The Macro Movers',
    from: '',
    end: 100,
    suffix: 'K+',
    note: 'Big reach, bigger conversations. Bring your perspective to a wider audience and introduce them to new food experiences.'
  }
];

const CountUp = ({ end }: { end: number }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView || !ref.current) return;
    const node = ref.current;
    const controls = animate(0, end, {
      duration: 1.4,
      ease: 'easeOut',
      onUpdate: (v) => (node.textContent = String(Math.round(v)))
    });
    return () => controls.stop();
  }, [inView, end]);
  return <span ref={ref}>0</span>;
};

const CreatorTiers = () => (
  <section className="px-6 py-16 md:py-24 bg-white">
    <div className="max-w-[1200px] mx-auto">
      <SectionHeading
        title="Different audiences. Distinctive voices. One fresh perspective."
        subtitle="You don't need a million followers to have a million good ideas. We're looking for food influencers, lifestyle creators, recipe enthusiasts and content creators who know how to make something worth talking about."
      />
      <motion.div
        variants={stagger(0.15)}
        initial="hidden"
        whileInView="show"
        viewport={viewport}
        className="mt-12 grid gap-4 md:grid-cols-3"
      >
        {tiers.map((tier) => (
          <motion.div key={tier.name} variants={fadeUp}>
            <motion.div
              whileHover={{ y: -6 }}
              transition={{ type: 'spring', stiffness: 300, damping: 16 }}
              className="h-full border border-[#231f20]/15 rounded-[24px] p-7 md:p-8 bg-[#FAF7F0]"
            >
              <p className="text-[24px] text-[#231f20] font-[500]" style={heading}>
                {tier.nick}
              </p>
              <p className="mt-2 text-[20px] text-[#231f20] font-[500]" style={heading}>
                {tier.from}
                <CountUp end={tier.end} />
                {tier.suffix}
                <span className="ml-2 text-[13px] text-[#231f20]/50" style={body}>
                  followers
                </span>
              </p>
              <p className="mt-4 text-[15px] text-[#231f20]/70" style={body}>
                {tier.note}
              </p>
            </motion.div>
          </motion.div>
        ))}
      </motion.div>
      <p className="mt-8 max-w-[680px] mx-auto text-center text-[14px] text-[#231f20]/60" style={body}>
        Follower count is just one part of the picture. Good content, genuine audience connection and brand alignment
        matter just as much.
      </p>
    </div>
  </section>
);

export default CreatorTiers;
