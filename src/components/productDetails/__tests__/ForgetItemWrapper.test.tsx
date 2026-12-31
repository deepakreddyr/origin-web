import '@/__tests__/utils/mocks';
import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import ForgetItemWrapper from '@/components/productDetails/ForgetItemWrapper';
import { renderWithStore } from '@/__tests__/utils/renderWithStore';

vi.mock('@/utilities/gtag', () => ({ event: vi.fn() }));
vi.mock('@mui/material', async (orig) => ({ ...(await orig<any>()), useMediaQuery: () => false }));

const item = (id: number, name: string, uom: Record<string, any> = {}) => ({
  id,
  item_code: `IT${id}`,
  name,
  image: `https://cdn.example/${id}.webp`,
  multiple_images: [],
  availability: true,
  multiple_uoms: [
    {
      variant_id: id * 10,
      unit: 'Pack of 2',
      minimum_quantity: 1,
      maximum_quantity: 10,
      stepper_quantity: 1,
      is_available: true,
      is_default: true,
      price: 129,
      market_price: 194,
      cart_quantity: 0,
      ripeness_types: null,
      ...uom
    }
  ]
});

describe('ForgetItemWrapper (product page "Forgot to add?")', () => {
  it('renders the heading, the green line and a card per upsell item', () => {
    const { container } = renderWithStore(
      <ForgetItemWrapper items={[item(1, 'Apple Red Delicious'), item(2, 'Grapes Red Globe', { unit: '250g' })]} />
    );
    expect(screen.getByRole('heading', { name: 'Forgot to add?' })).toBeInTheDocument();
    expect(container.querySelector('[style*="linear-gradient"]')).toBeInTheDocument();
    expect(screen.getByText('Apple Red Delicious')).toBeInTheDocument();
    expect(screen.getByText('Grapes Red Globe')).toBeInTheDocument();
  });

  it('shows the pack size above the price, with the old price stacked over it on mobile', () => {
    renderWithStore(<ForgetItemWrapper items={[item(1, 'Apple Red Delicious')]} />);
    const unit = screen.getByText('Pack of 2');
    const price = screen.getByText('₹129');
    expect(unit.compareDocumentPosition(price) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(price.parentElement).toHaveClass('mob:flex-col');
    // the pack size has its own row, outside the price + add row, so it lines up across cards
    expect(unit.closest('.justify-between')).toBeNull();
    // the add button is centred against the two-line price, not bottom aligned beside the old price
    expect(price.closest('.justify-between')).toHaveClass('items-center', 'mob:items-center');
    expect(screen.getByText('₹194')).toHaveClass('line-through');
  });

  it('uses compact cards on mobile only', () => {
    const { container } = renderWithStore(<ForgetItemWrapper items={[item(1, 'Apple Red Delicious')]} />);
    const card = container.querySelector('[class*="mob:max-w-[30vw]"]');
    expect(card).toBeInTheDocument();
    expect(card).toHaveClass('md:max-w-[16.67vw]');
  });

  it('renders nothing without usable items', () => {
    const { container } = renderWithStore(<ForgetItemWrapper items={[{ ...item(1, 'No Pack'), multiple_uoms: [] }]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
