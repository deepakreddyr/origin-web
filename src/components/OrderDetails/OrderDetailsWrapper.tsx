import { mainApiUrl } from '@/url';
import { useGetDataFromApi } from '@/utilities/hooks/useGetDataFromApi';
import { getAddressAndStoreId } from '@/utilities/utils';
import { useRouter } from 'next/router';
import React, { useEffect, useRef, useState } from 'react';
import DetailsHeader from './DetailsHeader';
import OrderStatusIllustration from './OrderStatusIllustration';
import BillDetails from './BillDetails';
import DeliveryAddress from './DeliveryAddress';
import ItemsList from './ItemsList';
import OrderDetailsSkeleton from '../skeletonLoaders/orders/OrderDetailsSkeleton';
import RefundWrapper from '../orderRefund/RefundWrapper';
import { useDispatch, useSelector } from 'react-redux';
import { setIsOrderDetailsLoading, setOrderDetailsData, setRefundList } from '@/store/slice/OrderAndRefundDetails';
import RetryOrPayonlineWrapper from './RetryOrPayonlineWrapper';
import SurveyPopup from '@/features/OrderSurvey/SurveyPopup';
import ReviewPromptCard from '@/features/OrderSurvey/ReviewPromptCard';
import { useOrderSurvey } from '@/features/OrderSurvey/useOrderSurvey';

const OrderDetailsWrapper = () => {
  const getDataFromApi = useGetDataFromApi();
  const orderAndRefundDetails = useSelector((state: any) => state.orderAndRefundDetails);
  // console.log(orderAndRefundDetails,"orderAndRefundDetails");
  const router = useRouter();
  const { isReady, query } = router;
  const dispatch = useDispatch();

  const fetchOrderdetails = React.useCallback(() => {
    const apiUrl =
      process.env.NEXT_PUBLIC_BACKEND_API_URL + mainApiUrl.ordersActions + `/${query.id}?showAllBills=true`;

    const addressFromLs = getAddressAndStoreId();
    let additionalHeaders = {};

    if (addressFromLs) {
      additionalHeaders = {
        'store-id': addressFromLs.store_id
      };
    }
    const successHandler = (response: any) => {
      dispatch(setOrderDetailsData(response?.data));
      dispatch(setIsOrderDetailsLoading(false));
      dispatch(setRefundList(response?.data?.multiple_refunds));
    };
    const failureHandler = (response: any) => {
      dispatch(setOrderDetailsData(null));
      dispatch(setIsOrderDetailsLoading(false));
    };
    getDataFromApi(apiUrl, successHandler, failureHandler, additionalHeaders);
  }, [dispatch, getDataFromApi, query.id]);

  const { survey, open, openPopup, closePopup, markSubmitted } = useOrderSurvey(
    orderAndRefundDetails.orderDetailsData?.id ?? (isReady ? (query.id as string) : undefined),
    orderAndRefundDetails.orderDetailsData?.status
  );

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isReady && query.id) {
      fetchOrderdetails();
      interval = setInterval(() => {
        fetchOrderdetails();
      }, 40000);
    }
    return () => clearInterval(interval);
  }, [isReady, query.id, fetchOrderdetails]);

  if (!orderAndRefundDetails.orderDetailsData)
    return <div className="pb-[6vw]  pt-[12vw] p-[10vw]">No Order found for this order</div>;

  if (orderAndRefundDetails.isOrderDetailsLoading)
    return (
      <div
        className={`pb-[6vw] mob:pb-[15vw] p-[10vw] mob:p-0 ${query.type !== 'app' ? 'mob:pt-[28vw]' : ''}  relative `}
      >
        <OrderDetailsSkeleton />
      </div>
    );

  return (
    <div
      className={`pb-[6vw] mob:pb-[15vw] p-[10vw] mob:p-0 ${query.type !== 'app' ? 'mob:pt-[28vw]' : ''}  relative `}
    >
      <DetailsHeader orderDetailsData={orderAndRefundDetails.orderDetailsData} />
      <div className="flex gap-[1.67vw] mob:gap-[4.1vw] mob:flex-col  ">
        <div className="w-full md:w-[45%] flex flex-col gap-[1.1vw] mob:gap-0 ">
          <OrderStatusIllustration
            orderDetailsData={orderAndRefundDetails.orderDetailsData}
            fetchOrderdetails={fetchOrderdetails}
          />
          {/* Mobile-only: Retry + Refund + ItemsList */}
          <div className="w-full mob:block hidden mob:px-[4.1vw] mob:flex mob:flex-col mob:gap-[4.1vw] mob:mt-[4.1vw]">
            {orderAndRefundDetails.orderDetailsData.status?.toLowerCase() !== 'cancelled by user' &&
              !(
                orderAndRefundDetails.orderDetailsData.status?.toLowerCase() === 'rejected by admin' &&
                (orderAndRefundDetails.orderDetailsData.payment_method === 'COD' ||
                  orderAndRefundDetails.orderDetailsData.payment_method === 'Cash')
              ) && <RetryOrPayonlineWrapper fetchOrderdetails={fetchOrderdetails} />}
            {orderAndRefundDetails.refundList.length > 0 && (
              <RefundWrapper
                orderDetailsData={orderAndRefundDetails.orderDetailsData}
                refundList={orderAndRefundDetails.refundList}
              />
            )}
            <ItemsList orderDetailsData={orderAndRefundDetails.orderDetailsData} />
            {survey && <ReviewPromptCard onOpen={openPopup} />}
          </div>
          {/* Desktop-only: Refund below illustration, before Bill Details */}
          {orderAndRefundDetails.refundList.length > 0 && (
            <div className="mob:hidden">
              <RefundWrapper
                orderDetailsData={orderAndRefundDetails.orderDetailsData}
                refundList={orderAndRefundDetails.refundList}
              />
            </div>
          )}
          <div className="mob:px-[4.1vw] flex flex-col gap-[1.671vw] mob:mt-[4.1vw] mob:gap-[4.1vw] ">
            <BillDetails orderDetails={orderAndRefundDetails.orderDetailsData} />
            <DeliveryAddress orderDetailsData={orderAndRefundDetails.orderDetailsData} />
          </div>
        </div>
        {/* Desktop right column: RetryOrPayonline + ItemsList only */}
        <div className="w-full flex flex-col mob:hidden gap-[1.67vw]">
          {orderAndRefundDetails.orderDetailsData.status?.toLowerCase() !== 'cancelled by user' &&
            !(
              orderAndRefundDetails.orderDetailsData.status?.toLowerCase() === 'rejected by admin' &&
              (orderAndRefundDetails.orderDetailsData.payment_method === 'COD' ||
                orderAndRefundDetails.orderDetailsData.payment_method === 'Cash')
            ) && <RetryOrPayonlineWrapper fetchOrderdetails={fetchOrderdetails} />}
          <ItemsList orderDetailsData={orderAndRefundDetails.orderDetailsData} />
          {survey && <ReviewPromptCard onOpen={openPopup} />}
        </div>
      </div>
      <SurveyPopup survey={survey} open={open} onClose={closePopup} onSubmitted={markSubmitted} />
    </div>
  );
};

export default OrderDetailsWrapper;
