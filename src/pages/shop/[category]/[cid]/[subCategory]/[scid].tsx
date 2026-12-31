import { GetServerSideProps } from 'next';
import Layout from '@/components/Layout';
import ProductsFilterSlider from '@/components/Shop/ProductsFilterSlider';
import FiltersHeaderSection from '@/components/Shop/FiltersHeaderSection';
import { Categories, CategorySeo, FooterDataType, MainMenuType, Products } from '@/utilities/types';
import { Box, Typography } from '@mui/material';
import CategorySection from '@/components/ShopV2/CategorySection';
import PopularProduce from '@/components/ShopV2/PopularProduce';
import BestSellers from '@/components/ShopV2/BestSellers';
import { header, request } from '@/utilities/request';
import { axiosFetch } from '@/utilities/hooks/useAxiosFetch';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { useGetDataFromApi } from '@/utilities/hooks/useGetDataFromApi';
import * as gtag from '@/utilities/gtag';
import { trackEvent } from '@/utilities/analytics';
import { AnalyticsEvents } from '@/utilities/analyticsEvents';
import Head from 'next/head';
import { protectedUrl, unprotectedUrl } from '@/url';
import { useAtom } from 'jotai';
import { addressAtom } from '@/features/Address/context/atoms';
import { getAddressAndStoreId } from '@/utilities/utils';
import CategoryAndSubCategory from '@/components/ShopV2/CategoryAndSubCategory/CategoryAndSubCategory';
import { useDispatch, useSelector } from 'react-redux';
import {
  setIsShopCategoriesFetched,
  setIsShopSubCategoriesFetched,
  setShopCategories,
  setShopSubCategories
} from '@/store/slice/shopCategoriesSlice';
import CardsWrapper from '@/components/ShopV2/shopDetails/CardsWrapper';
import { setIsProductListLoading, setProductList } from '@/store/slice/productsSlice';
import { useMediaQuery } from '@/utilities/hooks/useMediaQuery';
import DownloadAppWrapper from '@/components/downloadApp/DownloadAppWrapper';
import ShopHero from '@/components/ShopV2/ShopHero';
import FeatureStrip from '@/components/ShopV2/FeatureStrip';
import FeaturedProduct from '@/components/ShopV2/FeaturedProduct';
import WhyOriginAndTestimonial from '@/components/ShopV2/WhyOriginAndTestimonial';
import CustomHead from '@/components/shared/CustomHead';
import { CategoryFaq, CategoryIntro } from '@/components/ShopV2/CategorySeoContent';
import { originData } from '@/utilities/originData';
import { resolveStoreId } from '@/utilities/storeId';
import { PUBLIC_API_HEADERS } from '@/utilities/publicApiHeaders';

interface HomeProps {
  mainMenuItems: MainMenuType[];
  footerData: FooterDataType;
  initialItems?: any[] | null;
  subCategoryName?: string | null;
  categoryName?: string | null;
  seo?: CategorySeo | null;
}

interface FiltersType {
  category: any;
  cid: any;
  scid: any;
  subCategory: any;
}

interface FeaturedItemType {
  item: {
    id: number;
    item_code: string;
    name: string;
    image: string;
    multiple_images: string[];
    bg_color: string;
    navigation: {
      to: string;
    };
    is_greyed: boolean;
    is_available: boolean;
    is_orderable: boolean;
    tag_url: string | null;
    multiple_uoms: Array<{
      variant_id: number;
      name: string | null;
      uom_id: number;
      unit: string;
      minimum_quantity: number;
      maximum_quantity: number;
      stepper_quantity: number;
      is_visible: boolean;
      is_available: boolean;
      is_default: boolean;
      price: number;
      platform_id: number;
      formatted_price: string;
      cart_quantity: number;
      conversion_text: string;
      is_not_discounted: boolean;
      ripeness_types: any;
      cart_ripeness: any;
      market_price: number;
    }>;
  };
  info: {
    info: Array<{
      type: string;
      title: string;
      details: Array<{
        description?: string;
        title?: string;
      }>;
      sub_title?: string;
    }>;
  };
  upsell_items: any[];
}

