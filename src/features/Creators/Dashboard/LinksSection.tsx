import React, { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { body } from '@/components/creators/constants';
import {
  apiErrorMessage,
  createCreatorLink,
  CreatorLink,
  getCreatorLinks,
  updateCreatorLink
} from '@/features/Creators/services/creatorApi';
import { targetFromUrl } from '@/features/Creators/utils/links';
import { Card, inputClass, primaryButton } from './ui';

const CopyButton = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="shrink-0 inline-flex items-center gap-1.5 text-[13px] text-[#231f20]/70 hover:text-[#231f20]"
      aria-label="Copy link"
    >
      {copied ? <Check size={15} /> : <Copy size={15} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
};

const LinkRow = ({ link, onChange }: { link: CreatorLink; onChange: (link: CreatorLink) => void }) => {
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      onChange(await updateCreatorLink(link.id, { is_active: !link.is_active }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="py-4 flex flex-col gap-2 md:flex-row md:items-center md:gap-6" style={body}>
      <div className="min-w-0 flex-1">
        <p className={`text-[15px] font-[700] ${link.is_active ? 'text-[#231f20]' : 'text-[#231f20]/40'}`}>
          {link.label}
        </p>
        <div className="flex items-center gap-3 min-w-0">
          <span className="truncate text-[13px] text-[#231f20]/50">{link.url}</span>
          {link.is_active && <CopyButton text={link.url} />}
        </div>
        {link.coupon && <p className="text-[12px] text-[#619269]">Coupon {link.coupon.code}</p>}
      </div>
      <p className="text-[13px] text-[#231f20]/60 tabular-nums whitespace-nowrap">
        {link.clicks} clicks · {link.unique_visitors} visitors
      </p>
      <button
        type="button"
        onClick={toggle}
        disabled={busy || link.admin_disabled}
        title={link.admin_disabled ? 'Disabled by Origin' : undefined}
        className="text-[13px] text-[#231f20]/60 hover:text-[#231f20] disabled:opacity-40 whitespace-nowrap text-left"
      >
        {link.admin_disabled ? 'Disabled' : link.is_active ? 'Pause' : 'Resume'}
      </button>
    </li>
  );
};

const LinksSection = () => {
  const [links, setLinks] = useState<CreatorLink[] | null>(null);
  const [label, setLabel] = useState('');
  const [pageUrl, setPageUrl] = useState('');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    getCreatorLinks()
      .then((response) => setLinks(response.data))
      .catch(() => setLinks([]));
  }, []);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!label.trim()) {
      setError('Give the link a name, like “Instagram Reel - Mangoes”.');
      return;
    }

    setCreating(true);
    try {
      const link = await createCreatorLink({ label: label.trim(), ...targetFromUrl(pageUrl) });
      setLinks((previous) => [link, ...(previous || [])]);
      setLabel('');
      setPageUrl('');
    } catch (err) {
      setError(err instanceof Error && !(err as any).response ? err.message : await apiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const replace = (updated: CreatorLink) =>
    setLinks((previous) => (previous || []).map((link) => (link.id === updated.id ? updated : link)));

  return (
    <Card title="Your links">
      <form onSubmit={create} className="grid gap-3 md:grid-cols-[1fr_1.4fr_auto]" style={body}>
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={100}
          className={inputClass}
          placeholder="Name, e.g. Instagram Reel - Mangoes"
        />
        <input
          value={pageUrl}
          onChange={(e) => setPageUrl(e.target.value)}
          className={inputClass}
          placeholder="Product or category link (optional, homepage if empty)"
        />
        <button type="submit" disabled={creating} className={primaryButton}>
          {creating ? 'Creating…' : 'Create link'}
        </button>
      </form>
      {error && (
        <p className="mt-2 text-[13px] text-[#C70000]" style={body}>
          {error}
        </p>
      )}

      {links === null ? (
        <div className="mt-6 h-16 rounded-[12px] bg-[#231f20]/5 animate-pulse" />
      ) : links.length === 0 ? (
        <p className="mt-6 text-[14px] text-[#231f20]/50" style={body}>
          No links yet. Create one for each post or video so you can see which works best.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-[#231f20]/10">
          {links.map((link) => (
            <LinkRow key={link.id} link={link} onChange={replace} />
          ))}
        </ul>
      )}
    </Card>
  );
};

export default LinksSection;
