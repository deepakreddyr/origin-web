import React, { useEffect } from 'react';
import { isBasketUom, toBasketPayload } from '@/utilities/basket';
import { useGetDataFromApi } from '@/utilities/hooks/useGetDataFromApi';
import { protectedUrl } from '@/url';
import { getAddressAndStoreId } from '@/utilities/utils';
import percentageIcon from '/public/assets/icons/percentageIcon.png';
import gotoIcon from '/public/assets/icons/gotoIcon.png';
import Image from 'next/image';
import { useDispatch, useSelector } from 'react-redux';
import { TabTypeConstant } from '@/components/Login/constants/tabTypeContent';
import { setRouteSourceToLs } from '@/utilities/utils';
import { setTabType } from '@/store/slice/loginSlice';
import { setCouponDetails, setDiscountAmount } from '@/store/slice/CartSlice';
import { setMangoCouponDetails, setMangoDiscountAmount } from '@/store/slice/MangoCartSlice';
import { couponDetailsInitialState } from '@/constants';
import { useAtom } from 'jotai';
import { couponList } from '@/features/CouponPage/context/atoms';
import { calculateCouponDiscount } from '@/utilities/utils';
import { validateCoupon } from '@/features/CouponPage/services/validateCoupon';
import { isCouponApplied } from '@/features/CouponPage/context/atoms';
import { cartItems } from '@/features/CartPage/context/atoms';
import { useCartStore } from '@/hooks/useCartStore';
import { getCreatorCoupon, shouldAutoApplyCreatorCoupon } from '@/features/Creators/utils/creatorCoupon';

