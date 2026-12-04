import React, { useEffect, useState } from 'react';
import { body } from '@/components/creators/constants';
import {
  CreatorGoodies,
  CreatorPayout,
  CreatorUpdate,
  markCreatorUpdatesRead
} from '@/features/Creators/services/creatorApi';
import { Card, formatRupees, Pill } from './ui';

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * Unread updates from Origin (approvals, invites, dispatches, payouts). Hidden when there are none.
 */
export const UpdatesSection = ({ initial }: { initial: CreatorUpdate[] }) => {
  const [updates] = useState<CreatorUpdate[]>(() => initial.filter((item) => !item.read).slice(0, 3));

  // shown once: mark them read so they don't come back next visit
  useEffect(() => {
    if (initial.some((item) => !item.read)) markCreatorUpdatesRead().catch(() => {});
  }, [initial]);

  if (updates.length === 0) return null;

  return (
    <Card title="Updates">
      <ul className="list-none pl-0 m-0 space-y-3" style={body}>
        {updates.map((update) => (
          <li key={update.id}>
            <p className="text-[14px] text-[#231f20] font-[700]">{update.title}</p>
            <p className="text-[13px] text-[#231f20]/60">{update.body}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
};

/**
 * Weekly goodies the creator was picked for. Hidden until they are picked.
 */
export const GoodiesSection = ({ goodies }: { goodies: CreatorGoodies[] }) => {
  if (goodies.length === 0) return null;

  return (
    <Card title="Weekly goodies">
      <ul className="list-none pl-0 m-0 divide-y divide-[#231f20]/10" style={body}>
        {goodies.map((item) => (
          <li key={item.id} className="py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[14px] text-[#231f20]">{item.title}</p>
              <p className="text-[12px] text-[#231f20]/50 truncate">
                Week of {formatDate(item.week_of)}
                {item.products.length > 0 && ` · ${item.products.map((product) => product.name).join(', ')}`}
                {item.dispatch_reference && ` · Tracking ${item.dispatch_reference}`}
              </p>
            </div>
            <Pill
              status={item.status === 'delivered' ? 'approved' : item.status === 'cancelled' ? 'reversed' : 'pending'}
            >
              {item.status === 'selected' ? 'Picked' : item.status}
            </Pill>
          </li>
        ))}
      </ul>
    </Card>
  );
};

/**
 * Money already paid to the creator. Hidden until the first payout.
 */
export const PayoutsSection = ({ payouts }: { payouts: CreatorPayout[] }) => {
  if (payouts.length === 0) return null;

  return (
    <Card title="Payouts">
      <ul className="list-none pl-0 m-0 divide-y divide-[#231f20]/10" style={body}>
        {payouts.map((payout) => (
          <li key={payout.id} className="py-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] text-[#231f20]">{formatDate(payout.paid_at)}</p>
              <p className="text-[12px] text-[#231f20]/50">
                {payout.method}
                {payout.reference && ` · ${payout.reference}`}
              </p>
            </div>
            <p className="text-[15px] text-[#231f20] tabular-nums">{formatRupees(payout.amount)}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
};
