import React, { useEffect, useState } from 'react';
import { body } from '@/components/creators/constants';
import { CreatorEarning, getCreatorEarnings } from '@/features/Creators/services/creatorApi';
import { Card, formatRupees, Pill } from './ui';

const statusLabel = (earning: CreatorEarning) => {
  if (earning.status === 'reversed') return earning.order_status === 'cancelled' ? 'Cancelled' : 'Reversed';
  if (earning.status === 'paid') return 'Paid';
  if (earning.status === 'approved') return 'Approved';
  return earning.order_status === 'delivered' ? 'Awaiting approval' : 'Pending';
};

const EarningsSection = () => {
  const [earnings, setEarnings] = useState<CreatorEarning[] | null>(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);

  useEffect(() => {
    getCreatorEarnings(page)
      .then((response) => {
        setEarnings((previous) => (page === 1 ? response.data : [...(previous || []), ...response.data]));
        setLastPage(response.meta.last_page);
      })
      .catch(() => setEarnings((previous) => previous || []));
  }, [page]);

  return (
    <Card title="Earnings">
      {earnings === null ? (
        <div className="h-16 rounded-[12px] bg-[#231f20]/5 animate-pulse" />
      ) : earnings.length === 0 ? (
        <p className="text-[14px] text-[#231f20]/50" style={body}>
          Orders placed through your links will show up here.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-[#231f20]/10" style={body}>
            {earnings.map((earning) => (
              <li key={earning.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[14px] text-[#231f20] truncate">
                    {earning.link || (earning.source === 'coupon' ? 'Your coupon code' : 'Your link')}
                  </p>
                  <p className="text-[12px] text-[#231f20]/50">
                    {new Date(earning.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · order of{' '}
                    {formatRupees(earning.order_value)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`text-[15px] tabular-nums ${earning.status === 'reversed' ? 'text-[#231f20]/40 line-through' : 'text-[#231f20]'}`}
                  >
                    {formatRupees(earning.status === 'reversed' ? 0 : earning.amount)}
                  </p>
                  <Pill status={earning.status}>{statusLabel(earning)}</Pill>
                </div>
              </li>
            ))}
          </ul>
          {page < lastPage && (
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              className="mt-4 text-[13px] text-[#231f20]/60 hover:text-[#231f20]"
              style={body}
            >
              Show more
            </button>
          )}
        </>
      )}
    </Card>
  );
};

export default EarningsSection;
