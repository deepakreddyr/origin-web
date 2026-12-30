import { apiMocks } from '@/__tests__/utils/mocks';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReviewItem from '@/components/Cart/ReviewItem';
import { renderWithStore } from '@/__tests__/utils/renderWithStore';
import { basketInCart, basketProduct, normalMultiUomProduct, ripenessProduct } from '@/__tests__/fixtures/cart';

vi.mock('@/utilities/gtag', () => ({ event: vi.fn() }));

const LOGGED_IN = { isLogin: true, user: 'token', isSidebarOpen: true };

const renderLine = (product: any, store: any = {}, ripenessType: string | null = null, uomIndex = 0) => {
  const r = renderWithStore(
    <ul>
      <ReviewItem
        product={product}
        uom={product.multiple_uoms[uomIndex]}
        ripenessType={ripenessType}
        onShowMaxQuantityToast={vi.fn()}
      />
    </ul>,
    { cartItems: [product], ...store }
  );
  return r;
};

const stepperButton = (icon: 'AddIcon' | 'RemoveIcon') => screen.getByTestId(icon).closest('button')!;

beforeEach(() => {
  apiMocks.get.mockReset();
  apiMocks.send.mockReset();
  apiMocks.get.mockImplementation((url: string, onSuccess: any) => {
    if (url.includes('/items/')) onSuccess({ data: { item: basketProduct() } });
  });
});

describe('ReviewItem — basket line', () => {
  it('shows View Items, Gift Card Added and the basket-inclusive line total', () => {
    renderLine(basketInCart());
    expect(screen.getByRole('button', { name: 'View Items' })).toBeInTheDocument();
    expect(screen.getByText('Gift Card Added')).toBeInTheDocument();
    expect(screen.getByText('₹2790')).toBeInTheDocument();
  });

  it('hides Gift Card Added without a message', () => {
    renderLine(basketInCart({ gift_text: null }));
    expect(screen.queryByText('Gift Card Added')).not.toBeInTheDocument();
  });

  it('View Items opens the basket sheet pre-filled from the cart', async () => {
    renderLine(basketInCart());
    await userEvent.click(screen.getByRole('button', { name: 'View Items' }));
    expect(await screen.findByText('Fill your basket')).toBeInTheDocument();
    expect(screen.getByTestId('basket-item-qty-12')).toHaveTextContent('2');
  });

  it('the cart stepper changes basket count and the sync payload keeps children + gift', async () => {
    localStorage.setItem('user_token', 'tok');
    const { store } = renderLine(basketInCart(), { loginDetails: LOGGED_IN });
    await userEvent.click(stepperButton('AddIcon'));
    const uom = store.getState().cart.items[0].multiple_uoms[0];
    expect(uom.cart_quantity).toBe(3);
    expect(uom.basket?.basket_items).toHaveLength(3);
    const [, payload] = apiMocks.send.mock.calls[0];
    expect(payload.items[0]).toEqual({
      item_code: 'GRAPEFRUIT-BSK',
      gift_text: 'this is a gift',
      uom: [
        {
          id: 9001,
          qty: 3,
          ripeness_type: null,
          basket_items: [
            { id: 12, cart_qty: 2 },
            { id: 13, cart_qty: 1 },
            { id: 14, cart_qty: 1 }
          ]
        }
      ]
    });
  });
});

describe('ReviewItem — non-basket lines unchanged', () => {
  it('normal line: no basket UI, price is unit price × qty with market price strike', () => {
    const p = normalMultiUomProduct();
    renderLine(p);
    expect(screen.queryByRole('button', { name: 'View Items' })).not.toBeInTheDocument();
    expect(screen.queryByText('Gift Card Added')).not.toBeInTheDocument();
    expect(screen.getByText('₹240')).toBeInTheDocument();
    expect(screen.getByText('₹300')).toBeInTheDocument();
  });

  it('ripeness line shows its own quantity price', () => {
    renderLine(ripenessProduct(), {}, 'raw');
    expect(screen.getByText('₹100')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'View Items' })).not.toBeInTheDocument();
  });

  it('stepping a normal item with the sidebar open does not drop the basket from the synced cart', async () => {
    localStorage.setItem('user_token', 'tok');
    const apple = normalMultiUomProduct();
    renderWithStore(
      <ul>
        <ReviewItem product={apple} uom={apple.multiple_uoms[0]} ripenessType={null} onShowMaxQuantityToast={vi.fn()} />
      </ul>,
      { cartItems: [apple, basketInCart()], loginDetails: LOGGED_IN }
    );
    await userEvent.click(stepperButton('AddIcon'));
    const [, payload] = apiMocks.send.mock.calls[0];
    expect(payload.items.map((i: any) => i.item_code)).toEqual(['APPLE01', 'GRAPEFRUIT-BSK']);
    expect(payload.items[0].uom).toEqual([
      { id: 345, qty: 3 },
      { id: 346, qty: 1 }
    ]);
    expect(payload.items[1].uom[0].basket_items).toHaveLength(3);
    expect(payload.items[1].gift_text).toBe('this is a gift');
  });

  it('stepping a ripeness item with the sidebar open keeps ripeness types in the payload', async () => {
    localStorage.setItem('user_token', 'tok');
    const avo = ripenessProduct();
    renderWithStore(
      <ul>
        <ReviewItem product={avo} uom={avo.multiple_uoms[0]} ripenessType="ripe" onShowMaxQuantityToast={vi.fn()} />
      </ul>,
      { cartItems: [avo], loginDetails: LOGGED_IN }
    );
    await userEvent.click(stepperButton('AddIcon'));
    const [, payload] = apiMocks.send.mock.calls[0];
    expect(payload.items[0].uom).toEqual([
      { id: 801, qty: 3, ripeness_type: 'ripe' },
      { id: 801, qty: 1, ripeness_type: 'raw' }
    ]);
  });
});
