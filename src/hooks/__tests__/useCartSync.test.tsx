import { apiMocks } from '@/__tests__/utils/mocks';
import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { Provider } from 'react-redux';
import { useCartSync } from '@/hooks/useCartSync';
import { makeTestStore } from '@/__tests__/utils/renderWithStore';
import { basketInCart, normalMultiUomProduct } from '@/__tests__/fixtures/cart';

const setup = (cartItems: any[]) => {
  localStorage.setItem('user_token', 'tok');
  localStorage.setItem('selected_address', JSON.stringify({ store_id: 2 }));
  localStorage.setItem('cart_items', JSON.stringify(cartItems));
  const store = makeTestStore({ loginDetails: { isLogin: true, user: 'tok' } });
  const wrapper = ({ children }: any) => <Provider store={store}>{children}</Provider>;
  return renderHook(() => useCartSync(), { wrapper }).result;
};

const calledUrls = () => [
  ...apiMocks.get.mock.calls.map((c: any[]) => `GET ${c[0]}`),
  ...apiMocks.send.mock.calls.map((c: any[]) => `POST ${c[0]}`)
];

beforeEach(() => {
  apiMocks.get.mockReset();
  apiMocks.send.mockReset();
  // Complete every request like the real API so the hook's module-level "sync in progress" flag resets
  apiMocks.get.mockImplementation((url: string, onSuccess: any) => {
    onSuccess(url.includes('/cart/clear') ? {} : { data: [], show_timeslot_sheet: true });
  });
  apiMocks.send.mockImplementation((_url: string, _data: any, _method: string, onSuccess: any) => onSuccess({}));
});

describe('useCartSync.sendItemsToApi', () => {
  it('carts without a basket keep the original clear-then-add flow (live backend behaviour)', async () => {
    const result = setup([normalMultiUomProduct()]);
    await act(async () => result.current.sendItemsToApi(true));
    const urls = calledUrls();
    expect(urls.some((u) => u.startsWith('GET') && u.includes('/cart/clear'))).toBe(true);
    expect(urls.some((u) => u.startsWith('POST') && u.includes('/cart/items/add'))).toBe(true);
    const [, payload] = apiMocks.send.mock.calls[0];
    expect(payload).toEqual({
      items: [
        {
          item_code: 'APPLE01',
          uom: [
            { id: 345, qty: 2 },
            { id: 346, qty: 1 }
          ]
        }
      ]
    });
  });

  it('carts with a basket skip the clear so a rejected basket cannot wipe the cart', async () => {
    const result = setup([normalMultiUomProduct(), basketInCart()]);
    await act(async () => result.current.sendItemsToApi(true));
    const urls = calledUrls();
    expect(urls.some((u) => u.includes('/cart/clear'))).toBe(false);
    const [, payload] = apiMocks.send.mock.calls[0];
    expect(payload.items.map((i: any) => i.item_code)).toEqual(['APPLE01', 'GRAPEFRUIT-BSK']);
  });

  it('an empty cart still clears on the server', async () => {
    const result = setup([]);
    await act(async () => result.current.sendItemsToApi(true));
    expect(calledUrls().some((u) => u.includes('/cart/clear'))).toBe(true);
  });
});
