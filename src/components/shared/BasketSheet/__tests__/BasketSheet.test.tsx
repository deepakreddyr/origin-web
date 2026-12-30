import { apiMocks } from '@/__tests__/utils/mocks';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BasketSheet from '@/components/shared/BasketSheet/BasketSheet';
import { renderWithStore } from '@/__tests__/utils/renderWithStore';
import { basketInCart, basketProduct, normalMultiUomProduct } from '@/__tests__/fixtures/cart';

const LOGGED_IN = { isLogin: true, user: { id: 1, name: 'Deepak' } };

// Product detail responds with the full fillable list
const respondWithDetail = (item = basketProduct()) =>
  apiMocks.get.mockImplementation((url: string, onSuccess: any) => {
    if (url.includes('/items/')) onSuccess({ data: { item } });
  });

const open = (props: any = {}, store: any = {}) =>
  renderWithStore(
    <BasketSheet isOpen onClose={props.onClose || vi.fn()} product={basketProduct()} variantId={9001} {...props} />,
    store
  );

const inc = (name: string) => userEvent.click(screen.getByRole('button', { name: `Increase ${name}` }));
const dec = (name: string) => userEvent.click(screen.getByRole('button', { name: `Decrease ${name}` }));

beforeEach(() => {
  apiMocks.get.mockReset();
  apiMocks.send.mockReset();
  respondWithDetail();
});

