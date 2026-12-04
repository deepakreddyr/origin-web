import React, { useEffect, useState } from 'react';
import NextLink from 'next/link';
import { body, heading } from '@/components/creators/constants';
import { CreatorDashboard as DashboardData, getCreatorDashboard } from '@/features/Creators/services/creatorApi';
import { useCustomerSession } from '@/features/Creators/hooks/useCustomerSession';
import CollaborationsSection from './CollaborationsSection';
import EarningsSection from './EarningsSection';
import { GoodiesSection, PayoutsSection, UpdatesSection } from './ExtrasSection';
import LinksSection from './LinksSection';
import { formatRupees, Message, primaryButton, Stats } from './ui';

const NOT_APPROVED_COPY: Record<string, { title: string; text: string }> = {
  draft: { title: 'Finish your application', text: 'Your creator application is saved but not submitted yet.' },
  pending: { title: 'Application under review', text: "We'll let you know as soon as you're approved." },
  info_requested: { title: 'We need a little more', text: 'Update your application so we can finish reviewing it.' },
  rejected: { title: 'Application not approved', text: 'You can update your details and apply again.' },
  suspended: { title: 'Account on hold', text: 'Your creator account is paused. Reach out to us for details.' }
};

const CreatorDashboard = () => {
  const { isLoggedIn, openLogin } = useCustomerSession();
  // the whole page comes from one call; sections only call the API again for actions and "show more"
  const [data, setData] = useState<DashboardData | null | undefined>(undefined);

  useEffect(() => {
    if (!isLoggedIn) return;

    getCreatorDashboard()
      .then(setData)
      .catch(() => setData(null));
  }, [isLoggedIn]);

  const profile = data === undefined ? undefined : (data?.profile ?? null);
  const summary = data?.summary ?? null;

  if (isLoggedIn === false) {
    return (
      <Message
        title="Creator dashboard"
        text="Log in with the phone number you applied with to see your links and earnings."
        action={
          <button type="button" onClick={openLogin} className={primaryButton} style={body}>
            Log in
          </button>
        }
      />
    );
  }

  if (isLoggedIn === null || profile === undefined) {
    return <div className="h-[50vh]" />;
  }

  if (!profile || profile.status !== 'approved') {
    const copy = profile ? NOT_APPROVED_COPY[profile.status] : null;
    return (
      <Message
        title={copy?.title || 'Become an Origin creator'}
        text={copy?.text || 'Apply to join the creator programme. It takes two minutes.'}
        action={
          profile?.status !== 'pending' && profile?.status !== 'suspended' ? (
            <NextLink href="/creators#apply" className={primaryButton} style={body}>
              {profile ? 'Open application' : 'Apply now'}
            </NextLink>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pb-4">
        <h1 className="text-[34px] md:text-[40px] text-[#231f20]" style={heading}>
          Hi, {profile.full_name.split(' ')[0]}
        </h1>
        {profile.code && (
          <p className="text-[13px] text-[#231f20]/50" style={body}>
            Code <span className="text-[#231f20] font-[700] tracking-wide">{profile.code}</span>
          </p>
        )}
      </header>

      <Stats
        items={[
          { label: 'Visitors', value: summary ? summary.unique_visitors.toLocaleString('en-IN') : '–' },
          { label: 'Orders', value: summary ? summary.orders.toLocaleString('en-IN') : '–' },
          { label: 'Earned', value: summary ? formatRupees(summary.commission.approved) : '–' }
        ]}
      />

      <UpdatesSection initial={data?.updates ?? []} />
      <LinksSection initial={data?.links ?? []} />
      <CollaborationsSection initial={data?.collaborations ?? []} />
      <GoodiesSection goodies={data?.goodies ?? []} />
      {data?.earnings && <EarningsSection initial={data.earnings} />}
      <PayoutsSection payouts={data?.payouts ?? []} />
    </div>
  );
};

export default CreatorDashboard;
