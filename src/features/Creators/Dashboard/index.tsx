import React, { useEffect, useState } from 'react';
import NextLink from 'next/link';
import { body, heading } from '@/components/creators/constants';
import {
  CreatorProfile,
  CreatorSummary,
  getCreatorProfile,
  getCreatorSummary
} from '@/features/Creators/services/creatorApi';
import { useCustomerSession } from '@/features/Creators/hooks/useCustomerSession';
import CollaborationsSection from './CollaborationsSection';
import EarningsSection from './EarningsSection';
import { GoodiesSection, PayoutsSection, UpdatesSection } from './ExtrasSection';
import LinksSection from './LinksSection';
import { formatRupees, Message, primaryButton, Stat } from './ui';

const NOT_APPROVED_COPY: Record<string, { title: string; text: string }> = {
  draft: { title: 'Finish your application', text: 'Your creator application is saved but not submitted yet.' },
  pending: { title: 'Application under review', text: "We'll let you know as soon as you're approved." },
  info_requested: { title: 'We need a little more', text: 'Update your application so we can finish reviewing it.' },
  rejected: { title: 'Application not approved', text: 'You can update your details and apply again.' },
  suspended: { title: 'Account on hold', text: 'Your creator account is paused. Reach out to us for details.' }
};

const CreatorDashboard = () => {
  const { isLoggedIn, openLogin } = useCustomerSession();
  const [profile, setProfile] = useState<CreatorProfile | null | undefined>(undefined);
  const [summary, setSummary] = useState<CreatorSummary | null>(null);

  useEffect(() => {
    if (!isLoggedIn) return;

    getCreatorProfile()
      .then((result) => {
        setProfile(result);
        if (result?.status === 'approved') {
          getCreatorSummary()
            .then(setSummary)
            .catch(() => setSummary(null));
        }
      })
      .catch(() => setProfile(null));
  }, [isLoggedIn]);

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
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.12em] text-[#231f20]/50" style={body}>
            Creator dashboard
          </p>
          <h1 className="text-[34px] md:text-[40px] text-[#231f20] leading-tight" style={heading}>
            Hi, {profile.full_name.split(' ')[0]}
          </h1>
        </div>
        {profile.code && (
          <span className="rounded-full border border-[#231f20]/15 px-4 py-1.5 text-[13px] text-[#231f20]" style={body}>
            Your code <span className="font-[700] tracking-wide">{profile.code}</span>
          </span>
        )}
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Visitors" value={summary ? summary.unique_visitors.toLocaleString('en-IN') : '–'} />
        <Stat
          label="Orders"
          value={summary ? summary.orders.toLocaleString('en-IN') : '–'}
          hint={summary ? `${summary.delivered_orders} delivered` : undefined}
        />
        <Stat
          label="Earned"
          value={summary ? formatRupees(summary.commission.approved) : '–'}
          hint={
            summary
              ? `${formatRupees(summary.commission.payable)} to be paid · ${formatRupees(summary.commission.pending)} pending`
              : undefined
          }
        />
        <Stat label="Sales driven" value={summary ? formatRupees(summary.revenue) : '–'} />
      </div>

      <UpdatesSection />
      <LinksSection />
      <CollaborationsSection />
      <GoodiesSection />
      <EarningsSection />
      <PayoutsSection />
    </div>
  );
};

export default CreatorDashboard;
