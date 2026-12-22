import React from 'react';
import { GetServerSideProps } from 'next';
import Layout from '@/components/Layout';
import CustomHead from '@/components/shared/CustomHead';
import { SUBSCRIPTION_SEO } from '@/components/subscription/subscriptionSeo';
import { FooterDataType, MainMenuType } from '@/utilities/types';
import SubscriptionProductDetails from '@/components/subscription/pdp/SubscriptionProductDetails';
import SubscriptionBoxHeader from '@/components/subscription/SubscriptionBoxHeader';
import { originData } from '@/utilities/originData';

interface SubscriptionPDPPageProps {
  mainMenuItems: MainMenuType[];
  footerData: FooterDataType;
}

const SubscriptionPDPPage = ({ mainMenuItems, footerData }: SubscriptionPDPPageProps) => {
  return (
    <Layout
      isHeader={false}
      mainMenuItems={mainMenuItems}
      footerData={footerData}
      isHeaderSticky={true}
      useTopPadding={false}
    >
      <CustomHead title={SUBSCRIPTION_SEO.title} description={SUBSCRIPTION_SEO.description} />
      <SubscriptionBoxHeader isHeaderSticky={true} />
      <main className="bg-white pt-[65px] md:pt-[72px]">
        <SubscriptionProductDetails />
      </main>
    </Layout>
  );
};

export const getServerSideProps: GetServerSideProps = async () => {
  try {
    const originApiData = originData;
    const { mainMenuItems, footerData } = originApiData;

    return {
      props: {
        mainMenuItems: mainMenuItems || [],
        footerData: footerData || {}
      }
    };
  } catch (error) {
    console.error('Error fetching layout data for subscription PDP:', error);
    return {
      props: {
        mainMenuItems: [],
        footerData: {}
      }
    };
  }
};

export default SubscriptionPDPPage;
