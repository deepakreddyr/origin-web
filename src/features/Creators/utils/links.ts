import type { AttributionDestination, LinkTarget } from '../services/creatorApi';

const slugify = (name: string) => encodeURIComponent(name.replace(/ /g, '-').toLowerCase());

// top-level routes that are pages, not products (/[itemName]/[id])
const RESERVED = ['shop', 'search', 'orders', 'invoice', 'mango', 'creators', 'about', 'ref'];

/**
 * Website path for an attribution destination, using the same URL shapes as the rest of the site.
 */
export function destinationPath(destination: AttributionDestination): string {
  switch (destination.type) {
    case 'product':
      return destination.id ? `/${slugify(destination.name || 'item')}/${destination.id}` : '/';
    case 'category': {
      if (!destination.id) return '/';
      const slug = slugify(destination.name || 'category');
      return `/shop/${slug}/${destination.id}/${slug}/${destination.id}`;
    }
    case 'page':
      return destination.path?.startsWith('/') && !destination.path.startsWith('//') ? destination.path : '/';
    default:
      return '/';
  }
}

/**
 * Turns a pasted originfresh.in URL into a link target. Empty input means the homepage.
 * Throws with a readable message when the URL is from another site.
 */
export function targetFromUrl(input: string): LinkTarget {
  const value = input.trim();
  if (!value) return { target_type: 'home' };

  let url: URL;
  try {
    url = new URL(value, window.location.origin);
  } catch {
    throw new Error('Paste a link from originfresh.in');
  }

  const isOurs =
    url.host === window.location.host || url.hostname === 'originfresh.in' || url.hostname.endsWith('.originfresh.in');
  if (!isOurs) {
    throw new Error('Paste a link from originfresh.in');
  }

  const parts = url.pathname.split('/').filter(Boolean);
  const isId = (part?: string) => !!part && /^\d+$/.test(part);

  if (parts.length === 0) return { target_type: 'home' };

  // /shop/{category}/{cid}/{subCategory}/{scid}: the most specific category wins
  if (parts[0] === 'shop') {
    const id = isId(parts[4]) ? parts[4] : isId(parts[2]) ? parts[2] : null;
    return id ? { target_type: 'category', target_id: Number(id) } : { target_type: 'page', target_path: url.pathname };
  }

  // /{itemName}/{id}
  if (parts.length === 2 && isId(parts[1]) && !RESERVED.includes(parts[0])) {
    return { target_type: 'product', target_id: Number(parts[1]) };
  }

  return { target_type: 'page', target_path: url.pathname };
}

export function socialUrl(platform: 'instagram' | 'youtube', handleOrUrl: string): string {
  const value = handleOrUrl.trim();
  if (/^https?:\/\//i.test(value)) return value;

  const handle = value.replace(/^@/, '').replace(/^\/+|\/+$/g, '');
  return platform === 'instagram' ? `https://instagram.com/${handle}` : `https://youtube.com/@${handle}`;
}
