import ItemCard from '@/components/shared/ItemCard';
import ProductCardLoader from '@/components/skeletonLoaders/shop/ProductCardLoader';
import React from 'react';
import { useSelector } from 'react-redux';

interface CardsWrapperProps {
  // Server-rendered default-store items, shown while the client fetch (with the visitor's store-id) is in flight.
  fallbackItems?: any[];
}

const CardsWrapper = ({ fallbackItems }: CardsWrapperProps) => {
  const products = useSelector((state: any) => state.products);
  // console.log(products,"products");
  if (products.isProductListLoading && !fallbackItems?.length) return <ProductCardLoader />;
  const itemsToRender = products.isProductListLoading ? fallbackItems : products.productsList;

  return (
    <div className="grid grid-cols-4 md:grid-cols-4 sm:grid-cols-3 mob:grid-cols-2 gap-[3.5vw] md:gap-[5vw] mob:gap-[5vw] w-full justify-items-center">
      {itemsToRender?.map((item: any) => (
        <div key={item.id}>
          <ItemCard itemDetails={item} />
        </div>
      ))}
    </div>
  );
};

export default CardsWrapper;
