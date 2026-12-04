import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import SectionHeading from './SectionHeading';
import { body, CREATOR_IMAGES, heading } from './constants';

const CreatorCommunity = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [-30, 30]);

  return (
    <section className="px-6 py-16 md:py-24">
      <div
        ref={ref}
        className="max-w-[1200px] mx-auto bg-[#DDEEDD] rounded-[32px] md:rounded-[48px] overflow-hidden grid md:grid-cols-2 items-center"
      >
        <div className="relative h-[260px] md:h-[480px] bg-[#CFE6D2] overflow-hidden">
          <motion.img
            src={CREATOR_IMAGES.community}
            alt="Food influencer brand collaboration with Origin Fresh"
            style={{ y, scale: 1.15 }}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-8 md:p-14">
          <SectionHeading
            align="left"
            title="A good bunch to be around."
            subtitle="Good ideas grow when creative minds come together."
          />
          <p className="mt-4 text-[15px] text-[#231f20]/70" style={body}>
            The Origin Fresh Creator Club is a space to connect with fellow creators, exchange inspiration and share
            your work. Whether you&apos;re just starting out or have an established creative voice, we&apos;d love to
            have you in the mix.
          </p>
          <p className="mt-8 text-[20px] text-[#619269]" style={heading}>
            Different perspectives. Shared passions. One good bunch.
          </p>
        </div>
      </div>
    </section>
  );
};

export default CreatorCommunity;
