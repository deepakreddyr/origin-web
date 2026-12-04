import React, { useEffect, useState } from 'react';
import { CreatorEarning, getCreatorEarnings } from '@/features/Creators/services/creatorApi';
import { formatRupees, Pill } from '../ui';

const statusText = (earning: CreatorEarning) => {
  if (earning.status === 'reversed') return earning.order_status === 'cancelled' ? 'Cancelled' : 'Reversed';
  if (earning.status === 'paid') return 'Paid';
  if (earning.status === 'approved') return 'Approved';
  return earning.order_status === 'delivered' ? 'Awaiting approval' : 'Pending';
};

/**
 * The orders that came through one link, shown when the creator opens "Orders" on it.
 */
const LinkOrders = ({ linkId }: { linkId: number }) => {
  const [orders, setOrders] = useState<CreatorEarning[] | null>(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  useEffect(() => {
    getCreatorEarnings(page, linkId)
      .then((response) => {
        setOrders((previous) => (page === 1 ? response.data : [...(previous || []), ...response.data]));
        setLastPage(response.meta.last_page);
      })
      .catch(() => setOrders((previous) => previous || []));
  }, [page, linkId]);

  if (orders === null) return <div className="h-10 rounded-[10px] bg-[#231f20]/5 animate-pulse" />;

  if (orders.length === 0) {
    return <p className="text-[13px] text-[#231f20]/50">No orders through this link yet.</p>;
  }

  return (
    <div>
      <ul className="divide-y divide-[#231f20]/10">
        {orders.map((order) => (
          <li key={order.id} className="py-2 flex items-center justify-between gap-4 text-[13px]">
            <span className="text-[#231f20]/60">
              {new Date(order.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · order of{' '}
              {formatRupees(order.order_value)}
            </span>
            <span className="flex items-center gap-2 shrink-0">
              <span className={`tabular-nums ${order.status === 'reversed' ? 'text-[#231f20]/40 line-through' : ''}`}>
                {formatRupees(order.status === 'reversed' ? 0 : order.amount)}
              </span>
              <Pill status={order.status}>{statusText(order)}</Pill>
            </span>
          </li>
        ))}
      </ul>
      {page < lastPage && (
        <button
          type="button"
          onClick={() => setPage((current) => current + 1)}
          className="mt-2 text-[13px] text-[#231f20]/60 hover:text-[#231f20]"
        >
          Show more
        </button>
      )}
    </div>
  );
};

export default LinkOrders;
