import ItemCard from '@/components/shared/ItemCard';
import ProductCardLoader from '@/components/skeletonLoaders/shop/ProductCardLoader';
import React from 'react';
import { useSelector } from 'react-redux';
import { seededAttr, useServerSeed } from '@/utilities/hooks/useServerSeed';

interface CardsWrapperProps {
  // Server-rendered default-store items, shown while the client fetch is in flight — only to visitors
  // without a store (it is what their own call returns). Visitors with a store see the loader.
  fallbackItems?: any[];
}

const CardsWrapper = ({ fallbackItems }: CardsWrapperProps) => {
  const products = useSelector((state: any) => state.products);
  const seedItems = useServerSeed(fallbackItems);
  // console.log(products,"products");
  if (products.isProductListLoading && !seedItems?.length) return <ProductCardLoader />;
  const isSeeded = products.isProductListLoading;
  const itemsToRender = isSeeded ? seedItems : products.productsList;

  return (
    <div
      {...seededAttr(isSeeded)}
      className="grid grid-cols-4 md:grid-cols-4 sm:grid-cols-3 mob:grid-cols-2 gap-[3.5vw] md:gap-[5vw] mob:gap-[5vw] w-full justify-items-center"
    >
      {itemsToRender?.map((item: any) => (
        <div key={item.id}>
          <ItemCard itemDetails={item} />
        </div>
      ))}
    </div>
  );
};

export default CardsWrapper;
