import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { apiErrorMessage, CreatorLink, updateCreatorLink } from '@/features/Creators/services/creatorApi';
import { formatRupees, inputClass, textButton } from '../ui';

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
      className={`inline-flex items-center gap-1.5 ${textButton}`}
      aria-label="Copy link"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
};

const Figure = ({ value, label }: { value: string | number; label: string }) => (
  <div className="text-right">
    <p className="text-[15px] text-[#231f20] tabular-nums">{value}</p>
    <p className="text-[11px] text-[#231f20]/40">{label}</p>
  </div>
);

/**
 * One link: its name (click to rename), its URL to copy, how it performs, and pause or resume.
 * `onChange` receives the link's updated name and status; its stats stay as loaded.
 */
const TARGET_LABELS: Record<CreatorLink['target']['type'], string> = {
  home: 'Homepage',
  product: 'Product',
  category: 'Category',
  page: 'Page'
};

const LinkRow = ({ link, onChange }: { link: CreatorLink; onChange: (link: CreatorLink) => void }) => {
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(link.label);
  const [error, setError] = useState('');

  const save = async (changes: { label?: string; is_active?: boolean }) => {
    setBusy(true);
    setError('');
    try {
      const updated = await updateCreatorLink(link.id, changes);
      onChange({ ...link, label: updated.label, is_active: updated.is_active, admin_disabled: updated.admin_disabled });
      setEditing(false);
    } catch (err) {
      setError(await apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const rename = (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim() && name.trim() !== link.label) save({ label: name.trim() });
    else setEditing(false);
  };

  return (
    <li className="py-5 flex flex-col gap-4 md:flex-row md:items-center md:gap-8">
      <div className="min-w-0 flex-1">
        {editing ? (
          <form onSubmit={rename} className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
              onBlur={() => !busy && setEditing(false)}
              maxLength={100}
              autoFocus
              className={inputClass}
              aria-label="Link name"
            />
          </form>
        ) : (
          <button
            type="button"
            onClick={() => {
              setName(link.label);
              setEditing(true);
            }}
            className={`text-left text-[15px] font-[700] ${link.is_active ? 'text-[#231f20]' : 'text-[#231f20]/40'}`}
            title="Rename"
          >
            {link.label}
            {!link.is_active && <span className="ml-2 text-[12px] font-[400]">Paused</span>}
          </button>
        )}

        {/* where the link takes people */}
        <a
          href={link.target.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-0.5 block truncate text-[13px] text-[#619269] hover:underline"
        >
          {TARGET_LABELS[link.target.type]}
          {link.target.type !== 'home' && ` · ${link.target.name}`}
        </a>

        <div className="mt-1 flex items-center gap-4 min-w-0">
          <span className="truncate text-[13px] text-[#231f20]/40">{link.url.replace(/^https?:\/\//, '')}</span>
          {link.is_active && <CopyButton text={link.url} />}
        </div>
        {error && <p className="mt-1 text-[12px] text-[#C70000]">{error}</p>}
      </div>

      <div className="flex items-center gap-6 md:gap-8">
        <Figure value={link.unique_visitors} label="visitors" />
        <Figure value={link.orders} label={link.orders === 1 ? 'order' : 'orders'} />
        <Figure value={formatRupees(link.earned)} label="earned" />
        <button
          type="button"
          onClick={() => save({ is_active: !link.is_active })}
          disabled={busy || link.admin_disabled}
          title={link.admin_disabled ? 'Disabled by Origin' : undefined}
          className={`ml-auto md:ml-0 ${textButton}`}
        >
          {link.admin_disabled ? 'Disabled' : link.is_active ? 'Pause' : 'Resume'}
        </button>
      </div>
    </li>
  );
};

export default LinkRow;
