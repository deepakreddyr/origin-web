import { routerMocks } from '@/__tests__/utils/mocks';
import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { Provider as JotaiProvider, createStore } from 'jotai';
import CartUpsell from '@/components/Cart/CartUpsell/CartUpsell';
import { cartUpsellAtom, toCartUpsell } from '@/components/Cart/CartUpsell/cartUpsellState';
import { makeTestStore } from '@/__tests__/utils/renderWithStore';

vi.mock('@/utilities/gtag', () => ({ event: vi.fn() }));
vi.mock('@mui/material', async (orig) => ({ ...(await orig<any>()), useMediaQuery: () => false }));

// trimmed from the real GET cart response
const upsellItem = (id: number, name: string, uom: Record<string, any> = {}) => ({
  id,
  item_code: `IT${id}`,
  name,
  image: `https://cdn.example/${id}.webp`,
  multiple_images: [],
  video: null,
  availability: true,
  is_waitlist: false,
  show_waitlist_button: false,
  multiple_uoms: [
    {
      variant_id: id * 10,
      uom_id: 2,
      unit: '500g',
      minimum_quantity: 1,
      maximum_quantity: 10,
      stepper_quantity: 1,
      is_visible: true,
      is_available: true,
      is_default: true,
      price: 225,
      cart_quantity: 0,
      conversion_text: null,
      is_not_discounted: false,
      ripeness_types: null,
      cart_ripeness: [],
      market_price: 0,
      ...uom
    }
  ]
});

const cartResponse = {
  data: [],
  upsell_title: 'Frequently bought together',
  upsell_items: [
    upsellItem(357, 'Pear Red Beauty'),
    upsellItem(328, 'Imperial Honey Grapes', { unit: '250g', price: 200, market_price: 240 }),
    { ...upsellItem(1, 'No Pack Size'), multiple_uoms: [] }
  ]
};

const renderUpsell = (data: any) => {
  const jotai = createStore();
  jotai.set(cartUpsellAtom, toCartUpsell(data));
  const store = makeTestStore({ loginDetails: { isLogin: true, user: 'token', isSidebarOpen: true } });
  const dispatch = vi.spyOn(store, 'dispatch');
  render(
    <Provider store={store}>
      <JotaiProvider store={jotai}>
        <CartUpsell />
      </JotaiProvider>
    </Provider>
  );
  return { dispatch };
};

beforeEach(() => routerMocks.push.mockReset());

describe('toCartUpsell', () => {
  it('reads title and items, dropping items without a pack size', () => {
    const state = toCartUpsell(cartResponse);
    expect(state.title).toBe('Frequently bought together');
    expect(state.items.map((item) => item.name)).toEqual(['Pear Red Beauty', 'Imperial Honey Grapes']);
  });

  it('is empty when the response has no upsell data (older backend)', () => {
    expect(toCartUpsell({ data: [] })).toEqual({ title: '', items: [] });
    expect(toCartUpsell(undefined)).toEqual({ title: '', items: [] });
  });
});

describe('CartUpsell', () => {
  it('renders the API title and a card per item with price and Add', () => {
    renderUpsell(cartResponse);
    expect(screen.getByRole('heading', { name: 'Frequently bought together' })).toBeInTheDocument();
    expect(screen.getByText('Pear Red Beauty')).toBeInTheDocument();
    expect(screen.getByText('Imperial Honey Grapes')).toBeInTheDocument();
    expect(screen.getByText('₹240')).toBeInTheDocument(); // struck-through market price
    expect(screen.queryByText('No Pack Size')).not.toBeInTheDocument();
  });

  it('falls back to "Trending Items" when the API sends no title', () => {
    renderUpsell({ ...cartResponse, upsell_title: null });
    expect(screen.getByRole('heading', { name: 'Trending Items' })).toBeInTheDocument();
  });

  it('renders nothing when there are no upsell items', () => {
    renderUpsell({ data: [], upsell_items: [] });
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('opening a product closes the cart sidebar before navigating', async () => {
    const { dispatch } = renderUpsell(cartResponse);
    await userEvent.click(screen.getByText('Pear Red Beauty'));
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ payload: false }));
    expect(routerMocks.push).toHaveBeenCalledWith('/pear-red-beauty/357');
  });
});
