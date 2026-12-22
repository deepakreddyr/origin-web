import React from 'react';
import { useRouter } from 'next/router';
import { SubscriptionInfo, formatSunday, statusPillClass } from './subscriptionTypes';
import HiddenHarvest from './HiddenHarvest';

interface Props {
  subscription: SubscriptionInfo;
  currentOrderId: number;
}

// Subscription box: progress and one row per Sunday; each Sunday is its own order with full tracking
const SubscriptionDeliveries = ({ subscription, currentOrderId }: Props) => {
  const router = useRouter();
  const { deliveries, delivered_count: delivered, total_deliveries: total } = subscription;
  const progress = total > 0 ? Math.round((delivered / total) * 100) : 0;
  const planLabel = subscription.plan_type === 'single_trial' ? 'Single Trial' : 'Monthly Crate';

  // keep ?type=app so the native app's WebView stays in app mode
  const openOrder = (orderId: number) => {
    const type = router.query.type ? `?type=${router.query.type}` : '';
    router.push(`/orders/${orderId}${type}`);
  };

  return (
    <div className="bg-[#F2EEE44D] border border-[#F2EEE4] rounded-[1.1vw] mob:rounded-[4.1vw] p-[1.1vw] mob:p-[4.1vw]">
      {/* Header */}
      <div className="flex items-start justify-between gap-[1vw] mob:gap-[3vw]">
        <div className="min-w-0">
          <p className="font-[Recoleta] font-bold text-[1.25vw] mob:text-[4.6vw] text-[#231F20]">Subscription box</p>
          <p className="font-[SofiaPro] text-[.9vw] mob:text-[3.3vw] text-[#231F2099]">{planLabel}</p>
        </div>
        <p className="font-[SofiaPro] font-semibold text-[.97vw] mob:text-[3.5vw] text-[#231F20] whitespace-nowrap">
          {delivered} of {total} delivered
        </p>
      </div>

      {/* Progress */}
      <div
        className="mt-[.8vw] mob:mt-[3vw] h-[.35vw] mob:h-[1.4vw] rounded-full bg-[#F2EEE4] overflow-hidden"
        role="progressbar"
        aria-valuenow={delivered}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label="Deliveries completed"
      >
        <div className="h-full rounded-full bg-[#00855B] transition-all" style={{ width: `${progress}%` }} />
      </div>
      {subscription.next_delivery_date && delivered < total && (
        <p className="font-[SofiaPro] text-[.83vw] mob:text-[3vw] text-[#231F2099] mt-[.5vw] mob:mt-[2vw]">
          Next delivery {formatSunday(subscription.next_delivery_date)}, 6:30–10:30 AM
        </p>
      )}

      {subscription.continent && <HiddenHarvest continent={subscription.continent} revealed={delivered > 0} />}

      {/* Sundays */}
      <ul className="mt-[1vw] mob:mt-[3.5vw] flex flex-col">
        {deliveries.map((delivery) => {
          const isCurrent = delivery.order_id !== null && delivery.order_id === currentOrderId;
          return (
            <li
              key={delivery.delivery_no}
              className={`flex items-center justify-between gap-[.8vw] mob:gap-[2.5vw] py-[.8vw] mob:py-[3vw] border-t border-[#F2EEE4] first:border-t-0 ${
                isCurrent ? 'bg-[#FFF9E5] -mx-[1.1vw] px-[1.1vw] mob:-mx-[4.1vw] mob:px-[4.1vw]' : ''
              }`}
            >
              <div className="flex items-center gap-[.8vw] mob:gap-[2.5vw] min-w-0">
                <span className="w-[2.2vw] h-[2.2vw] mob:w-[8vw] mob:h-[8vw] shrink-0 rounded-full bg-white border border-[#F2EEE4] flex items-center justify-center font-[SofiaPro] font-semibold text-[.83vw] mob:text-[3vw] text-[#231F20]">
                  W{delivery.delivery_no}
                </span>
                <div className="min-w-0">
                  <p className="font-[SofiaPro] font-semibold text-[.97vw] mob:text-[3.5vw] text-[#231F20]">
                    {formatSunday(delivery.date)}
                    {isCurrent && <span className="font-normal text-[#231F2099]"> · this order</span>}
                  </p>
                  <div className="flex items-center flex-wrap gap-x-[.5vw] mob:gap-x-[1.5vw] mt-[.2vw] mob:mt-[.8vw]">
                    <span
                      className={`px-[.6vw] mob:px-[2vw] py-[.1vw] mob:py-[.4vw] rounded-[.4vw] mob:rounded-[1.4vw] font-[SofiaPro] font-semibold uppercase text-[.7vw] mob:text-[2.6vw] ${statusPillClass(delivery.status)}`}
                    >
                      {delivery.status}
                    </span>
                    {delivery.rider_name && (
                      <span className="font-[SofiaPro] text-[.8vw] mob:text-[2.9vw] text-[#231F2099] truncate">
                        {delivery.rider_name}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {delivery.order_id !== null && !isCurrent && (
                <button
                  type="button"
                  onClick={() => openOrder(delivery.order_id as number)}
                  className={`shrink-0 rounded-full font-[SofiaPro] font-semibold text-[.83vw] mob:text-[3vw] px-[1.1vw] mob:px-[4vw] py-[.45vw] mob:py-[1.8vw] cursor-pointer ${
                    delivery.is_live ? 'bg-[#231F20] text-[#F8D34F]' : 'bg-white text-[#231F20] border border-[#E8E2D4]'
                  }`}
                >
                  {delivery.is_live ? 'Track' : 'Details'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default SubscriptionDeliveries;
