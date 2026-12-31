import { apiMocks, routerMocks } from '@/__tests__/utils/mocks';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ItemCard from '@/components/shared/ItemCard';
import { renderWithStore } from '@/__tests__/utils/renderWithStore';
import { basketProduct, normalMultiUomProduct } from '@/__tests__/fixtures/cart';

vi.mock('@/utilities/gtag', () => ({ event: vi.fn() }));
vi.mock('@/hooks/useWaitlist', () => ({
  useWaitlist: () => ({ toast: { visible: false, message: '', type: 'success' }, closeToast: vi.fn() })
}));
vi.mock('@mui/material', async (orig) => ({ ...(await orig<any>()), useMediaQuery: () => false }));

const singleUom = (): any => {
  const p = normalMultiUomProduct();
  p.multiple_uoms = [p.multiple_uoms[0]];
  return p;
};

beforeEach(() => {
  routerMocks.push.mockReset();
  apiMocks.get.mockReset();
  apiMocks.send.mockReset();
  apiMocks.get.mockImplementation((url: string, onSuccess: any) => {
    if (url.includes('/items/')) onSuccess({ data: { item: basketProduct() } });
  });
});

describe('ItemCard', () => {
  it('basket product shows "View" instead of Add, and opens the basket sheet without adding to cart', async () => {
    const { store } = renderWithStore(<ItemCard itemDetails={basketProduct()} />);
    expect(screen.queryByText('Add')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /View/ }));
    expect(await screen.findByText('Fill your basket')).toBeInTheDocument();
    expect(store.getState().cart.items).toHaveLength(0);
    expect(apiMocks.send).not.toHaveBeenCalled();
  });

  it('closing the sheet via the backdrop does not trigger card navigation', async () => {
    renderWithStore(<ItemCard itemDetails={basketProduct()} />);
    await userEvent.click(screen.getByRole('button', { name: /View/ }));
    await screen.findByText('Fill your basket');
    await userEvent.click(screen.getByRole('dialog'));
    expect(screen.queryByText('Fill your basket')).not.toBeInTheDocument();
    expect(routerMocks.push).not.toHaveBeenCalled();
  });

  it('clicking the card body still navigates to the product page', async () => {
    renderWithStore(<ItemCard itemDetails={basketProduct()} />);
    await userEvent.click(screen.getByText('Grapefruit'));
    expect(routerMocks.push).toHaveBeenCalledWith('/grapefruit/501');
  });

  it('basket detected from uom.basket even without type (homepage/cart payload)', () => {
    const { type, ...noType } = basketProduct();
    renderWithStore(<ItemCard itemDetails={noType} />);
    expect(screen.getByRole('button', { name: /View/ })).toBeInTheDocument();
  });

  it('single-UOM normal product still adds directly', async () => {
    const { store } = renderWithStore(<ItemCard itemDetails={singleUom()} />);
    expect(screen.queryByRole('button', { name: /View/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('Add'));
    expect(store.getState().cart.items[0].multiple_uoms[0].cart_quantity).toBe(1);
  });

  it('multi-UOM product still opens the UOM popup instead of the basket sheet', async () => {
    renderWithStore(<ItemCard itemDetails={normalMultiUomProduct() as any} />);
    await userEvent.click(screen.getByText('Add'));
    expect(screen.queryByText('Fill your basket')).not.toBeInTheDocument();
    expect(screen.getAllByText('Apple').length).toBeGreaterThan(1); // card + popup header
  });

  it('out-of-stock basket shows Notify, not View', () => {
    renderWithStore(<ItemCard itemDetails={basketProduct({ is_available: false })} />);
    expect(screen.getByText('Notify')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /View/ })).not.toBeInTheDocument();
  });

  it('out-of-stock item still shows the OUT OF STOCK banner', () => {
    const p = singleUom();
    p.multiple_uoms[0].is_available = false;
    renderWithStore(<ItemCard itemDetails={p} />);
    expect(screen.getByText('OUT OF STOCK')).toBeInTheDocument();
    expect(screen.queryByText('COMING SOON')).not.toBeInTheDocument();
  });

  it('waitlist item shows COMING SOON instead of OUT OF STOCK', () => {
    const p = singleUom();
    p.multiple_uoms[0].is_available = false;
    p.show_waitlist_button = true;
    renderWithStore(<ItemCard itemDetails={p} />);
    expect(screen.getByText('COMING SOON')).toHaveClass('font-[SofiaPro]');
    expect(screen.queryByText('OUT OF STOCK')).not.toBeInTheDocument();
    expect(screen.queryByText('Notify')).not.toBeInTheDocument();
  });

  it('regular card: old price stacked above the price, add button centred against it', () => {
    const p = singleUom();
    p.multiple_uoms[0].market_price = 659;
    p.multiple_uoms[0].price = 439;
    renderWithStore(<ItemCard itemDetails={p} />);
    const price = screen.getByText('₹439');
    expect(screen.getByText('₹659')).toHaveClass('line-through');
    expect(price.parentElement).toHaveClass('flex-col', 'mob:flex-col');
    expect(price.closest('.justify-between')).toHaveClass('items-center', 'mob:items-center');
  });

  it('name is vertically centred in a fixed two-line box, so short names leave no gap above the pack size', () => {
    renderWithStore(<ItemCard itemDetails={singleUom()} />);
    const nameBox = screen.getByText(singleUom().name).parentElement;
    expect(nameBox).toHaveClass('flex', 'items-center', 'mob:h-[8.6vw]');
    expect(screen.getByText(singleUom().name)).toHaveClass('line-clamp-2');
  });
});
