import '@/__tests__/utils/mocks';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import CardsWrapper from '@/components/ShopV2/shopDetails/CardsWrapper';
import PopularProduceMob from '@/components/ShopV2/PopularProduceMob';

vi.mock('@/components/shared/ItemCard', () => ({ default: ({ itemDetails }: any) => <p>{itemDetails.name}</p> }));
vi.mock('@/components/skeletonLoaders/shop/ProductCardLoader', () => ({ default: () => <p>loading-skeleton</p> }));

const renderCards = (products: any, fallbackItems?: any[]) => {
  const store = configureStore({ reducer: { products: () => products } });
  return render(
    <Provider store={store}>
      <CardsWrapper fallbackItems={fallbackItems} />
    </Provider>
  );
};

const seed = [{ id: 1, name: 'Default-store Apple' }];

describe('CardsWrapper', () => {
  it('visitor without a store: shows the server items while loading, marked as seeded', () => {
    const { container } = renderCards({ isProductListLoading: true, productsList: [] }, seed);
    expect(screen.getByText('Default-store Apple')).toBeInTheDocument();
    expect(container.querySelector('[data-store-seeded]')).not.toBeNull();
  });

  it('visitor with a store: shows the loader, never the default-store items', () => {
    localStorage.setItem('selected_address', JSON.stringify({ store_id: 7 }));
    renderCards({ isProductListLoading: true, productsList: [] }, seed);
    expect(screen.getByText('loading-skeleton')).toBeInTheDocument();
    expect(screen.queryByText('Default-store Apple')).not.toBeInTheDocument();
  });

  it('shows only the API list once it arrives', () => {
    localStorage.setItem('selected_address', JSON.stringify({ store_id: 7 }));
    const { container } = renderCards(
      { isProductListLoading: false, productsList: [{ id: 2, name: 'My-store Apple' }] },
      seed
    );
    expect(screen.getByText('My-store Apple')).toBeInTheDocument();
    expect(screen.queryByText('Default-store Apple')).not.toBeInTheDocument();
    expect(container.querySelector('[data-store-seeded]')).toBeNull();
  });
});

describe('PopularProduceMob', () => {
  it('renders nothing (no placeholder heading) without items', () => {
    const { container } = render(<PopularProduceMob categoryDetail={{ title: 'Popular Produce', data: [] }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
