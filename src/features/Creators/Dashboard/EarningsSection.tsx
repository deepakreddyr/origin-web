import React, { useEffect, useState } from 'react';
import { body } from '@/components/creators/constants';
import { CreatorEarning, CreatorEarningsPage, getCreatorEarnings } from '@/features/Creators/services/creatorApi';
import { Card, formatRupees, Pill } from './ui';

const statusLabel = (earning: CreatorEarning) => {
  if (earning.status === 'reversed') return earning.order_status === 'cancelled' ? 'Cancelled' : 'Reversed';
  if (earning.status === 'paid') return 'Paid';
  if (earning.status === 'approved') return 'Approved';
  return earning.order_status === 'delivered' ? 'Awaiting approval' : 'Pending';
};

// the first page comes with the dashboard; "Show more" fetches the next ones
const EarningsSection = ({ initial }: { initial: CreatorEarningsPage }) => {
  const [earnings, setEarnings] = useState<CreatorEarning[]>(initial.data);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(initial.meta.last_page);

  useEffect(() => {
    if (page === 1) return;

    getCreatorEarnings(page)
      .then((response) => {
        setEarnings((previous) => [...previous, ...response.data]);
        setLastPage(response.meta.last_page);
      })
      .catch(() => setLastPage(page - 1));
  }, [page]);

  return (
    <Card title="Earnings">
      {earnings.length === 0 ? (
        <p className="text-[14px] text-[#231f20]/50" style={body}>
          Orders placed through your links will show up here.
        </p>
      ) : (
        <>
          <ul className="list-none pl-0 m-0 divide-y divide-[#231f20]/10" style={body}>
            {earnings.map((earning) => (
              <li key={earning.id} className="py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[14px] text-[#231f20] truncate">
                    {earning.link || (earning.source === 'coupon' ? 'Your coupon code' : 'Your link')}
                  </p>
                  <p className="text-[12px] text-[#231f20]/40">
                    {new Date(earning.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
                {/* amount and its status side by side */}
                <div className="flex items-center gap-3 shrink-0">
                  <p
                    className={`text-[15px] tabular-nums ${earning.status === 'reversed' ? 'text-[#231f20]/40 line-through' : 'text-[#231f20]'}`}
                  >
                    {formatRupees(earning.amount)}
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
              className="mt-4 text-[13px] text-[#231f20]/50 hover:text-[#231f20]"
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
