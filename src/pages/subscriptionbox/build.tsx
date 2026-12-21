import React from 'react';
import { GetServerSideProps } from 'next';
import Layout from '@/components/Layout';
import CustomHead from '@/components/shared/CustomHead';
import { FooterDataType, MainMenuType } from '@/utilities/types';
import SubscriptionBoxHeader from '@/components/subscription/SubscriptionBoxHeader';
import LatitudeJourney from '@/components/subscription/latitude/LatitudeJourney';

interface LatitudeBuildPageProps {
  mainMenuItems: MainMenuType[];
  footerData: FooterDataType;
}

const LatitudeBuildPage = ({ mainMenuItems, footerData }: LatitudeBuildPageProps) => {
  return (
    <Layout
      isHeader={false}
      mainMenuItems={mainMenuItems}
      footerData={footerData}
      isHeaderSticky={true}
      useTopPadding={false}
    >
      <CustomHead
        title="Build Your Crate | Subscription Box | Origin Fresh"
        description="Pick your basket, choose a continent and get 2–3 global surprise finds in every Sunday crate from Origin Fresh."
      />
      <SubscriptionBoxHeader isHeaderSticky={true} />
      <main className="bg-[#FBF9F4] min-h-screen overflow-x-clip pt-[65px] md:pt-[72px]">
        <LatitudeJourney />
      </main>
    </Layout>
  );
};

export const getServerSideProps: GetServerSideProps = async () => {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/originApi`);
    const originApiData = await response.json();
    const { mainMenuItems, footerData } = originApiData;

    return {
      props: {
        mainMenuItems: mainMenuItems || [],
        footerData: footerData || {}
      }
    };
  } catch (error) {
    console.error('Error fetching layout data for Latitude Series journey:', error);
    return {
      props: {
        mainMenuItems: [],
        footerData: {}
      }
    };
  }
};

export default LatitudeBuildPage;
