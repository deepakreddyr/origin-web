import React from 'react';

interface Props {
  onOpen: () => void;
}

const ReviewPromptCard = ({ onOpen }: Props) => (
  <div className="flex items-center justify-between gap-[1.2vw] rounded-[0.8vw] border border-[#E6E6E6] bg-white p-[1.2vw] mob:gap-[3vw] mob:rounded-[3vw] mob:p-[4vw]">
    <div>
      <p className="text-[1.1vw] font-semibold text-[#1b1f1d] mob:text-[4vw]">How was your order?</p>
      <p className="text-[0.9vw] text-gray-500 mob:text-[3.2vw]">Share a quick review and help us improve.</p>
    </div>
    <button
      type="button"
      onClick={onOpen}
      className="shrink-0 rounded-full bg-[#1b1f1d] px-[1.6vw] py-[0.7vw] text-[0.95vw] font-semibold text-white mob:px-[5vw] mob:py-[2.4vw] mob:text-[3.4vw]"
    >
      Drop a review
    </button>
  </div>
);

export default ReviewPromptCard;
