import React, { useEffect, useMemo, useState } from 'react';
import { body } from '@/components/creators/constants';
import {
  apiErrorMessage,
  createCreatorLink,
  CreatorLink,
  getCreatorLinks
} from '@/features/Creators/services/creatorApi';
import { targetFromUrl } from '@/features/Creators/utils/links';
import { filterLinks, groupLinks, LinkTotals, sortLinks, totalsOf } from '@/features/Creators/utils/linkGroups';
import { Card, formatRupees, inputClass, primaryButton } from './ui';
import LinkRow from './links/LinkRow';
import LinksToolbar, { DEFAULT_VIEW, LinkView } from './links/LinksToolbar';

const VIEW_KEY = 'origin_creator_links_view';

const loadView = (): LinkView => {
  try {
    return { ...DEFAULT_VIEW, ...JSON.parse(localStorage.getItem(VIEW_KEY) || '{}'), search: '' };
  } catch {
    return DEFAULT_VIEW;
  }
};

const summary = (totals: LinkTotals) =>
  `${totals.clicks.toLocaleString('en-IN')} clicks · ${totals.orders} orders · ${formatRupees(totals.earned)} earned` +
  (totals.pending > 0 ? ` · ${formatRupees(totals.pending)} pending` : '');

const LinksSection = () => {
  const [links, setLinks] = useState<CreatorLink[] | null>(null);
  const [view, setView] = useState<LinkView>(DEFAULT_VIEW);
  const [label, setLabel] = useState('');
  const [pageUrl, setPageUrl] = useState('');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    setView(loadView());
    getCreatorLinks()
      .then((response) => setLinks(response.data))
      .catch(() => setLinks([]));
  }, []);

  const changeView = (next: LinkView) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, JSON.stringify({ ...next, search: '' }));
    } catch {}
  };

  const visible = useMemo(
    () => filterLinks(sortLinks(links || [], view.sort), view.search, view.status),
    [links, view.sort, view.search, view.status]
  );
  const groups = useMemo(() => groupLinks(visible, view.grouping), [visible, view.grouping]);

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

  const all = links || [];
  const activeCount = all.filter((link) => link.is_active).length;
  const filtered = view.search.trim() !== '' || view.status !== 'all';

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
      ) : all.length === 0 ? (
        <p className="mt-6 text-[14px] text-[#231f20]/50" style={body}>
          No links yet. Create one for each post or video so you can see which works best.
        </p>
      ) : (
        <div className="mt-6" style={body}>
          {all.length > 1 && <LinksToolbar view={view} onChange={changeView} />}

          <p className="mt-3 text-[13px] text-[#231f20]/50">
            {filtered ? `${visible.length} of ${all.length} links` : `${all.length} links · ${activeCount} active`} ·{' '}
            {summary(totalsOf(visible))}
          </p>

          {visible.length === 0 ? (
            <p className="mt-6 text-[14px] text-[#231f20]/50">No links match.</p>
          ) : (
            groups.map((group) => (
              <section key={group.key} className="mt-4">
                {group.title && (
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#231f20]/10 pb-2">
                    <h3 className="text-[14px] font-[700] text-[#231f20]">{group.title}</h3>
                    <span className="text-[12px] text-[#231f20]/50">
                      {group.totals.links} {group.totals.links === 1 ? 'link' : 'links'} · {summary(group.totals)}
                    </span>
                  </div>
                )}
                <ul className="divide-y divide-[#231f20]/10">
                  {group.links.map((link) => (
                    <LinkRow key={link.id} link={link} onChange={replace} />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      )}
    </Card>
  );
};

export default LinksSection;
