import type { CreatorLink } from '../services/creatorApi';

// Organizing a creator's links on the dashboard: everything here runs on the links already loaded.

export type LinkStatusFilter = 'all' | 'active' | 'paused';
export type LinkSort = 'newest' | 'clicks' | 'orders' | 'earned';
export type LinkGrouping = 'none' | 'destination' | 'platform';

export interface LinkTotals {
  links: number;
  clicks: number;
  people: number;
  orders: number;
  earned: number;
  pending: number;
}

export interface LinkGroup {
  key: string;
  title: string;
  links: CreatorLink[];
  totals: LinkTotals;
}

// guessed from the name the creator gave the link, e.g. "Insta Reel - Mangoes"
const PLATFORMS: [string, RegExp][] = [
  ['Instagram', /\b(insta|instagram|ig|reels?|story|stories)\b/i],
  ['YouTube', /\b(youtube|yt|shorts?)\b/i],
  ['WhatsApp', /\b(whatsapp|wa)\b/i],
  ['Facebook', /\b(facebook|fb)\b/i],
  ['X / Twitter', /\b(twitter|tweets?)\b/i]
];

export function platformOf(label: string): string {
  return PLATFORMS.find(([, pattern]) => pattern.test(label))?.[0] ?? 'Other';
}

export function totalsOf(links: CreatorLink[]): LinkTotals {
  return links.reduce(
    (totals, link) => ({
      links: totals.links + 1,
      clicks: totals.clicks + link.clicks,
      people: totals.people + link.unique_visitors,
      orders: totals.orders + link.orders,
      earned: totals.earned + link.earned,
      pending: totals.pending + link.pending
    }),
    { links: 0, clicks: 0, people: 0, orders: 0, earned: 0, pending: 0 }
  );
}

export function filterLinks(links: CreatorLink[], search: string, status: LinkStatusFilter): CreatorLink[] {
  const term = search.trim().toLowerCase();

  return links.filter((link) => {
    if (status === 'active' && !link.is_active) return false;
    if (status === 'paused' && link.is_active) return false;
    return !term || link.label.toLowerCase().includes(term) || link.target.name.toLowerCase().includes(term);
  });
}

export function sortLinks(links: CreatorLink[], sort: LinkSort): CreatorLink[] {
  const by: Record<LinkSort, (link: CreatorLink) => number> = {
    newest: (link) => new Date(link.created_at).getTime(),
    clicks: (link) => link.clicks,
    orders: (link) => link.orders,
    earned: (link) => link.earned + link.pending
  };

  return [...links].sort((a, b) => by[sort](b) - by[sort](a));
}

export function groupLinks(links: CreatorLink[], grouping: LinkGrouping): LinkGroup[] {
  if (grouping === 'none') {
    return [{ key: 'all', title: '', links, totals: totalsOf(links) }];
  }

  const groups = new Map<string, { title: string; links: CreatorLink[] }>();

  links.forEach((link) => {
    const key =
      grouping === 'platform'
        ? platformOf(link.label)
        : `${link.target.type}:${link.target.id ?? link.target.path ?? ''}`;
    const title = grouping === 'platform' ? key : link.target.name;
    const group = groups.get(key) ?? { title, links: [] };
    group.links.push(link);
    groups.set(key, group);
  });

  // links keep the chosen sort inside each group; groups are ordered by what they earned
  return Array.from(groups, ([key, group]) => ({ key, ...group, totals: totalsOf(group.links) })).sort(
    (a, b) =>
      b.totals.earned + b.totals.pending - (a.totals.earned + a.totals.pending) || b.totals.clicks - a.totals.clicks
  );
}

export function conversionRate(orders: number, people: number): string | null {
  return people > 0 ? `${Math.round((orders / people) * 1000) / 10}%` : null;
}
