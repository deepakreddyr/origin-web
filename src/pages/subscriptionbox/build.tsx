import React from 'react';
import { GetServerSideProps } from 'next';
import Layout from '@/components/Layout';
import CustomHead from '@/components/shared/CustomHead';
import { FooterDataType, MainMenuType } from '@/utilities/types';
import SubscriptionBoxHeader from '@/components/subscription/SubscriptionBoxHeader';
import LatitudeJourney from '@/components/subscription/latitude/LatitudeJourney';
import {
  BasketSeo,
  JsonLd,
  SUBSCRIPTION_SEO,
  basketJsonLd,
  buildBasketSeo
} from '@/components/subscription/subscriptionSeo';
import { unprotectedUrl } from '@/url';
import { originData } from '@/utilities/originData';
import { PUBLIC_API_HEADERS } from '@/utilities/publicApiHeaders';

interface LatitudeBuildPageProps {
  mainMenuItems: MainMenuType[];
  footerData: FooterDataType;
  // head data for the basket in ?basket=, fetched server-side for crawlers; the page itself loads client-side
  basketSeo: BasketSeo | null;
}

const LatitudeBuildPage = ({ mainMenuItems, footerData, basketSeo }: LatitudeBuildPageProps) => {
  return (
    <Layout
      isHeader={false}
      mainMenuItems={mainMenuItems}
      footerData={footerData}
      isHeaderSticky={true}
      useTopPadding={false}
    >
      <CustomHead
        title={basketSeo?.title || SUBSCRIPTION_SEO.title}
        description={basketSeo?.description || SUBSCRIPTION_SEO.description}
        canonical={basketSeo?.canonical}
        ogType={basketSeo ? 'product' : 'website'}
        {...(basketSeo?.image && { ogImage: basketSeo.image })}
        noIndex={!basketSeo}
      />
      {basketSeo && <JsonLd data={basketJsonLd(basketSeo)} />}
      <SubscriptionBoxHeader isHeaderSticky={true} />
      <main className="bg-[#FBF9F4] min-h-screen overflow-x-clip pt-[65px] md:pt-[72px]">
        <LatitudeJourney />
      </main>
    </Layout>
  );
};

export const getServerSideProps: GetServerSideProps = async ({ query, res }) => {
  const basket = Array.isArray(query.basket) ? query.basket[0] : query.basket;
  const basketId = basket && /^\d+$/.test(basket) ? Number(basket) : null;

  try {
    const [basketResponse] = await Promise.all([
      // Public skip-login item detail (default store), like the product page: only feeds the head
      basketId
        ? fetch(`${process.env.NEXT_PUBLIC_BACKEND_API_URL}${unprotectedUrl['searchForProduct']}/${basketId}`, {
            headers: PUBLIC_API_HEADERS
          }).catch(() => null)
        : Promise.resolve(null)
    ]);
    const originApiData = originData;
    const { mainMenuItems, footerData } = originApiData;
    const basketSeo =
      basketId && basketResponse?.ok ? buildBasketSeo(basketId, await basketResponse.json().catch(() => null)) : null;

    // Same HTML for every visitor (store prices load client-side), so it is safe to cache at the edge.
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');

    return {
      props: {
        mainMenuItems: mainMenuItems || [],
        footerData: footerData || {},
        basketSeo
      }
    };
  } catch (error) {
    console.error('Error fetching data for the subscription plan page:', error);
    return {
      props: {
        mainMenuItems: [],
        footerData: {},
        basketSeo: null
      }
    };
  }
};

export default LatitudeBuildPage;
