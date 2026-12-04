import React, { useEffect, useState } from 'react';
import { body } from '@/components/creators/constants';
import {
  apiErrorMessage,
  CreatorCollaboration,
  getCreatorCollaborations,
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
  delivered: 'Share your content',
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
  const [platform, setPlatform] = useState('instagram');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<CreatorCollaboration>) => {
    setError('');
    setBusy(true);
    try {
      onChange(await action());
      setUrl('');
    } catch (err) {
      setError(await apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const rejected = collaboration.submissions.filter((submission) => submission.status === 'rejected').at(-1);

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
      {rejected?.review_note && collaboration.status === 'delivered' && (
        <p className="mt-2 text-[13px] text-[#7a5d00] bg-[#fac510]/15 rounded-[10px] px-3 py-2">
          Changes needed: {rejected.review_note}
        </p>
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
          className="mt-3 grid gap-2 md:grid-cols-[130px_1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => submitCollaborationContent(collaboration.id, { platform, url }));
          }}
        >
          <select value={platform} onChange={(e) => setPlatform(e.target.value)} className={inputClass}>
            <option value="instagram">Instagram</option>
            <option value="youtube">YouTube</option>
            <option value="other">Other</option>
          </select>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className={inputClass}
            placeholder="Link to your post or video"
            type="url"
            required
          />
          <button type="submit" disabled={busy} className={primaryButton}>
            Submit
          </button>
        </form>
      )}

      {error && <p className="mt-2 text-[13px] text-[#C70000]">{error}</p>}
    </li>
  );
};

const CollaborationsSection = () => {
  const [collaborations, setCollaborations] = useState<CreatorCollaboration[] | null>(null);

  useEffect(() => {
    getCreatorCollaborations()
      .then(setCollaborations)
      .catch(() => setCollaborations([]));
  }, []);

  // nothing to show until Origin invites the creator
  if (!collaborations || collaborations.length === 0) return null;

  const replace = (updated: CreatorCollaboration) =>
    setCollaborations((previous) => (previous || []).map((item) => (item.id === updated.id ? updated : item)));

  return (
    <Card title="Collaborations">
      <ul className="divide-y divide-[#231f20]/10 -my-5">
        {collaborations.map((collaboration) => (
          <CollaborationCard key={collaboration.id} collaboration={collaboration} onChange={replace} />
        ))}
      </ul>
    </Card>
  );
};

export default CollaborationsSection;
