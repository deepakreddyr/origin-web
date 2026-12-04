import React, { useEffect, useState } from 'react';
import { body } from '@/components/creators/constants';
import {
  CreatorGoodies,
  CreatorPayout,
  CreatorUpdate,
  getCreatorGoodies,
  getCreatorPayouts,
  getCreatorUpdates,
  markCreatorUpdatesRead
} from '@/features/Creators/services/creatorApi';
import { Card, formatRupees, Pill } from './ui';

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * Recent updates from Origin (approvals, invites, dispatches, payouts). Hidden when there are none.
 */
export const UpdatesSection = () => {
  const [updates, setUpdates] = useState<CreatorUpdate[]>([]);

  useEffect(() => {
    getCreatorUpdates()
      .then((items) => {
        setUpdates(items.slice(0, 4));
        if (items.some((item) => !item.read)) markCreatorUpdatesRead().catch(() => {});
      })
      .catch(() => setUpdates([]));
  }, []);

  if (updates.length === 0) return null;

  return (
    <Card title="Updates">
      <ul className="space-y-3" style={body}>
        {updates.map((update) => (
          <li key={update.id} className="flex gap-3">
            <span
              className={`mt-2 w-2 h-2 rounded-full shrink-0 ${update.read ? 'bg-[#231f20]/15' : 'bg-[#fac510]'}`}
              aria-hidden
            />
            <div>
              <p className="text-[14px] text-[#231f20]">
                <span className="font-[700]">{update.title}</span> · {update.body}
              </p>
              <p className="text-[12px] text-[#231f20]/40">{formatDate(update.created_at)}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
};

/**
 * Weekly goodies the creator was picked for. Hidden until they are picked.
 */
export const GoodiesSection = () => {
  const [goodies, setGoodies] = useState<CreatorGoodies[]>([]);

  useEffect(() => {
    getCreatorGoodies()
      .then(setGoodies)
      .catch(() => setGoodies([]));
  }, []);

  if (goodies.length === 0) return null;

  return (
    <Card title="Weekly goodies">
      <ul className="divide-y divide-[#231f20]/10" style={body}>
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
export const PayoutsSection = () => {
  const [payouts, setPayouts] = useState<CreatorPayout[]>([]);

  useEffect(() => {
    getCreatorPayouts()
      .then(setPayouts)
      .catch(() => setPayouts([]));
  }, []);

  if (payouts.length === 0) return null;

  return (
    <Card title="Payouts">
      <ul className="divide-y divide-[#231f20]/10" style={body}>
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
