import React, { useEffect, useState } from 'react';
import { body } from '@/components/creators/constants';
import {
  apiErrorMessage,
  CreatorCollaboration,
  respondToCollaboration,
  submitCollaborationContent
} from '@/features/Creators/services/creatorApi';
import { Card, inputClass, Pill, primaryButton } from './ui';

const STATUS_TEXT: Record<CreatorCollaboration['status'], string> = {
  offered: 'Invite',
  accepted: 'Accepted',
  declined: 'Declined',
  allocated: 'Products reserved',
  shipped: 'On the way',
  delivered: 'Post your content',
  content_submitted: 'In review',
  approved: 'Content approved',
  completed: 'Completed',
  cancelled: 'Cancelled'
};

const CAN_SUBMIT: CreatorCollaboration['status'][] = [
  'accepted',
  'allocated',
  'shipped',
  'delivered',
  'content_submitted'
];

// what the creator sees for each link they sent
const SUBMISSION_RESULT: Record<string, { label: string; pill: string }> = {
  submitted: { label: 'In review', pill: 'pending' },
  approved: { label: 'Approved', pill: 'approved' },
  rejected: { label: 'Changes needed', pill: 'reversed' }
};

// people often paste "drive.google.com/..." without https://
const withProtocol = (value: string) => (/^https?:\/\//i.test(value.trim()) ? value.trim() : `https://${value.trim()}`);

// only the latest pieces are shown; older ones sit behind "Show earlier"
const VISIBLE_SUBMISSIONS = 2;

// "airtel.in/business/…" instead of the full https://www. address
const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

const formatDate = (date: string) => new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const CollaborationCard = ({
  collaboration,
  onChange
}: {
  collaboration: CreatorCollaboration;
  onChange: (updated: CreatorCollaboration) => void;
}) => {
  const [address, setAddress] = useState('');
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const [showAll, setShowAll] = useState(false);
  const submissions = [...collaboration.submissions].reverse();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // the last piece sent was returned for changes, so this one is a resubmission
  const needsChanges = collaboration.submissions.at(-1)?.status === 'rejected';

  const run = async (action: () => Promise<CreatorCollaboration>): Promise<boolean> => {
    setError('');
    setBusy(true);
    try {
      onChange(await action());
      setUrl('');
      return true;
    } catch (err) {
      setError(await apiErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="py-5" style={body}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[15px] font-[700] text-[#231f20]">{collaboration.title}</p>
          {collaboration.products.length > 0 && (
            <p className="text-[13px] text-[#231f20]/60">
              {collaboration.products.map((product) => product.name).join(', ')}
            </p>
          )}
        </div>
        <Pill
          status={collaboration.status === 'approved' || collaboration.status === 'completed' ? 'approved' : 'pending'}
        >
          {STATUS_TEXT[collaboration.status]}
        </Pill>
      </div>

      {collaboration.deliverables && (
        <p className="mt-2 text-[13px] text-[#231f20]/70 whitespace-pre-line">{collaboration.deliverables}</p>
      )}
      {collaboration.submission_deadline && (
        <p className="mt-1 text-[12px] text-[#231f20]/50">
          Content due {formatDate(collaboration.submission_deadline)}
        </p>
      )}
      {collaboration.dispatch_reference && (
        <p className="mt-1 text-[12px] text-[#231f20]/50">Tracking {collaboration.dispatch_reference}</p>
      )}
      {submissions.length > 0 && (
        <ul className="list-none pl-0 mt-3 space-y-2">
          {(showAll ? submissions : submissions.slice(0, VISIBLE_SUBMISSIONS)).map((submission) => {
            const result = SUBMISSION_RESULT[submission.status] ?? SUBMISSION_RESULT.submitted;
            return (
              <li key={submission.id} className="rounded-[12px] bg-[#FAF7F0] px-3 py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <a
                    href={submission.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 truncate text-[13px] text-[#231f20]/70 hover:underline"
                  >
                    {shortUrl(submission.url)}
                  </a>
                  <Pill status={result.pill}>{result.label}</Pill>
                </div>
                {submission.review_note && (
                  <p className="mt-1 text-[12px] text-[#231f20]/60">Origin: {submission.review_note}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {submissions.length > VISIBLE_SUBMISSIONS && (
        <button
          type="button"
          onClick={() => setShowAll((open) => !open)}
          className="mt-2 text-[12px] text-[#231f20]/50 hover:text-[#231f20]"
        >
          {showAll ? 'Show less' : `Show ${submissions.length - VISIBLE_SUBMISSIONS} earlier`}
        </button>
      )}

      {collaboration.status === 'offered' && (
        <div className="mt-3 grid gap-2 md:grid-cols-[1fr_auto_auto]">
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className={inputClass}
            placeholder="Address to send the products to"
            maxLength={500}
          />
          <button
            type="button"
            disabled={busy}
            className={primaryButton}
            onClick={() =>
              run(() => respondToCollaboration(collaboration.id, { decision: 'accept', shipping_address: address }))
            }
          >
            Accept
          </button>
          <button
            type="button"
            disabled={busy}
            className="text-[14px] text-[#231f20]/60 hover:text-[#231f20] px-3"
            onClick={() => run(() => respondToCollaboration(collaboration.id, { decision: 'decline' }))}
          >
            Decline
          </button>
        </div>
      )}

      {CAN_SUBMIT.includes(collaboration.status) && (
        <form
          className="mt-3 grid gap-2 md:grid-cols-[1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            run(() =>
              submitCollaborationContent(collaboration.id, { url: withProtocol(url), note: note.trim() || undefined })
            ).then((sent) => sent && setNote(''));
          }}
        >
          <div className="grid gap-2">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className={inputClass}
              placeholder="Link to your content: post, video or Google Drive"
              inputMode="url"
              required
            />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={inputClass}
              maxLength={500}
              placeholder={
                needsChanges ? 'What did you change? e.g. Added the @originfresh tag' : 'Note for Origin (optional)'
              }
            />
          </div>
          <button type="submit" disabled={busy} className={`${primaryButton} self-start`}>
            Submit
          </button>
        </form>
      )}

      {error && <p className="mt-2 text-[13px] text-[#C70000]">{error}</p>}
    </li>
  );
};

const CollaborationsSection = ({ initial }: { initial: CreatorCollaboration[] }) => {
  const [collaborations, setCollaborations] = useState<CreatorCollaboration[]>(initial);

  // nothing to show until Origin invites the creator
  if (collaborations.length === 0) return null;

  const replace = (updated: CreatorCollaboration) =>
    setCollaborations((previous) => (previous || []).map((item) => (item.id === updated.id ? updated : item)));

  return (
    <Card title="Collaborations">
      <ul className="list-none pl-0 divide-y divide-[#231f20]/10 -my-5">
        {collaborations.map((collaboration) => (
          <CollaborationCard key={collaboration.id} collaboration={collaboration} onChange={replace} />
        ))}
      </ul>
    </Card>
  );
};

export default CollaborationsSection;
