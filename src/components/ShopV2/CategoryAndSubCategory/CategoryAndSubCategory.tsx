import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import Dropdown from './Dropdown';
import { useRouter } from 'next/router';
import SubCategoryPills from './SubCategoryPills';
import DropdownAndPillsSkeleton from '@/components/skeletonLoaders/shop/DropdownAndPillsSkeleton';
import { Flag } from '@mui/icons-material';
import { useHideOnScroll } from '@/utilities/hooks/useHideOnScroll';

interface Props {
  filters: any;
  setFilters: any;
}

const CategoryAndSubCategory = (props: Props) => {
  // the header slides away while scrolling down, so the pills move up into its place
  const isHeaderHidden = useHideOnScroll();
  const { filters, setFilters } = props;
  const [dropdownList, setDropdownList] = useState([]);
  const shopCategories = useSelector((state: any) => state.shopCategories);
  const products = useSelector((state: any) => state.products);
  const router = useRouter();
  const { query, isReady } = router;

  useEffect(() => {
    const handleBackNavigation = (url: string) => {
      if (url !== '/shop') {
        router.replace('/shop');
      }
    };

    router.beforePopState(() => {
      router.replace('/shop');
      return false;
    });

    return () => {
      router.beforePopState(() => true);
    };
  }, [router]);

  useEffect(() => {
    if (shopCategories.isCategoriesFetched) {
      const list = shopCategories.categories.find((item: any) => item.type === 'main-category');
      setDropdownList(list.data);
    }
  }, [shopCategories.isCategoriesFetched, shopCategories.categories]);

  const handleStateChange = (value: any, name: any) => {
    let url: any;
    if (name === 'category') {
      const categories = shopCategories.categories.find((item: any) => item.type === 'main-category');
      const defaultSubCategoryList = categories.data.find((item: any) => item.name === value.name);

      const categorySlug = value.name.replace(/ /g, '-').toLowerCase();
      const firstSub = defaultSubCategoryList.sub_categories[0];
      const subCategorySlug = firstSub.name.replace(/ /g, '-').toLowerCase();
      const subCategoryId = firstSub.id;

      url = `/shop/${categorySlug}/${value.id}/${subCategorySlug}/${subCategoryId}`;
    } else if (name === 'subCategory') {
      const categorySlug = String(filters.category).replace(/ /g, '-').toLowerCase();
      const subCategorySlug = value.name.replace(/ /g, '-').toLowerCase();
      url = `/shop/${categorySlug}/${filters.cid}/${subCategorySlug}/${value.id}`;
    }

    router.push(url, undefined, { shallow: true, scroll: false });
  };

  const handleSubCategoryChange = (value: any, name: any) => {
    let url: any;
    const categorySlug = String(filters.category).replace(/ /g, '-').toLowerCase();
    const subCategorySlug = value.name.replace(/ /g, '-').toLowerCase();
    url = `/shop/${categorySlug}/${filters.cid}/${subCategorySlug}/${value.id}`;
    router.push(url, undefined, { shallow: true, scroll: false });
  };
  const toTitleCase = (str: string) => {
    // console.log(str);
    return str
      .replace(/-/g, ' ') // Replace hyphens with spaces
      .replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
  };

  return (
    // <div className="sticky top-0 pt-10 md:pt-[4vw] pb-3 md:pb-[1.2vw] mb-0 px-4 md:p-[1.1vw] flex flex-col gap-3 md:gap-[1.1vw] bg-[#FFF9E5] z-[1]">
    <div
      className={`sticky ${isHeaderHidden ? 'top-0' : 'top-[22vw] md:top-[6.5vw]'} mb-0 z-[9] bg-white transition-[top] duration-300`}
      style={{ width: '100vw', marginLeft: 'calc(-50vw + 50%)', marginRight: 'calc(-50vw + 50%)' }}
    >
      <div className="w-[80.7vw] mob:w-full mob:px-[4vw] mx-auto pt-4 md:pt-[1.1vw] pb-3 md:pb-[1.2vw] flex flex-col gap-3 md:gap-[1.1vw]">
        {products.isProductListLoading ? (
          <DropdownAndPillsSkeleton />
        ) : (
          <>
            <Dropdown
              value={toTitleCase(filters.category)}
              valueId={filters.scid}
              name={'category'}
              placeholder={''}
              handler={handleStateChange}
              list={dropdownList}
            />
            <SubCategoryPills
              value={filters.subCategory}
              valueId={filters.scid}
              name={'subCategory'}
              handler={handleStateChange}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default CategoryAndSubCategory;
