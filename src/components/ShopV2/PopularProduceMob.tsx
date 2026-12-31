import React, { useRef, useEffect, useMemo } from 'react';
import ItemCard from '../shared/ItemCard';
import { Box } from '@mui/material';
import CarouselButtons from '../CarouselButtons';
import OriginButton from '../OriginButton';

interface categoryProp {
  categoryDetail: any;
}

const PopularProduce = ({ categoryDetail }: categoryProp) => {
  const sliderRef = useRef<HTMLDivElement>(null);
  const scrollKey = `sliderScrollPosition_${categoryDetail.title}`;

  // 1. SPLIT LOGIC
  // We use useMemo to avoid recalculating on every render, though it's light enough if you don't.
  const { topRow, bottomRow } = useMemo(() => {
    const data = Array.isArray(categoryDetail?.data) ? categoryDetail.data : [];
    const length = data.length;

    // If 2 or fewer items, keep them in one row
    if (length <= 2) {
      return {
        topRow: data,
        bottomRow: []
      };
    }

    // Otherwise, split into two rows
    const splitIndex = Math.ceil(length / 2);

    return {
      topRow: data.slice(0, splitIndex),
      bottomRow: data.slice(splitIndex)
    };
  }, [categoryDetail]);

  const handleScroll = (direction: 'left' | 'right') => {
    if (sliderRef.current) {
      const scrollAmount = 300;
      sliderRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  const saveScrollPosition = React.useCallback(() => {
    if (sliderRef.current) {
      const scrollPosition = sliderRef.current.scrollLeft;
      localStorage.setItem(scrollKey, String(scrollPosition));
    }
  }, [scrollKey]);

  const restoreScrollPosition = React.useCallback(() => {
    const savedPosition = localStorage.getItem(scrollKey);
    if (sliderRef.current && savedPosition) {
      sliderRef.current.scrollLeft = parseInt(savedPosition, 10);
    }
  }, [scrollKey]);

  useEffect(() => {
    restoreScrollPosition();
    return () => saveScrollPosition();
  }, [restoreScrollPosition, saveScrollPosition]);

  if (!categoryDetail || !Array.isArray(categoryDetail.data) || categoryDetail.data.length === 0) return null;

  return (
    <div className="relative w-[92vw] md:w-[80vw] mx-auto py-0 md:py-9 transition-all duration-50 ease-in-out">
      <h2 className="font-[Recoleta] text-[2.5vw] mob:text-[7vw] pb-[2.1vw] font-semibold py-[1.1vw] mob:py-[4.1vw]">
        {categoryDetail.title}
      </h2>

      {/* SCROLL CONTAINER */}
      <div
        ref={sliderRef}
        // mobile: the row runs to the screen edges (-mx cancels the 92vw container's 4vw side margins) while
        // the first card still lines up with the heading (pl) and the last one ends 4vw from the edge (inner pr)
        className="overflow-x-scroll noscrollbar pb-8 mob:-mx-[4vw] mob:pl-[4vw]"
        onScroll={saveScrollPosition}
      >
        {/* WRAPPER: 
            w-max (max-content) is crucial. It forces the div to expand 
            horizontally to fit all children, enabling the scroll on the parent.
            flex-col stacks the two rows vertically.
        */}
        <div
          className={`flex ${bottomRow.length > 0 ? 'flex-col gap-[4vw] mob:gap-[6.5vw]' : ''} w-max pr-[5vw] mob:pr-[4vw]`}
        >
          {/* ROW 1 (TOP) */}
          <div className="flex gap-[2.2vw] mob:gap-[6.5vw]">
            {topRow.map((item: any) => (
              <div key={item.id} className="flex-shrink-0 mob:w-[30vw]">
                <ItemCard itemDetails={item} size="mobileCompact" />
              </div>
            ))}
          </div>

          {/* ROW 2 (BOTTOM) */}
          {bottomRow.length > 0 && (
            <div className="flex gap-[2.2vw] mob:gap-[6.5vw]">
              {bottomRow.map((item: any) => (
                <div key={item.id} className="flex-shrink-0 mob:w-[30vw]">
                  <ItemCard itemDetails={item} size="mobileCompact" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PopularProduce;
