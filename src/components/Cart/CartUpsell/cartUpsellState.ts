import { atom } from 'jotai';

export interface CartUpsellState {
  title: string;
  items: any[];
}

// upsell_items / upsell_title from the cart API (GET cart), refreshed on every cart fetch
export const cartUpsellAtom = atom<CartUpsellState>({ title: '', items: [] });

export const toCartUpsell = (data: any): CartUpsellState => ({
  title: typeof data?.upsell_title === 'string' ? data.upsell_title.trim() : '',
  // a card needs at least one pack size to show a price and an add button
  items: Array.isArray(data?.upsell_items)
    ? data.upsell_items.filter((item: any) => item?.id && item?.multiple_uoms?.length > 0)
    : []
});
