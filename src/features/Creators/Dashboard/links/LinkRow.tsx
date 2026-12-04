import React, { useState } from 'react';
import { Check, Copy, Pencil } from 'lucide-react';
import { apiErrorMessage, CreatorLink, updateCreatorLink } from '@/features/Creators/services/creatorApi';
import { conversionRate } from '@/features/Creators/utils/linkGroups';
import { formatRupees, inputClass } from '../ui';
import LinkOrders from './LinkOrders';

const actionClass = 'text-[13px] text-[#231f20]/60 hover:text-[#231f20] disabled:opacity-40 whitespace-nowrap';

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
      className={`inline-flex items-center gap-1.5 ${actionClass}`}
      aria-label="Copy link"
    >
      {copied ? <Check size={15} /> : <Copy size={15} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
};

const Stat = ({ value, label }: { value: string | number; label: string }) => (
  <span className="whitespace-nowrap">
    <span className="text-[#231f20] tabular-nums">{value}</span> <span className="text-[#231f20]/50">{label}</span>
  </span>
);

/**
 * One link: rename it, copy it, see how it performs and the orders it brought, pause or resume it.
 * `onChange` receives the link's updated name and status; its stats stay as loaded.
 */
const LinkRow = ({ link, onChange }: { link: CreatorLink; onChange: (link: CreatorLink) => void }) => {
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(link.label);
  const [error, setError] = useState('');
  const [showOrders, setShowOrders] = useState(false);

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

  const conversion = conversionRate(link.orders, link.unique_visitors);

  return (
    <li className="py-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:gap-6">
        <div className="min-w-0 flex-1">
          {editing ? (
            <form onSubmit={rename} className="flex gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
                maxLength={100}
                autoFocus
                className={inputClass}
                aria-label="Link name"
              />
              <button type="submit" disabled={busy} className={actionClass}>
                Save
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setName(link.label);
                setEditing(true);
              }}
              className={`group inline-flex items-center gap-2 text-left text-[15px] font-[700] ${link.is_active ? 'text-[#231f20]' : 'text-[#231f20]/40'}`}
              title="Rename"
            >
              {link.label}
              <Pencil size={13} className="opacity-0 group-hover:opacity-50 transition-opacity" />
            </button>
          )}

          <a
            href={link.target.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-[13px] text-[#619269] hover:underline"
          >
            → {link.target.name}
          </a>
          <p className="truncate text-[12px] text-[#231f20]/40">{link.url}</p>
          {link.coupon && <p className="text-[12px] text-[#619269]">Coupon {link.coupon.code}</p>}
          {error && <p className="text-[12px] text-[#C70000]">{error}</p>}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] md:justify-end md:max-w-[340px]">
          <Stat value={link.clicks} label="clicks" />
          <Stat value={link.unique_visitors} label="people" />
          <Stat value={link.orders} label={link.orders === 1 ? 'order' : 'orders'} />
          {conversion && <Stat value={conversion} label="convert" />}
          <Stat value={formatRupees(link.earned)} label="earned" />
          {link.pending > 0 && <Stat value={formatRupees(link.pending)} label="pending" />}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-4">
        {link.is_active && <CopyButton text={link.url} />}
        <button
          type="button"
          onClick={() => setShowOrders((open) => !open)}
          className={actionClass}
          disabled={!link.orders}
        >
          {showOrders ? 'Hide orders' : 'Orders'}
        </button>
        <button
          type="button"
          onClick={() => save({ is_active: !link.is_active })}
          disabled={busy || link.admin_disabled}
          title={link.admin_disabled ? 'Disabled by Origin' : undefined}
          className={actionClass}
        >
          {link.admin_disabled ? 'Disabled by Origin' : link.is_active ? 'Pause' : 'Resume'}
        </button>
      </div>

      {showOrders && (
        <div className="mt-3 rounded-[14px] bg-[#FAF7F0] px-4 py-3">
          <LinkOrders linkId={link.id} />
        </div>
      )}
    </li>
  );
};

export default LinkRow;
