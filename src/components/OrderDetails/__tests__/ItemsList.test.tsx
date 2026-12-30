import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ItemsList from '@/components/OrderDetails/ItemsList';

vi.mock('next/image', () => ({
  default: (props: any) => (
    <img src={typeof props.src === 'string' ? props.src : ''} alt={props.alt} onError={props.onError} />
  )
}));

const order = (items: any[]) => ({ order_code: '14140665', items, refunds: null, multiple_refunds: [] });

const basketLine = {
  id: 1,
  item_code: 'GRAPEFRUIT-BSK',
  name: 'Grapefruit',
  image: 'https://broken.example/grapefruit.png',
  ordered_uoms: [
    {
      variant_id: 9001,
      unit: '1 Piece',
      cart_quantity: 1,
      price: 95,
      subtotal: 2095,
      market_price_sub_total: 0,
      gift_text: 'Happy birthday!',
      basket_items: [{ id: 12, name: 'Onion Indian', uom: 'Pack (500g)', cart_qty: 2, image: null }]
    }
  ]
};

const normalLine = {
  id: 2,
  item_code: 'KIWI',
  name: 'Kiwi Golden Zespri- New Zealand',
  image: 'kiwi.png',
  ordered_uoms: [
    { variant_id: 1, unit: 'Pack Of 3', cart_quantity: 1, price: 395, subtotal: 395, market_price_sub_total: 415 }
  ]
};

describe('ItemsList', () => {
  it('does not render a stray "0" for baskets (market_price_sub_total = 0)', () => {
    render(<ItemsList orderDetailsData={order([basketLine])} />);
    expect(screen.getByText('₹2095')).toBeInTheDocument();
    expect(screen.queryByText('0')).not.toBeInTheDocument();
    expect(screen.queryByText('₹0')).not.toBeInTheDocument();
  });

  it('still shows the strikethrough market price for normal items', () => {
    render(<ItemsList orderDetailsData={order([normalLine])} />);
    expect(screen.getByText('₹415')).toHaveClass('line-through');
    expect(screen.getByText('₹395')).toBeInTheDocument();
  });

  it('basket line shows Gift Card Added and expands its items and gift message', async () => {
    render(<ItemsList orderDetailsData={order([basketLine])} />);
    expect(screen.getByText('Gift Card Added')).toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: /View Items/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Onion Indian (Pack (500g)) x 2')).toBeInTheDocument();
    expect(screen.getByText('Happy birthday!')).toBeInTheDocument();
  });

  it('missing or broken images fall back to the placeholder', () => {
    render(<ItemsList orderDetailsData={order([basketLine])} />);
    const img = screen.getByAltText('Grapefruit');
    fireEvent.error(img);
    expect(img.getAttribute('src')).toContain('sampleimg2.png');
    expect(within(document.body).getByAltText('Onion Indian').getAttribute('src')).toContain('sampleimg2.png');
  });
});
