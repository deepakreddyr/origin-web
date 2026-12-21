import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Continent, ContinentTeaser } from './types';
import { Card, FreePill, sans, serif } from './ui';

// One sealed surprise: a hint until tapped, then a peek at what it is
const SealedTile: React.FC<{ teaser: ContinentTeaser; accent: string }> = ({ teaser, accent }) => {
  const [peeked, setPeeked] = useState(false);
  const canPeek = !teaser.is_mystery;
  const hint = teaser.origin_country || teaser.partner_brand;

  return (
    <button
      type="button"
      onClick={() => canPeek && setPeeked((value) => !value)}
      aria-label={canPeek ? (peeked ? `Hide ${teaser.title}` : 'Peek at this surprise') : 'Mystery surprise'}
      className={`flex flex-col items-center text-center min-w-0 ${canPeek ? 'cursor-pointer' : 'cursor-default'}`}
      style={sans}
    >
      <span
        className="relative w-full aspect-square rounded-[14px] overflow-hidden flex items-center justify-center border border-dashed transition-colors"
        style={{ borderColor: `${accent}66`, background: `${accent}12` }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {peeked && teaser.image ? (
            <motion.img
              key="image"
              src={teaser.image}
              alt=""
              className="w-full h-full object-cover"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            />
          ) : (
            <motion.span
              key="seal"
              className="text-[26px] sm:text-[30px] leading-none font-semibold"
              style={{ ...serif, color: accent }}
              initial={{ opacity: 0, rotate: -8 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {peeked ? teaser.title.charAt(0) : '?'}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <span className="text-[#132B1E] text-[13px] sm:text-[14px] font-semibold mt-2 leading-tight w-full truncate">
        {peeked ? teaser.title : teaser.is_mystery ? 'Mystery' : 'Sealed'}
      </span>
      <span className="text-[#7A837A] text-[12px] leading-tight w-full truncate">
        {peeked
          ? teaser.partner_brand || teaser.origin_country || ''
          : hint
            ? `from ${hint}`
            : canPeek
              ? 'Tap to peek'
              : ''}
      </span>
    </button>
  );
};

// The chosen continent's hidden harvest: free surprises, sealed until they reach the door
const HiddenHarvestCard: React.FC<{ continent: Continent | null }> = ({ continent }) => (
  <AnimatePresence mode="wait">
    {continent && (
      <motion.div
        key={continent.slug}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.2 }}
      >
        <Card className="p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[#7A837A] text-[12px] uppercase tracking-[0.08em] font-semibold" style={sans}>
                Hidden harvest
              </p>
              <p className="text-[#132B1E] text-[20px] sm:text-[22px] leading-tight font-semibold mt-0.5" style={serif}>
                {continent.name}
              </p>
            </div>
            <FreePill />
          </div>
          {continent.tagline && (
            <p className="text-[#556057] text-[14px] sm:text-[15px] mt-1" style={sans}>
              {continent.tagline}
            </p>
          )}

          {continent.teasers.length > 0 && (
            <ul className="grid grid-cols-3 gap-3 mt-4">
              {continent.teasers.slice(0, 3).map((teaser, index) => (
                <li key={`${continent.slug}-${teaser.title}-${index}`} className="min-w-0">
                  <SealedTile teaser={teaser} accent={continent.accent_color} />
                </li>
              ))}
            </ul>
          )}

          <p
            className="flex items-center gap-2 text-[#556057] text-[13px] mt-4 pt-4 border-t border-[#F0EBE1]"
            style={sans}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: continent.accent_color }}
              aria-hidden="true"
            />
            Tucked into every crate, revealed at your door
          </p>
        </Card>
      </motion.div>
    )}
  </AnimatePresence>
);

export default HiddenHarvestCard;
