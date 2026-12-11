import Commitment from '@/components/about/Commitment';
import FarmDetails from '@/components/about/FarmDetails';
import Handpicked from '@/components/about/Handpicked';
import OriginOfFresh from '@/components/about/OriginOfFresh';
import Hero from '@/components/about/Hero';
import ScrollReveal from '@/components/shared/ScrollReveal';
import Layout from '@/components/Layout';
import { GetServerSideProps } from 'next';
import React, { useEffect, useState } from 'react';
import CategorySection from '@/components/ShopV2/CategorySection';
import { getAddressAndStoreId } from '@/utilities/utils';
import { protectedUrl, unprotectedUrl } from '@/url';
import { setIsShopCategoriesFetched, setShopCategories } from '@/store/slice/shopCategoriesSlice';
import { useDispatch } from 'react-redux';
import { useGetDataFromApi } from '@/utilities/hooks/useGetDataFromApi';
import CustomHead from '@/components/shared/CustomHead';

const AboutUsPage = (props: any) => {
  const { mainMenuItems, footerData } = props;
  const [loading, setLoading] = useState(true);

  const dispatch = useDispatch();
  const getDataFromApi = useGetDataFromApi();

  useEffect(() => {
    const token = localStorage.getItem('user_token');
    const addressFromLs = getAddressAndStoreId();
    let apiUrl;
    let additionalHeaders = {};
    if (token) {
      apiUrl = process.env.NEXT_PUBLIC_BACKEND_API_URL + protectedUrl['getShopDetails'];
      if (addressFromLs)
        additionalHeaders = {
          'store-id': addressFromLs.store_id
        };
    } else {
      apiUrl = process.env.NEXT_PUBLIC_BACKEND_API_URL + unprotectedUrl['getShopDetails'];
    }
    const successHandler = (data: any) => {
      dispatch(setShopCategories(data?.data));
      dispatch(setIsShopCategoriesFetched(true));
      setLoading(false);
    };
    const failureHandler = (data: any) => {
      dispatch(setShopCategories([]));
      dispatch(setIsShopCategoriesFetched(true));
      setLoading(false);
    };

    getDataFromApi(apiUrl, successHandler, failureHandler, additionalHeaders);
  }, []);

  return (
    <Layout isHeaderSticky={true} mainMenuItems={mainMenuItems} footerData={footerData}>
      <CustomHead
        title="About Us | Origin Fresh"
        description="Origin Fresh partners directly with farms across India and the world to deliver fresh, high-quality, sustainably grown produce to your table. Meet the team and the story behind Origin Fresh."
      />
      <div className="">
        <Hero />
        <ScrollReveal direction="up" delay={0}>
          <Commitment />
        </ScrollReveal>
        <ScrollReveal direction="up" delay={0}>
          <Handpicked />
        </ScrollReveal>
        <ScrollReveal direction="up" delay={0}>
          <OriginOfFresh />
        </ScrollReveal>
        {/* <FarmDetails /> */}
        {/* <div className="px-[10vw] pb-[10vw] mob:px-[4vw] mob:pt-[8vw] ">{!loading && <CategorySection />}</div> */}
      </div>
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
        mainMenuItems,
        footerData
      }
    };
  } catch (error) {
    console.error('Error fetching USP card data:', error);
    return {
      props: {
        mainMenuItems: [],
        footerData: {}
      }
    };
  }
};
export default AboutUsPage;
