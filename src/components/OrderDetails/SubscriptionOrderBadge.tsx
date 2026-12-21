import React from 'react';
import { SubscriptionListSummary, formatSunday } from './subscriptionTypes';

// Orders list: marks a subscription box order and shows its delivery progress.
// Lives under src/components so Tailwind generates its classes (features/AccountPage isn't scanned).
const SubscriptionOrderBadge = ({ summary }: { summary: SubscriptionListSummary }) => (
  <div className="flex items-center flex-wrap gap-x-[.6vw] mob:gap-x-[2vw] gap-y-[.3vw] mob:gap-y-[1vw] mb-[.5vw] mob:mb-[2vw] font-[SofiaPro]">
    <span className="px-[.6vw] mob:px-[2vw] py-[.1vw] mob:py-[.4vw] rounded-[.4vw] mob:rounded-[1.4vw] bg-[#231F20] text-[#F8D34F] text-[.75vw] mob:text-[2.7vw] font-semibold uppercase">
      Subscription box
    </span>
    <span className="text-[.83vw] mob:text-[3vw] text-gray-700 font-medium">
      {summary.delivered_count}/{summary.total_deliveries} delivered
      {summary.next_delivery_date &&
        summary.delivered_count < summary.total_deliveries &&
        ` · Next ${formatSunday(summary.next_delivery_date)}`}
    </span>
  </div>
);

export default SubscriptionOrderBadge;
