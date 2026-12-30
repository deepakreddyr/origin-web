import Layout from '@/components/Layout';
import ProductDetailsWrapper from '@/components/productDetails/ProductDetailsWrapper';
import { unprotectedUrl } from '@/url';
import { ItemSeo } from '@/utilities/types';
import { useMediaQuery } from '@/utilities/hooks/useMediaQuery';
import { GetServerSideProps } from 'next';
import CategorySection from '@/components/ShopV2/CategorySection';
import { originData } from '@/utilities/originData';
import { PUBLIC_API_HEADERS } from '@/utilities/publicApiHeaders';

interface UOM {
  price: number;
  unit: string;
  uom_id: number;
  variant_id: number;
  is_default: boolean;
  is_available: boolean;
  is_visible: boolean;
  market_price: number;
  minimum_quantity: number;
  maximum_quantity: number;
  stepper_quantity: number;
  conversion_text: string;
  ripeness_types: any;
  [key: string]: any;
}

interface InfoDetail {
  description: string;
  [key: string]: any;
}

interface InfoSection {
  title: string;
  type: string;
  sub_title?: string;
  details: InfoDetail[];
}

interface ProductDetailPageProps {
  mainMenuItems: any[];
  footerData: any;
  initialProductDetails: any;
  initialSeo?: ItemSeo | null;
}

const ProductDetailPage = (props: ProductDetailPageProps) => {
  const { mainMenuItems, footerData, initialProductDetails, initialSeo } = props;
  const mobile = useMediaQuery(600);

  return (
    <Layout
      mainMenuItems={mainMenuItems}
      footerData={footerData}
      isHeaderSticky={mobile ? false : true}
      useTopPadding={true}
    >
      <ProductDetailsWrapper initialProductDetails={initialProductDetails} seo={initialSeo} />
    </Layout>
  );
};

export const getServerSideProps: GetServerSideProps = async ({ params, res }) => {
  const id = String(params?.id ?? '');

  // Product ids are numeric; anything else (e.g. /shop-all/fresh-fruits) is not a product page.
  if (!/^\d+$/.test(id)) {
    return { notFound: true };
  }

  try {
    const [productResponse] = await Promise.all([
      // Public skip-login endpoint: works without a token or store-id, so crawlers get default-store data.
      fetch(`${process.env.NEXT_PUBLIC_BACKEND_API_URL}${unprotectedUrl['searchForProduct']}/${id}`, {
        headers: PUBLIC_API_HEADERS
      })
    ]);

    if (productResponse.status === 404) {
      return { notFound: true };
    }

    const originApiData = originData;
    const { mainMenuItems, footerData } = originApiData;
    const productData = productResponse.ok ? await productResponse.json() : null;

    // Same HTML for every visitor (personalisation happens client-side), so it is safe to cache at the edge.
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');

    return {
      props: {
        mainMenuItems,
        footerData,
        initialProductDetails: productData?.data ?? null,
        initialSeo: productData?.seo ?? null
      }
    };
  } catch (error) {
    console.error('Error fetching product page data:', error);
    return {
      props: {
        mainMenuItems: [],
        footerData: {},
        initialProductDetails: null,
        initialSeo: null
      }
    };
  }
};

export default ProductDetailPage;