const CouponSection = (props: any) => {
  const { setShowCouponList } = props;
  const { cart, actions } = useCartStore();
  const { couponDetails } = cart;
  const dispatch = useDispatch();
  const loginDetails = useSelector((state: any) => state.loginDetails);
  const getDataFromApi = useGetDataFromApi();
  const [couponsState, setCouponsState] = useAtom(couponList);
  const [, setAppliedCoupon] = useAtom(isCouponApplied);
  const [cartItemsList] = useAtom(cartItems);
  const { setCartTabType, setCouponDetails, setDiscountAmount } = actions;

  // Fetch coupons if not already loaded and user is logged in
  useEffect(() => {
    if (loginDetails.isLogin) {
      const apiUrl =
        process.env.NEXT_PUBLIC_BACKEND_API_URL + protectedUrl['getCoupons'] + `?sub_total=${cart.totalPrice || 0}`;
      const addressFromLs = getAddressAndStoreId();
      const additionalHeaders = addressFromLs ? { 'store-id': addressFromLs.store_id } : {};

      const successHandler = (data: any) => {
        const coupons = data?.data || (Array.isArray(data) ? data : []);
        setCouponsState((prev) => ({ ...prev, coupons, success: true, loading: false }));
      };

      const failureHandler = () => {
        setCouponsState((prev) => ({ ...prev, coupons: [], error: true, loading: false }));
      };

      if (!couponsState.coupons || couponsState.coupons.length === 0) {
        setCouponsState((prev) => ({ ...prev, loading: true }));
      }
      getDataFromApi(apiUrl, successHandler, failureHandler, additionalHeaders);
    }
  }, [loginDetails.isLogin, cart.totalPrice, cart.couponDetails?.code]);

  // Calculate the live discount amount based on current cart total
  const liveDiscount = React.useMemo(() => {
    if (couponDetails && couponDetails.code) {
      return calculateCouponDiscount(cart.totalPrice, couponDetails) || 0;
    }
    return 0;
  }, [cart.totalPrice, couponDetails]);

  const handleAddCoupon = () => {
    const hasFreeItem = cart.items.some((item: any) => item.isFreeItem);
    if (hasFreeItem) {
      props.onShowToast?.('Please remove free items to apply coupon');
      return;
    }

    if (loginDetails.user) {
      setShowCouponList(true);
      dispatch(setCartTabType(TabTypeConstant.COUPON_CODE_LIST));
    } else {
      setRouteSourceToLs(TabTypeConstant.CART);
      dispatch(setTabType(TabTypeConstant.ENTER_MOBILE_NUMBER));
      dispatch(setCartTabType(TabTypeConstant.CART_MAIN));
    }
  };

  const resetCouponHandler = () => {
    // Sync both Normal and Mango carts
    dispatch(setCouponDetails({ ...couponDetailsInitialState }));
    dispatch(setDiscountAmount(0));
    dispatch(setMangoCouponDetails({ ...couponDetailsInitialState }));
    dispatch(setMangoDiscountAmount(0));

    setAppliedCoupon((prev: any) => ({ ...prev, isApplied: false, coupon: null }));
  };

  const bestCoupon = React.useMemo(() => {
    if (!couponsState.coupons || couponsState.coupons.length === 0) return null;

    // 1. First, try to find the best VALID coupon
    const validCoupons = couponsState.coupons.filter(
      (c: any) => c.isValid === 1 || cart.totalPrice >= (c.min_cart_value || 0)
    );

    if (validCoupons.length > 0) {
      // Show the first coupon that is unlocked, as requested
      return validCoupons[0];
    }

    // 2. If no valid coupons, find the one with the smallest gap to unlock
    const invalidCoupons = couponsState.coupons.filter((c: any) => (c.min_cart_value || 0) > cart.totalPrice);

    if (invalidCoupons.length > 0) {
      return invalidCoupons.reduce((closest: any, current: any) => {
        const currentGap = (current.min_cart_value || 0) - cart.totalPrice;
        const closestGap = (closest.min_cart_value || 0) - cart.totalPrice;
        return currentGap < closestGap ? current : closest;
      }, invalidCoupons[0]);
    }

    return null;
  }, [couponsState.coupons, cart.totalPrice]);

  // a coupon that came with a creator link is offered ahead of the best available coupon
  const [creatorCoupon, setCreatorCoupon] = React.useState<any>(null);
  React.useEffect(() => setCreatorCoupon(getCreatorCoupon()), []);
  const suggestedCoupon = creatorCoupon || bestCoupon;

  const { gap, isUnlocked } = React.useMemo(() => {
    if (!suggestedCoupon) return { gap: 0, isUnlocked: false };
    const g = (suggestedCoupon.min_cart_value || 0) - (cart.totalPrice || 0);
    return {
      gap: g,
      isUnlocked: g <= 0 || bestCoupon.isValid === 1
    };
  }, [suggestedCoupon, cart.totalPrice]);

  const handleApplyBestCoupon = async (coupon: any) => {
    const hasFreeItem = cart.items.some((item: any) => item.isFreeItem);
    if (hasFreeItem) {
      props.onShowToast?.('Please remove free items to apply coupon');
      return;
    }

    const payload = {
      code: coupon.code,
      items: cart.items
        .map((item: any) => ({
          item_code: item.item_code,
          uom: item.multiple_uoms
            .filter((uom: any) => !uom.is_not_discounted)
            .map((uom: any) => ({
              variant_id: uom.variant_id,
              qty: uom.cart_quantity,
              ...(isBasketUom(uom) && { basket_items: toBasketPayload(uom.basket.basket_items) })
            }))
        }))
        .filter((item: any) => item.uom.length > 0)
    };

    const success = await validateCoupon(payload, setAppliedCoupon);
    if (success) {
      // Sync both Normal and Mango carts
      dispatch(setCouponDetails({ ...coupon }));
      dispatch(setMangoCouponDetails({ ...coupon }));

      // Each slice will recalculate its own discountAmount via updateCartTotals when setCouponDetails is called
      // but we explicitly set it here for immediate UI update consistency if needed
      const discount = Math.round(calculateCouponDiscount(cart.totalPrice, coupon) || 0);
      dispatch(setDiscountAmount(discount));
      dispatch(setMangoDiscountAmount(discount));
    }
  };

  // apply the creator's coupon once per session for a logged-in customer; the backend still validates it
  React.useEffect(() => {
    if (!creatorCoupon || !loginDetails.user || couponDetails.code || cart.items.length === 0) return;
    if (cart.totalPrice < (creatorCoupon.min_cart_value || 0)) return;
    if (!shouldAutoApplyCreatorCoupon(creatorCoupon.code)) return;

    handleApplyBestCoupon(creatorCoupon);
  }, [creatorCoupon, loginDetails.user, couponDetails.code, cart.items.length, cart.totalPrice]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className=" bg-[#F2EEE44D]  flex flex-col border border-[#F2EEE4] p-[1.1vw] mob:p-[4vw] mob:rounded-[4.1vw] rounded-[1.1vw]">
      <h3 className="font-[SofiaPro] text-[1.1vw] mob:text-[4.1vw] mob:pb-[2vw] pb-[.6vw] font-bold text-black">
        Save with coupons
      </h3>

      {couponDetails.name === '' || !couponDetails.name ? (
        suggestedCoupon ? (
          <div className="flex flex-col gap-[1vw] mob:gap-[1vw] border border-[#F2EEE4] rounded-[1.1vw] mob:rounded-[3.6vw]">
            <div className="flex items-center justify-between p-[1vw] rounded-[1.2vw] mob:p-[4vw] mob:rounded-[4vw]">
              <div className="flex gap-[.798vw] mob:gap-[3vw] items-center">
                <div className="relative w-[2.5vw] h-[2.5vw] mob:w-[10vw] mob:h-[10vw] flex-shrink-0">
                  <Image src={percentageIcon} alt="percentage icon" fill />
                </div>
                <div className="flex flex-col">
                  <p className="font-[SofiaPro] text-[1vw] mob:text-[3.5vw] font-semibold text-black">
                    Coupon '{suggestedCoupon.code}'
                  </p>
                  {suggestedCoupon === creatorCoupon && (
                    <p className="font-[SofiaPro] text-[.75vw] mob:text-[2.8vw] text-secondary">
                      From your creator link
                    </p>
                  )}
                  <p className="font-[SofiaPro] text-[.8vw] mob:text-[3vw] font-medium text-black">
                    {!isUnlocked ? (
                      <>Add ₹{Math.ceil(gap)} more to unlock this coupon</>
                    ) : suggestedCoupon.discount_type === 'percentage' ? (
                      `Avail ${suggestedCoupon.discount}% off up to ₹${suggestedCoupon.max_cart_value || 0}`
                    ) : (
                      `Apply to save ₹${Math.round(calculateCouponDiscount(cart.totalPrice, suggestedCoupon) || 0)} on this order`
                    )}
                  </p>
                </div>
              </div>
              <button
                disabled={!isUnlocked}
                onClick={() => handleApplyBestCoupon(suggestedCoupon)}
                className={`${isUnlocked ? 'bg-secondary' : 'bg-[#25874D4D] cursor-not-allowed'} rounded-full text-white py-[.5vw] mob:py-[1.4vw] mob:px-[4vw] px-[1vw] font-[SofiaPro] font-bold mob:text-[3vw] text-[.83vw]`}
              >
                APPLY
              </button>
            </div>
            <div className="border-t border-[#F2EEE4] mx-[1vw] mob:mx-[4vw]" />
            <button
              onClick={() => handleAddCoupon()}
              className="flex items-center justify-center gap-2 pb-[0.8vw] mob:py-[2vw]"
            >
              <p className="font-[SofiaPro] text-[.9vw] mob:text-[3.5vw] font-semibold text-black">View all coupons</p>
              {/* <div className="relative w-[1vw] h-[1vw] mob:w-[4vw] mob:h-[4vw]">
                  <Image src={gotoIcon} alt="go to" fill className="opacity-60" />
                </div> */}
            </button>
          </div>
        ) : (
          <button
            onClick={() => handleAddCoupon()}
            className="flex text-start items-center border border-[#F2EEE4] bg-[#F2EEE4] justify-between p-[.83vw] rounded-[.83vw] mob:p-[3vw] mob:rounded-[3vw]  "
          >
            <div className="flex gap-[.798vw] mob:gap-[3vw] items-center">
              <div className="relative w-[2.5vw] h-[2.5vw] mob:w-[10vw] mob:h-[10vw]  ">
                <Image src={percentageIcon} alt="percentage icon" fill />{' '}
              </div>
              <div className="">
                <p className="font-[SofiaPro] text-[.97vw] mob:text-[3.6vw] font-semibold  ">View coupons & Offers</p>
              </div>
            </div>
            <div className="relative w-[1.25vw] h-[1.25vw] mob:w-[5vw] mob:h-[5vw]   ">
              <Image src={gotoIcon} alt="percentage icon" fill />{' '}
            </div>
          </button>
        )
      ) : (
        <div className="flex  items-center justify-between border border-secondary bg-[#25874D1A] p-[.83vw] mob:p-[3vw] rounded-[1.1vw] mob:rounded-[3.6vw] ">
          <div className="flex gap-[.798vw] mob:gap-[3vw] items-center">
            <div className="relative w-[2.5vw] h-[2.5vw] mob:w-[10vw] mob:h-[10vw]  ">
              <Image src={percentageIcon} alt="percentage icon" fill />{' '}
            </div>
            <div className="">
              <p className="font-[SofiaPro] text-[.97vw] mob:text-[3.6vw] font-semibold  ">
                Applied Coupon '{couponDetails.name}'
              </p>
              <p className="font-[SofiaPro] text-[.78vw] mob:text-[3vw] font-regular ">
                You Saved ₹{Math.round(liveDiscount)} on this order
              </p>
            </div>
          </div>
          <button
            onClick={resetCouponHandler}
            className="font-[SofiaPro] font-bold text-[.83vw] mob:text-[3vw] text-white bg-[#D0583F] rounded-full px-[.83vw] py-[.6vw] mob:px-[3vw] mob:py-[2vw]"
          >
            REMOVE
          </button>
        </div>
      )}
    </div>
  );
};

export default CouponSection;
