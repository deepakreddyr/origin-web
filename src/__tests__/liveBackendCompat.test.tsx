import { apiMocks } from '@/__tests__/utils/mocks';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen } from '@testing-library/react';
import ItemCard from '@/components/shared/ItemCard';
import { renderWithStore } from '@/__tests__/utils/renderWithStore';
import { prepareCartItemsToApi } from '@/utilities/utils';
import reducer, { setCartItems } from '@/store/slice/CartSlice';
import { normalMultiUomProduct, ripenessProduct } from '@/__tests__/fixtures/cart';

vi.mock('@/utilities/gtag', () => ({ event: vi.fn() }));
vi.mock('@/hooks/useWaitlist', () => ({ useWaitlist: () => ({}) }));
vi.mock('@mui/material', async (orig) => ({ ...(await orig<any>()), useMediaQuery: () => false }));

// Responses from a backend without the basket release: no `basket`, no `gift_text`, maybe a stray `type`.
const liveProduct = (extra: any = {}) => {
  const p: any = { ...normalMultiUomProduct(), ...extra };
  p.multiple_uoms = [p.multiple_uoms[0]];
  return p;
};

beforeEach(() => {
  apiMocks.get.mockReset();
  apiMocks.send.mockReset();
});

describe('compatibility with a backend that has no basket support', () => {
  it('product cards show the normal Add button', () => {
    renderWithStore(<ItemCard itemDetails={liveProduct()} />);
    expect(screen.getByText('Add')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /View/ })).not.toBeInTheDocument();
  });

  it('a product typed "basket" but without basket data does not show a dead-end View', () => {
    renderWithStore(<ItemCard itemDetails={liveProduct({ type: 'basket' })} />);
    expect(screen.getByText('Add')).toBeInTheDocument();
  });

  it('cart payloads contain no basket or gift fields', () => {
    const payload = prepareCartItemsToApi([normalMultiUomProduct(), ripenessProduct()]);
    expect(JSON.stringify(payload)).not.toMatch(/basket_items|gift_text|receiver_/);
  });

  it('cart totals and free-item detection are unchanged', () => {
    const s = reducer(undefined, setCartItems([normalMultiUomProduct(), ripenessProduct()] as any));
    expect(s.totalPrice).toBe(460 + 300);
    expect(s.items.every((i) => !i.isFreeItem)).toBe(true);
    expect(s.isProceedBtnEnabled).toBe(true);
  });
});
