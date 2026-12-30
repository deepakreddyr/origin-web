import React from 'react';

interface Props {
  onOpen: () => void;
}

const ReviewPromptCard = ({ onOpen }: Props) => (
  // Same font, type scale, border and radius as the Order Details card above it
  <div className="flex items-center justify-between gap-[1.2vw] rounded-[1.1vw] border border-[#F2EEE4] bg-white p-[1.1vw] font-[SofiaPro] mob:gap-[3vw] mob:rounded-[4.1vw] mob:p-[4.1vw]">
    <div className="min-w-0">
      <p className="text-[.97vw] font-semibold text-black mob:text-[3.6vw]">How was your order?</p>
      <p className="pt-[.2vw] text-[.83vw] text-black-op-60 mob:pt-[.5vw] mob:text-[3vw]">
        Share a quick review and help us improve.
      </p>
    </div>
    <button
      type="button"
      onClick={onOpen}
      className="shrink-0 rounded-full bg-[#231f20] px-[1.6vw] py-[0.7vw] font-[SofiaPro] text-[.9vw] font-semibold text-white mob:px-[5vw] mob:py-[2.4vw] mob:text-[3.4vw]"
    >
      Drop a review
    </button>
  </div>
);

export default ReviewPromptCard;
