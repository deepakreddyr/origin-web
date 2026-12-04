import React from 'react';
import { GetServerSideProps } from 'next';
import { MotionConfig } from 'framer-motion';
import Layout from '@/components/Layout';
import CustomHead from '@/components/shared/CustomHead';
import { FooterDataType, MainMenuType } from '@/utilities/types';
import CreatorsHero from '@/components/creators/CreatorsHero';
import CreatorMarquee from '@/components/creators/CreatorMarquee';
import CreatorIntro from '@/components/creators/CreatorIntro';
import CreatorTiers from '@/components/creators/CreatorTiers';
import CreatorBenefits from '@/components/creators/CreatorBenefits';
import CreatorHowItWorks from '@/components/creators/CreatorHowItWorks';
import CreatorInspiration from '@/components/creators/CreatorInspiration';
import CreatorCommunity from '@/components/creators/CreatorCommunity';
import CreatorApplyForm from '@/components/creators/CreatorApplyForm';
import CreatorFaq from '@/components/creators/CreatorFaq';
import CreatorFinalCta from '@/components/creators/CreatorFinalCta';

interface CreatorsPageProps {
  mainMenuItems: MainMenuType[];
  footerData: FooterDataType;
}

const CreatorsPage = ({ mainMenuItems, footerData }: CreatorsPageProps) => (
  <Layout isHeaderSticky={true} hideOnScroll mainMenuItems={mainMenuItems} footerData={footerData}>
    <CustomHead
      title="Origin Fresh Creator Programme | Food & Brand Collaborations"
      description="Join the Origin Fresh Creator Club. Explore food influencer collaborations, barter opportunities, affiliate marketing and exciting brand partnerships."
      keywords="Origin Fresh Creator Programme, creator programme, food influencer collaborations, content creator programme, brand collaborations, affiliate marketing programme, barter collaborations, food content creators, lifestyle creator partnerships, food brand collaborations, creator community"
    />
    <MotionConfig reducedMotion="user">
      <main className="bg-[#FAF7F0] min-h-screen pt-[128px] md:pt-[100px]">
        <CreatorsHero />
        <CreatorMarquee />
        <CreatorIntro />
        <CreatorTiers />
        <CreatorBenefits />
        <CreatorHowItWorks />
        <CreatorInspiration />
        <CreatorCommunity />
        <CreatorApplyForm />
        <CreatorFaq />
        <CreatorFinalCta />
      </main>
    </MotionConfig>
  </Layout>
);

export const getServerSideProps: GetServerSideProps = async () => {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/originApi`);
    const { mainMenuItems, footerData } = await response.json();
    return { props: { mainMenuItems: mainMenuItems || [], footerData: footerData || {} } };
  } catch (error) {
    console.error('Error fetching layout data for creators page:', error);
    return { props: { mainMenuItems: [], footerData: {} } };
  }
};

export default CreatorsPage;
