import React from 'react';
import { useAtomValue } from 'jotai';
import { useDispatch } from 'react-redux';
import ItemCard from '@/components/shared/ItemCard';
import { setIsSidebarOpen, setTabType } from '@/store/slice/loginSlice';
import { cartUpsellAtom } from './cartUpsellState';
import { CART_HEADING } from '../cartStyles';

// Horizontal rail of suggested products below the cart items ("Frequently bought together")
const CartUpsell = () => {
  const { title, items } = useAtomValue(cartUpsellAtom);
  const dispatch = useDispatch();

  if (items.length === 0) return null;

  // opening a product page from the cart closes the sidebar, otherwise it would stay over the page
  const closeCart = () => {
    dispatch(setIsSidebarOpen(false));
    dispatch(setTabType(''));
  };

  return (
    <section aria-label={title || 'Trending Items'} className="flex flex-col">
      <h3 className={CART_HEADING}>{title || 'Trending Items'}</h3>
      <div className="flex gap-[1.8vw] mob:gap-[6.5vw] overflow-x-auto noscrollbar scrollbar-none -mx-[1.1vw] mob:-mx-[4.1vw] px-[1.1vw] mob:px-[4.1vw] pb-[.3vw] mob:pb-[1vw]">
        {items.map((item) => (
          <div key={`cart-upsell-${item.id}`} className="flex-shrink-0">
            <ItemCard itemDetails={item} size="compact" onNavigate={closeCart} />
          </div>
        ))}
      </div>
    </section>
  );
};

export default CartUpsell;