describe('BasketSheet', () => {
  it('uses the shared Add button for unpicked items and a stepper once picked', async () => {
    open();
    await screen.findByText('Onion Indian');
    const row = screen.getByTestId('basket-item-12');
    expect(row).toHaveTextContent('Add');
    expect(screen.queryByRole('button', { name: 'Decrease Onion Indian' })).not.toBeInTheDocument();
    await userEvent.click(within(row).getByText('Add'));
    expect(screen.getByTestId('basket-item-qty-12')).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Decrease Onion Indian' })).toBeInTheDocument();
  });

  it('a single tap on the + of an unpicked item adds exactly one step', async () => {
    open();
    await screen.findByText('Onion Indian');
    await inc('Onion Indian');
    expect(screen.getByTestId('basket-item-qty-12')).toHaveTextContent('1');
  });

  it('footer shows the basket count and the total', async () => {
    open();
    await screen.findByText('Onion Indian');
    await inc('Onion Indian');
    expect(screen.getByText('Total for 1 basket')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Increase baskets' }));
    expect(screen.getByText('Total for 2 baskets')).toBeInTheDocument();
    expect(screen.getByTestId('basket-total')).toHaveTextContent('₹790');
  });

  it('broken child images fall back to the placeholder', async () => {
    open();
    const img = within(await screen.findByTestId('basket-item-12')).getByRole('img');
    fireEvent.error(img);
    expect(img.getAttribute('src')).toContain('sampleimg2.png');
  });

  it('renders header, meter and only pickable children', async () => {
    open();
    expect(screen.getByText('Fill your basket')).toBeInTheDocument();
    expect(screen.getByText('*All baskets will have the same items')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('basket-weight')).toHaveTextContent('0.0Kg out of 2.0Kg'));
    expect(screen.getByText('Onion Indian')).toBeInTheDocument();
    expect(screen.queryByText('Out of stock Mango')).not.toBeInTheDocument();
  });

  it('+ updates meter and total; reproduces the screenshot numbers', async () => {
    open();
    await screen.findByText('Onion Indian');
    await inc('Onion Indian');
    await inc('Onion Indian');
    await inc('Kiwi Golden Zespri- New Zealand');
    await inc('Habanero Chilli');
    await userEvent.click(screen.getByRole('button', { name: 'Increase baskets' }));
    expect(screen.getByTestId('basket-weight')).toHaveTextContent('1.45Kg out of 2.0Kg');
    expect(screen.getByTestId('basket-total')).toHaveTextContent('₹2,790');
    await inc('Onion Indian');
    expect(screen.getByTestId('basket-weight')).toHaveTextContent('1.95Kg out of 2.0Kg');
    expect(screen.getByTestId('basket-total')).toHaveTextContent('₹3,390');
  });

  it('over capacity shows the toast and blocks the increment', async () => {
    open();
    await screen.findByText('Onion Indian');
    for (let i = 0; i < 3; i++) await inc('Onion Indian');
    await inc('Kiwi Golden Zespri- New Zealand');
    await inc('Habanero Chilli');
    expect(screen.getByTestId('basket-weight')).toHaveTextContent('1.95Kg');
    await inc('Habanero Chilli');
    expect(screen.getByRole('alert')).toHaveTextContent('Maximum Capacity for selected basket is 2Kg');
    // Toast sits inside the sheet above the footer, not floating outside it
    const sheet = screen.getByRole('dialog').firstElementChild as HTMLElement;
    expect(sheet).toContainElement(screen.getByRole('alert'));
    expect(screen.getByRole('alert').parentElement).toHaveClass('absolute', 'inset-x-0', 'bottom-3', 'justify-center');
    expect(screen.getByTestId('basket-item-qty-14')).toHaveTextContent('1');
  });

  it('max_qty shows a max toast', async () => {
    open();
    await screen.findByText('Onion Indian');
    await inc('Kiwi Golden Zespri- New Zealand');
    await inc('Kiwi Golden Zespri- New Zealand');
    await inc('Kiwi Golden Zespri- New Zealand');
    expect(screen.getByRole('alert')).toHaveTextContent('Maximum quantity of 2 reached');
    expect(screen.getByTestId('basket-item-qty-13')).toHaveTextContent('2');
  });

  it('first + jumps to min_qty and - below min drops to 0', async () => {
    const item = basketProduct();
    item.multiple_uoms[0].basket.basket_items[2].min_qty = 2;
    respondWithDetail(item);
    open({ product: item });
    await screen.findByText('Habanero Chilli');
    await inc('Habanero Chilli');
    expect(screen.getByTestId('basket-item-qty-14')).toHaveTextContent('2');
    await dec('Habanero Chilli');
    expect(screen.getByTestId('basket-item-qty-14')).toHaveTextContent('0');
  });

  it('basket count does not change the meter and cannot go below 1', async () => {
    open();
    await screen.findByText('Onion Indian');
    await inc('Onion Indian');
    await userEvent.click(screen.getByRole('button', { name: 'Decrease baskets' }));
    expect(screen.getByTestId('basket-qty')).toHaveTextContent('1');
    await userEvent.click(screen.getByRole('button', { name: 'Increase baskets' }));
    await userEvent.click(screen.getByRole('button', { name: 'Increase baskets' }));
    expect(screen.getByTestId('basket-qty')).toHaveTextContent('3');
    expect(screen.getByTestId('basket-weight')).toHaveTextContent('0.5Kg out of 2.0Kg');
    expect(screen.getByTestId('basket-total')).toHaveTextContent('₹1,185');
  });

  it('basket count is capped at maximum_quantity', async () => {
    open();
    await screen.findByText('Onion Indian');
    for (let i = 0; i < 6; i++) await userEvent.click(screen.getByRole('button', { name: 'Increase baskets' }));
    expect(screen.getByTestId('basket-qty')).toHaveTextContent('5');
    expect(screen.getByRole('alert')).toHaveTextContent('Maximum quantity of 5 baskets reached');
  });

  it('gift message: counter, 100-char cap, clear and submit', async () => {
    open();
    await screen.findByText('Onion Indian');
    await userEvent.click(screen.getByRole('button', { name: /Say something special/ }));
    const box = screen.getByRole('textbox', { name: 'Gift message' });
    await userEvent.type(box, 'this is a gift');
    expect(screen.getByText('14/100')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(box).toHaveValue('');
    await userEvent.click(box);
    await userEvent.paste('x'.repeat(120));
    expect((box as HTMLTextAreaElement).value).toHaveLength(100);
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.queryByRole('textbox', { name: 'Gift message' })).not.toBeInTheDocument();
    expect(screen.getByText('Added')).toBeInTheDocument();
  });

  it('CONFIRM with no items shows an error and makes no API call', async () => {
    const { store } = open({}, { loginDetails: LOGGED_IN });
    await screen.findByText('Onion Indian');
    await userEvent.click(screen.getByRole('button', { name: 'CONFIRM' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please add at least one item');
    expect(apiMocks.send).not.toHaveBeenCalled();
    expect(store.getState().cart.items).toHaveLength(0);
  });

  it('CONFIRM posts the FULL cart (other items included) with basket children and gift', async () => {
    localStorage.setItem('user_token', 'tok');
    apiMocks.send.mockImplementation((_u: string, _d: any, _m: string, onSuccess: any) => onSuccess({}));
    const onClose = vi.fn();
    const { store } = open({ onClose }, { loginDetails: LOGGED_IN, cartItems: [normalMultiUomProduct()] });
    await screen.findByText('Onion Indian');
    await inc('Onion Indian');
    await userEvent.click(screen.getByRole('button', { name: /Say something special/ }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Gift message' }), 'Happy birthday');
    await userEvent.click(screen.getByRole('button', { name: 'CONFIRM' }));

    const [url, payload, method] = apiMocks.send.mock.calls[0];
    expect(url).toContain('/api/v5/user/cart/items/add');
    expect(method).toBe('POST');
    expect(payload.items).toEqual([
      {
        item_code: 'APPLE01',
        uom: [
          { id: 345, qty: 2 },
          { id: 346, qty: 1 }
        ]
      },
      {
        item_code: 'GRAPEFRUIT-BSK',
        gift_text: 'Happy birthday',
        uom: [{ id: 9001, qty: 1, ripeness_type: null, basket_items: [{ id: 12, cart_qty: 1 }] }]
      }
    ]);
    expect(onClose).toHaveBeenCalled();
    expect(store.getState().cart.totalPrice).toBe(460 + 395);
  });

  it('a 422 shows the server message, keeps the sheet open and rolls back the cart', async () => {
    localStorage.setItem('user_token', 'tok');
    apiMocks.send.mockImplementation((_u: string, _d: any, _m: string, _s: any, onFail: any) =>
      onFail({ status: 422, errors: { basket_items: ['The Grapefruit basket has changed, please refresh.'] } })
    );
    const onClose = vi.fn();
    const { store } = open({ onClose }, { loginDetails: LOGGED_IN, cartItems: [normalMultiUomProduct()] });
    await screen.findByText('Onion Indian');
    await inc('Onion Indian');
    await userEvent.click(screen.getByRole('button', { name: 'CONFIRM' }));
    expect(screen.getByRole('alert')).toHaveTextContent('basket has changed');
    expect(onClose).not.toHaveBeenCalled();
    expect(store.getState().cart.items.map((i: any) => i.item_code)).toEqual(['APPLE01']);
  });

  it('CONFIRM is disabled while a request is in flight (no double submit)', async () => {
    localStorage.setItem('user_token', 'tok');
    apiMocks.send.mockImplementation(() => new Promise(() => {}));
    open({}, { loginDetails: LOGGED_IN });
    await screen.findByText('Onion Indian');
    await inc('Onion Indian');
    await userEvent.click(screen.getByRole('button', { name: 'CONFIRM' }));
    expect(screen.getByRole('button', { name: 'SAVING…' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'SAVING…' }));
    expect(apiMocks.send).toHaveBeenCalledTimes(1);
  });

  it('logged out: stores the basket locally without calling the API', async () => {
    const onClose = vi.fn();
    const { store } = open({ onClose });
    await screen.findByText('Onion Indian');
    await inc('Onion Indian');
    await userEvent.click(screen.getByRole('button', { name: 'CONFIRM' }));
    expect(apiMocks.send).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
    expect(store.getState().cart.items[0].multiple_uoms[0].basket?.basket_items).toEqual([
      expect.objectContaining({ id: 12, cart_qty: 1 })
    ]);
  });

  it('edit mode pre-fills quantities and gift from the cart, with every fillable listed', async () => {
    open({ product: basketInCart() }, { cartItems: [basketInCart()] });
    await waitFor(() => expect(screen.getByTestId('basket-item-qty-12')).toHaveTextContent('2'));
    expect(screen.getByTestId('basket-qty')).toHaveTextContent('2');
    expect(screen.getByTestId('basket-weight')).toHaveTextContent('1.45Kg');
    expect(screen.getByText('Added')).toBeInTheDocument();
    expect(screen.getByTestId('basket-total')).toHaveTextContent('₹2,790');
  });

  it('edit mode flags a stale basket when a picked child disappeared', async () => {
    const fresh = basketProduct();
    fresh.multiple_uoms[0].basket.basket_items = fresh.multiple_uoms[0].basket.basket_items.filter(
      (c: any) => c.id !== 13
    );
    respondWithDetail(fresh);
    open({ product: basketInCart() }, { cartItems: [basketInCart()] });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('This basket was updated'));
    expect(screen.queryByText('Kiwi Golden Zespri- New Zealand')).not.toBeInTheDocument();
  });

  it('falls back to the given product when the detail request fails', async () => {
    apiMocks.get.mockImplementation((_u: string, _s: any, onFail: any) => onFail({}));
    open();
    expect(await screen.findByText('Onion Indian')).toBeInTheDocument();
  });

  it('Escape and the close button call onClose', async () => {
    const onClose = vi.fn();
    open({ onClose });
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
