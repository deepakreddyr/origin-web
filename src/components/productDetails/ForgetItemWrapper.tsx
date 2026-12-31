import React, { useRef } from 'react';
import ItemCard from '../shared/ItemCard';
import CarouselButtons from '../CarouselButtons/CarouselButtons';

// "Forgot to add?" rail on the product page: a card with the heading, a green fade line edge to edge,
// and the upsell items as compact cards (compact on mobile only; desktop keeps the regular cards).
const ForgetItemWrapper = ({ items }: { items: any[] }) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // a card needs at least one pack size to show a price and an add button
  const upsellItems = (items || []).filter((item) => item?.multiple_uoms?.length > 0);
  if (upsellItems.length === 0) return null;

  const scrollBy = (left: number) => scrollContainerRef.current?.scrollBy({ left, behavior: 'smooth' });

  return (
    <section className="bg-white rounded-[16px] md:rounded-[24px] border border-[#EDE6CC]/50 overflow-hidden">
      <div className="flex items-center justify-between px-5 pt-5 pb-4 md:px-8 md:pt-8 md:pb-5">
        <h2 className="font-[Recoleta] font-bold text-xl md:text-2xl text-[#231F20]">Forgot to add?</h2>
        <div className="mob:hidden">
          <CarouselButtons
            leftButtonClass="forgotToAddLeft"
            rightButtonClass="forgotToAddRight"
            leftClick={() => scrollBy(-400)}
            rightClick={() => scrollBy(400)}
          />
        </div>
      </div>

      <div
        aria-hidden="true"
        style={{ background: 'linear-gradient(90deg, #25874D 0%, rgba(37, 135, 77, 0) 100%)' }}
        className="w-full h-[3px]"
      />

      <div
        ref={scrollContainerRef}
        className="flex gap-[2.2vw] mob:gap-[6vw] overflow-x-auto noscrollbar scrollbar-none px-5 md:px-8 pt-5 pb-5 md:pt-6 md:pb-8"
      >
        {upsellItems.map((item) => (
          <div key={`forgot-to-add-${item.id}`} className="flex-shrink-0">
            <ItemCard itemDetails={item} size="mobileCompact" />
          </div>
        ))}
      </div>
    </section>
  );
};

export default ForgetItemWrapper;