const toTitleCase = (slug: string) =>
  slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const ShopDetails = (props: HomeProps) => {
  const mobile = useMediaQuery(600);

  const [filters, setFilters] = useState<FiltersType>({
    category: null,
    cid: null,
    scid: null,
    subCategory: null
  });

  const [featuredItem, setFeaturedItem] = useState<FeaturedItemType | null>(null);

  const {
    mainMenuItems,
    footerData,
    initialItems,
    subCategoryName: ssrSubCategoryName,
    categoryName: ssrCategoryName
  } = props;
  const dispatch = useDispatch();
  const router = useRouter();
  const { query, isReady } = router;
  // Sub-category tabs switch with shallow routing (no new server render), so the SEO and names for the
  // tab being viewed come from its listing response; the server-rendered ones cover the first page.
  const [ssrScid] = useState(() => String(router.query.scid ?? ''));
  const [liveListing, setLiveListing] = useState<{
    scid: string;
    seo: CategorySeo | null;
    subCategoryName: string | null;
    categoryName: string | null;
  } | null>(null);
  const isOtherTab = liveListing !== null && liveListing.scid !== ssrScid;
  const seo = isOtherTab ? liveListing.seo : (props.seo ?? liveListing?.seo ?? null);
  const subCategoryName = isOtherTab ? liveListing.subCategoryName : ssrSubCategoryName;
  const apiCategoryName = isOtherTab ? liveListing.categoryName : ssrCategoryName;
  const getDataFromApi = useGetDataFromApi();
  const shopCategories = useSelector((state: any) => state.shopCategories);
  const products = useSelector((state: any) => state.products);
  // console.log(products, "PRODUCTS")

  useEffect(() => {
    if (isReady) {
      const token = localStorage.getItem('user_token');
      const addressFromLs = getAddressAndStoreId();
      let additionalHeaders = {};

      let apiUrl;

      if (token && addressFromLs) {
        apiUrl =
          process.env.NEXT_PUBLIC_BACKEND_API_URL +
          protectedUrl['getCategories'] +
          `/${query.cid}` +
          `/sub-categories/${query.scid}`;
      } else {
        apiUrl =
          process.env.NEXT_PUBLIC_BACKEND_API_URL +
          unprotectedUrl['getCategories'] +
          `/${query.cid}` +
          `/sub-categories/${query.scid}`;
      }

      const storeId = resolveStoreId();
      if (storeId) {
        additionalHeaders = {
          'store-id': storeId
        };
      }
      const { category, cid, subCategory, scid } = query;
      setFilters({
        ...filters,
        category,
        cid,
        scid,
        subCategory
      });
      dispatch(setProductList([]));
      dispatch(setIsProductListLoading(true));
      setFeaturedItem(null);
      const successHandler = (data: any) => {
        dispatch(setProductList(data?.items));
        dispatch(setIsProductListLoading(false));
        setLiveListing({
          scid: String(scid ?? ''),
          seo: data?.seo ?? null,
          subCategoryName:
            data?.name ?? data?.sub_categories?.find((sub: any) => String(sub.id) === String(scid))?.name ?? null,
          categoryName: data?.parent_category_name ?? null
        });

        dispatch(setShopSubCategories(data?.sub_categories));
        dispatch(setIsShopSubCategoriesFetched(false));
        setFeaturedItem(data?.featured_item || null);
      };
      const failureHandler = (data: any) => {
        dispatch(setIsProductListLoading(false));
      };
      getDataFromApi(apiUrl, successHandler, failureHandler, additionalHeaders);

      // Track Category View
      gtag.event({
        action: 'view_item_list',
        category: 'Navigation',
        label: `${query.category} - ${query.subCategory}`,
        items: [] // Optionally pass items once fetched
      });

      // CleverTap events
      trackEvent(AnalyticsEvents.CATEGORY_VIEWED, {
        category_name: String(query.category || '')
      });
      trackEvent(AnalyticsEvents.SUB_CATEGORY_VIEWED, {
        sub_category_name: String(query.subCategory || '')
      });
    }
  }, [isReady, query]);

  useEffect(() => {
    if (!shopCategories.isCategoriesFetched) {
      const token = localStorage.getItem('user_token');
      const addressFromLs = getAddressAndStoreId();
      let apiUrl;
      let additionalHeaders = {};
      if (token && addressFromLs) {
        apiUrl = process.env.NEXT_PUBLIC_BACKEND_API_URL + protectedUrl['getShopDetails'];
      } else {
        apiUrl = process.env.NEXT_PUBLIC_BACKEND_API_URL + unprotectedUrl['getShopDetails'];
      }

      const storeId = resolveStoreId();
      if (storeId) {
        additionalHeaders = {
          'store-id': storeId
        };
      }
      const successHandler = (data: any) => {
        // console.log(data,"data")
        dispatch(setShopCategories(data?.data));
        dispatch(setIsProductListLoading(false));
        dispatch(setIsShopCategoriesFetched(true));
      };
      const failureHandler = (data: any) => {
        dispatch(setIsProductListLoading(false));
      };

      getDataFromApi(apiUrl, successHandler, failureHandler, additionalHeaders);
    }
  }, []);

  // Names come from the API; the URL slug is only a fallback when the API did not send them.
  const categoryName = apiCategoryName || toTitleCase(String(query.category || ''));
  const seoLabel =
    subCategoryName && subCategoryName !== categoryName ? `${subCategoryName} - ${categoryName}` : categoryName;
  // Title, description, heading, intro and FAQ are edited by marketing in the admin panel (`seo`);
  // generated text is used for anything left empty.
  const seoTitle = seo?.title || `${seoLabel} | Origin Fresh`;
  const seoDescription =
    seo?.description || `Buy fresh ${seoLabel} online at Origin Fresh. Farm-fresh quality delivered to your doorstep.`;
  const itemListStructuredData = initialItems?.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: seo?.h1 || seoLabel,
        itemListElement: initialItems.slice(0, 50).map((item: any, index: number) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: `https://originfresh.in/${encodeURIComponent(String(item.name).replace(/ /g, '-').toLowerCase())}/${item.id}`,
          name: item.name
        }))
      }
    : null;
  const breadcrumbStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://originfresh.in' },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: 'https://originfresh.in/shop' },
      { '@type': 'ListItem', position: 3, name: seoLabel }
    ]
  };
  // No FAQPage structured data: Google only accepts it for FAQs visible on the page, and these are hidden.

  return (
    <Layout mainMenuItems={mainMenuItems} footerData={footerData} isHeaderSticky={true}>
      <CustomHead title={seoTitle} description={seoDescription} />
      <Head>
        {itemListStructuredData && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListStructuredData) }}
          />
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbStructuredData) }}
        />
      </Head>
      {/* <ShopHero /> */}
      {/* <FeatureStrip /> */}
      <div className="flex flex-col items-center justify-center mob:pt-[25vw] mt-[7vw]">
        <div className="flex flex-col gap-[2.2vw] w-[80.7vw] mob:w-full  mob:px-[4vw] pb-[10vw] relative ">
          <CategoryIntro heading={seo?.h1} fallbackHeading={seoLabel} intro={seo?.intro} />
          {filters.category ? <CategoryAndSubCategory filters={filters} setFilters={setFilters} /> : null}
          {featuredItem?.item && <FeaturedProduct featuredItems={[featuredItem]} />}
          <CardsWrapper fallbackItems={initialItems ?? undefined} />
          <CategoryFaq faq={seo?.faq} />
        </div>
      </div>
      {/* <div className='mob:mb-[2vw]'>
        <CategorySection />
      </div> */}
      {/* <div className="flex flex-col gap-[2.2vw] w-[80.7vw] pt-[2.5vw] mob:w-full mob:px-[4vw] pb-[3vw] relative mx-auto">
        <WhyOriginAndTestimonial category={filters.category} />
      </div> */}
    </Layout>
  );
};

