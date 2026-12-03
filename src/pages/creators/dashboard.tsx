import React from 'react';
import { GetServerSideProps } from 'next';
import Layout from '@/components/Layout';
import CustomHead from '@/components/shared/CustomHead';
import CreatorDashboard from '@/features/Creators/Dashboard';
import { FooterDataType, MainMenuType } from '@/utilities/types';

interface CreatorDashboardPageProps {
  mainMenuItems: MainMenuType[];
  footerData: FooterDataType;
}

const CreatorDashboardPage = ({ mainMenuItems, footerData }: CreatorDashboardPageProps) => (
  <Layout isHeaderSticky={true} hideOnScroll mainMenuItems={mainMenuItems} footerData={footerData}>
    <CustomHead title="Creator dashboard | Origin Fresh" description="Your Origin creator links and earnings." />
    <main className="bg-[#FAF7F0] min-h-screen pt-[128px] md:pt-[120px] pb-16 px-4 md:px-6">
      <div className="max-w-[960px] mx-auto">
        <CreatorDashboard />
      </div>
    </main>
  </Layout>
);

export const getServerSideProps: GetServerSideProps = async () => {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/originApi`);
    const { mainMenuItems, footerData } = await response.json();
    return { props: { mainMenuItems: mainMenuItems || [], footerData: footerData || {} } };
  } catch (error) {
    console.error('Error fetching layout data for creator dashboard:', error);
    return { props: { mainMenuItems: [], footerData: {} } };
  }
};

export default CreatorDashboardPage;
