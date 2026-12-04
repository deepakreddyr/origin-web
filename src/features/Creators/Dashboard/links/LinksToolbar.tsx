import React from 'react';
import type { LinkGrouping, LinkSort, LinkStatusFilter } from '@/features/Creators/utils/linkGroups';

export interface LinkView {
  search: string;
  status: LinkStatusFilter;
  sort: LinkSort;
  grouping: LinkGrouping;
}

export const DEFAULT_VIEW: LinkView = { search: '', status: 'all', sort: 'newest', grouping: 'none' };

const selectClass =
  'bg-white border border-[#231f20]/15 rounded-full px-3 py-1.5 text-[13px] text-[#231f20] focus:outline-none focus:border-[#231f20]';

/**
 * Search, filter, sort and group the creator's links.
 */
const LinksToolbar = ({ view, onChange }: { view: LinkView; onChange: (view: LinkView) => void }) => {
  const set = (changes: Partial<LinkView>) => onChange({ ...view, ...changes });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="search"
        value={view.search}
        onChange={(e) => set({ search: e.target.value })}
        placeholder="Search links"
        className={`${selectClass} flex-1 min-w-[160px]`}
        aria-label="Search links"
      />
      <select
        value={view.status}
        onChange={(e) => set({ status: e.target.value as LinkStatusFilter })}
        className={selectClass}
        aria-label="Show"
      >
        <option value="all">All links</option>
        <option value="active">Active</option>
        <option value="paused">Paused</option>
      </select>
      <select
        value={view.sort}
        onChange={(e) => set({ sort: e.target.value as LinkSort })}
        className={selectClass}
        aria-label="Sort by"
      >
        <option value="newest">Newest</option>
        <option value="clicks">Most clicks</option>
        <option value="orders">Most orders</option>
        <option value="earned">Most earned</option>
      </select>
      <select
        value={view.grouping}
        onChange={(e) => set({ grouping: e.target.value as LinkGrouping })}
        className={selectClass}
        aria-label="Group by"
      >
        <option value="none">No grouping</option>
        <option value="destination">Group by page</option>
        <option value="platform">Group by platform</option>
      </select>
    </div>
  );
};

export default LinksToolbar;