export const getServerSideProps: GetServerSideProps = async ({ params, res }) => {
  const cid = String(params?.cid ?? '');
  const scid = String(params?.scid ?? '');

  if (!/^\d+$/.test(cid) || !/^\d+$/.test(scid)) {
    return { notFound: true };
  }

  try {
    const [categoryResponse] = await Promise.all([
      // Public skip-login endpoint: no token or store-id needed, returns default-store items.
      fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_API_URL}${unprotectedUrl['getCategories']}/${cid}/sub-categories/${scid}`,
        { headers: PUBLIC_API_HEADERS }
      ).catch(() => null)
    ]);

    if (categoryResponse?.status === 404) {
      return { notFound: true };
    }

    const { mainMenuItems, footerData } = originData;
    const categoryJson = categoryResponse?.ok ? await categoryResponse.json().catch(() => null) : null;
    const subCategoryName =
      categoryJson?.name ?? categoryJson?.sub_categories?.find((sub: any) => String(sub.id) === scid)?.name ?? null;

    // Same HTML for every visitor (personalisation happens client-side), so it is safe to cache at the edge.
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');

    return {
      props: {
        mainMenuItems,
        footerData,
        initialItems: categoryJson?.items ?? null,
        subCategoryName,
        categoryName: categoryJson?.parent_category_name ?? null,
        seo: categoryJson?.seo ?? null
      }
    };
  } catch (error) {
    console.error('Error fetching category page data:', error);
    return {
      props: {
        mainMenuItems: [],
        footerData: {},
        initialItems: null,
        subCategoryName: null,
        categoryName: null,
        seo: null
      }
    };
  }
};

export default ShopDetails;
