import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BasketViewButton from '@/components/shared/BasketSheet/BasketViewButton';

describe('BasketViewButton', () => {
  it('renders the label with an arrow and handles clicks', async () => {
    const onClick = vi.fn();
    const { container } = render(<BasketViewButton onClick={onClick} />);
    expect(screen.getByRole('button', { name: 'View' })).toBeInTheDocument();
    expect(container.querySelector('svg')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('cta variant takes a custom label', () => {
    render(<BasketViewButton variant="cta" label="Fill your basket" onClick={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Fill your basket' })).toBeInTheDocument();
  });
});
