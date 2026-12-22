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
import SubscriptionDeliveries from './SubscriptionDeliveries';
import { SubscriptionInfo } from './subscriptionTypes';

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

  // subscription box: the parent order, or one of its Sunday sub-orders (pre-paid, own tracking)
  const subscription: SubscriptionInfo | null = orderAndRefundDetails.orderDetailsData.subscription ?? null;
  const isSubscriptionDelivery = subscription?.role === 'delivery';
  const typeQuery = query.type ? `?type=${query.type}` : '';
  const showRetryOrPay =
    !isSubscriptionDelivery &&
    orderAndRefundDetails.orderDetailsData.status?.toLowerCase() !== 'cancelled by user' &&
    !(
      orderAndRefundDetails.orderDetailsData.status?.toLowerCase() === 'rejected by admin' &&
      (orderAndRefundDetails.orderDetailsData.payment_method === 'COD' ||
        orderAndRefundDetails.orderDetailsData.payment_method === 'Cash')
    );

  return (
    <div
      className={`pb-[6vw] mob:pb-[15vw] p-[10vw] mob:p-0 ${query.type !== 'app' ? 'mob:pt-[28vw]' : ''}  relative `}
    >
      <DetailsHeader orderDetailsData={orderAndRefundDetails.orderDetailsData} />
      {isSubscriptionDelivery && subscription && (
        <div className="mb-[1.1vw] mob:mb-[4.1vw] mob:mx-[4.1vw] flex items-center justify-between gap-[1vw] mob:gap-[3vw] rounded-[1.1vw] mob:rounded-[4.1vw] bg-[#231F20F0] px-[1.1vw] mob:px-[4.1vw] py-[.8vw] mob:py-[3vw]">
          <p className="font-[SofiaPro] text-[.97vw] mob:text-[3.4vw] text-white">
            <span className="text-[#F8D34F] font-semibold">
              Delivery {subscription.current_delivery_no} of {subscription.total_deliveries}
            </span>{' '}
            · Subscription box
          </p>
          <button
            type="button"
            onClick={() => router.push(`/orders/${subscription.parent_order_id}${typeQuery}`)}
            className="shrink-0 font-[SofiaPro] font-semibold text-[.9vw] mob:text-[3.2vw] text-[#F8D34F] underline cursor-pointer"
          >
            View all deliveries
          </button>
        </div>
      )}
      <div className="flex gap-[1.67vw] mob:gap-[4.1vw] mob:flex-col  ">
        <div className="w-full md:w-[45%] flex flex-col gap-[1.1vw] mob:gap-0 ">
          <OrderStatusIllustration
            orderDetailsData={orderAndRefundDetails.orderDetailsData}
            fetchOrderdetails={fetchOrderdetails}
          />
          {subscription && (
            <div className="mob:px-[4.1vw] mob:mt-[4.1vw]">
              <SubscriptionDeliveries
                subscription={subscription}
                currentOrderId={orderAndRefundDetails.orderDetailsData.id}
              />
            </div>
          )}
          {/* Mobile-only: Retry + Refund + ItemsList */}
          <div className="w-full mob:block hidden mob:px-[4.1vw] mob:flex mob:flex-col mob:gap-[4.1vw] mob:mt-[4.1vw]">
            {showRetryOrPay && <RetryOrPayonlineWrapper fetchOrderdetails={fetchOrderdetails} />}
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
            {isSubscriptionDelivery && subscription ? (
              // a Sunday of a subscription is paid on the subscription order: no bill of its own
              <div className="bg-[#F2EEE44D] border border-[#F2EEE4] rounded-[1.1vw] mob:rounded-[4.1vw] p-[1.1vw] mob:p-[4.1vw] flex items-center justify-between gap-[1vw]">
                <p className="font-[SofiaPro] text-[.97vw] mob:text-[3.4vw] text-[#231F20]">
                  Paid with your subscription <span className="font-semibold">#{subscription.parent_order_code}</span>
                </p>
                <button
                  type="button"
                  onClick={() => router.push(`/orders/${subscription.parent_order_id}${typeQuery}`)}
                  className="shrink-0 font-[SofiaPro] font-semibold text-[.9vw] mob:text-[3.2vw] underline cursor-pointer"
                >
                  View bill
                </button>
              </div>
            ) : (
              <BillDetails orderDetails={orderAndRefundDetails.orderDetailsData} />
            )}
            <DeliveryAddress orderDetailsData={orderAndRefundDetails.orderDetailsData} />
          </div>
        </div>
        {/* Desktop right column: RetryOrPayonline + ItemsList only */}
        <div className="w-full flex flex-col mob:hidden gap-[1.67vw]">
          {showRetryOrPay && <RetryOrPayonlineWrapper fetchOrderdetails={fetchOrderdetails} />}
          <ItemsList orderDetailsData={orderAndRefundDetails.orderDetailsData} />
          {survey && <ReviewPromptCard onOpen={openPopup} />}
        </div>
      </div>
      <SurveyPopup survey={survey} open={open} onClose={closePopup} onSubmitted={markSubmitted} />
    </div>
  );
};

export default OrderDetailsWrapper;
