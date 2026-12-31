import '@/__tests__/utils/mocks';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FeaturedProduct from '@/components/ShopV2/FeaturedProduct';
import { renderWithStore } from '@/__tests__/utils/renderWithStore';

vi.mock('@/utilities/gtag', () => ({ event: vi.fn() }));
vi.mock('@/hooks/useWaitlist', () => ({
  useWaitlist: () => ({ toast: { visible: false, message: '', type: 'success' }, closeToast: vi.fn() })
}));

const LONG = 'Crisp, juicy and sweet. '.repeat(20).trim();

const featured = (description: string): any => ({
  item: {
    id: 7,
    name: 'Brown Korean Pear',
    image: 'https://cdn.example/pear.webp',
    is_available: true,
    multiple_uoms: [
      {
        variant_id: 70,
        unit: '1 piece',
        price: 699,
        market_price: 0,
        is_default: true,
        is_available: true,
        minimum_quantity: 1,
        maximum_quantity: 5,
        stepper_quantity: 1,
        ripeness_types: null
      }
    ]
  },
  info: { info: [{ type: 'normal', title: 'About', details: [{ description }] }] },
  upsell_items: []
});

// jsdom has no layout: pretend the paragraph overflows its clamped height when `overflowing`
const mockOverflow = (overflowing: boolean) => {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(overflowing ? 200 : 60);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(60);
};

afterEach(() => vi.restoreAllMocks());

describe('FeaturedProduct description', () => {
  it('a long description is clamped and expands / collapses when tapped', async () => {
    mockOverflow(true);
    renderWithStore(<FeaturedProduct featuredItems={[featured(LONG)]} />);
    const text = screen.getByText(LONG);
    expect(text).toHaveClass('line-clamp-3');

    await userEvent.click(screen.getByRole('button', { name: 'Read more' }));
    expect(text).not.toHaveClass('line-clamp-3');
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');

    await userEvent.click(text);
    expect(text).toHaveClass('line-clamp-3');
    expect(screen.getByRole('button', { name: 'Read more' })).toBeInTheDocument();
  });

  it('a short description shows no "Read more"', () => {
    mockOverflow(false);
    renderWithStore(<FeaturedProduct featuredItems={[featured('Sweet and crisp.')]} />);
    expect(screen.getByText('Sweet and crisp.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Read more' })).not.toBeInTheDocument();
  });
});
