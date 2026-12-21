import { SubscriptionUOM } from '../pdp/mockSubscriptionData';
import { PlanType } from './types';

// Same price rules as SubscriptionBuyBox: monthly uses `price`, trial uses `single_price`
export const getPlanPricing = (uom: SubscriptionUOM | null, plan: PlanType) => {
  const isMonthly = plan === 'monthly';
  const price = isMonthly ? (uom?.price ?? 0) : (uom?.single_price ?? uom?.price ?? 0);
  const marketPrice = isMonthly && uom?.market_price && uom.market_price > price ? uom.market_price : null;
  const perDelivery = isMonthly ? (uom?.per_delivery ?? Math.round(price / 4)) : price;
  return { price, marketPrice, perDelivery };
};

export const formatRupees = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`;
