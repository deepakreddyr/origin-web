import React, { useEffect, useMemo, useState } from 'react';
import { body } from '@/components/creators/constants';
import { apiErrorMessage, createCreatorLink, CreatorLink } from '@/features/Creators/services/creatorApi';
import { targetFromUrl } from '@/features/Creators/utils/links';
import { filterLinks, groupLinks, sortLinks } from '@/features/Creators/utils/linkGroups';
import { Card, inputClass, primaryButton, textButton } from './ui';
import LinkRow from './links/LinkRow';
import LinksToolbar, { DEFAULT_VIEW, LinkView } from './links/LinksToolbar';

const VIEW_KEY = 'origin_creator_links_view';

// search, sort and grouping only earn their space once the list gets long
const TOOLBAR_FROM = 6;

const loadView = (): LinkView => {
  try {
    return { ...DEFAULT_VIEW, ...JSON.parse(localStorage.getItem(VIEW_KEY) || '{}'), search: '' };
  } catch {
    return DEFAULT_VIEW;
  }
};

const LinksSection = ({ initial }: { initial: CreatorLink[] }) => {
  const [links, setLinks] = useState<CreatorLink[] | null>(initial);
  const [view, setView] = useState<LinkView>(DEFAULT_VIEW);
  const [formOpen, setFormOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [pageUrl, setPageUrl] = useState('');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => setView(loadView()), []);

  const all = links || [];
  const showToolbar = all.length >= TOOLBAR_FROM;
  const activeView = showToolbar ? view : DEFAULT_VIEW;

  const changeView = (next: LinkView) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, JSON.stringify({ ...next, search: '' }));
    } catch {}
  };

  const visible = useMemo(
    () => filterLinks(sortLinks(links || [], activeView.sort), activeView.search, activeView.status),
    [links, activeView.sort, activeView.search, activeView.status]
  );
  const groups = useMemo(() => groupLinks(visible, activeView.grouping), [visible, activeView.grouping]);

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
      setFormOpen(false);
    } catch (err) {
      setError(err instanceof Error && !(err as any).response ? err.message : await apiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const replace = (updated: CreatorLink) =>
    setLinks((previous) => (previous || []).map((link) => (link.id === updated.id ? updated : link)));

  const showForm = formOpen || (links !== null && all.length === 0);

  return (
    <Card
      title="Your links"
      action={
        !showForm && links !== null ? (
          <button type="button" onClick={() => setFormOpen(true)} className={primaryButton} style={body}>
            New link
          </button>
        ) : undefined
      }
    >
      {showForm && (
        <form onSubmit={create} className="mb-6 grid gap-3 md:grid-cols-[1fr_1.4fr_auto]" style={body}>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={100}
            autoFocus={formOpen}
            className={inputClass}
            placeholder="Name, e.g. Instagram Reel - Mangoes"
          />
          <input
            value={pageUrl}
            onChange={(e) => setPageUrl(e.target.value)}
            className={inputClass}
            placeholder="Product or category link (optional)"
          />
          <div className="flex items-center gap-3">
            <button type="submit" disabled={creating} className={primaryButton}>
              {creating ? 'Creating…' : 'Create'}
            </button>
            {all.length > 0 && (
              <button type="button" onClick={() => setFormOpen(false)} className={textButton}>
                Cancel
              </button>
            )}
          </div>
          {error && <p className="md:col-span-3 text-[13px] text-[#C70000]">{error}</p>}
        </form>
      )}

      {links === null ? (
        <div className="h-16 rounded-[12px] bg-[#231f20]/5 animate-pulse" />
      ) : all.length === 0 ? (
        <p className="text-[14px] text-[#231f20]/50" style={body}>
          Create a link for each post or video to see which one works best.
        </p>
      ) : (
        <div style={body}>
          {showToolbar && (
            <div className="mb-2">
              <LinksToolbar view={view} onChange={changeView} />
            </div>
          )}

          {visible.length === 0 ? (
            <p className="py-6 text-[14px] text-[#231f20]/50">No links match.</p>
          ) : (
            groups.map((group) => (
              <section key={group.key}>
                {group.title && (
                  <h3 className="mt-6 pb-2 text-[12px] text-[#231f20]/50 border-b border-[#231f20]/10">
                    {group.title}
                  </h3>
                )}
                <ul className="list-none pl-0 m-0 divide-y divide-[#231f20]/10">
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
