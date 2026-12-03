import { header, request } from '@/utilities/request';
import { getVisitorId } from '@/utilities/visitor';

export type CreatorStatus = 'draft' | 'pending' | 'info_requested' | 'approved' | 'rejected' | 'suspended';
export type CreatorInterest = 'barter' | 'affiliate' | 'goodies';
export type SocialPlatform = 'instagram' | 'youtube' | 'facebook' | 'x' | 'linkedin' | 'other';

export interface SocialAccount {
  platform: SocialPlatform;
  handle?: string | null;
  url: string;
  followers_count?: number | null;
}

export interface CreatorProfile {
  id: number;
  code: string | null;
  status: CreatorStatus;
  review_note: string | null;
  full_name: string;
  email: string | null;
  bio: string | null;
  interests: CreatorInterest[];
  social_accounts: SocialAccount[];
  submitted_at: string | null;
  approved_at: string | null;
}

export interface CreatorProfileInput {
  full_name: string;
  email?: string;
  bio?: string;
  interests?: CreatorInterest[];
  social_accounts: SocialAccount[];
}

export type LinkTarget =
  | { target_type: 'home' }
  | { target_type: 'product' | 'category'; target_id: number }
  | { target_type: 'page'; target_path: string };

export interface CreatorLink {
  id: number;
  label: string;
  url: string;
  target: { type: LinkTarget['target_type']; id: number | null; path: string | null };
  coupon: { id: number; code: string } | null;
  is_active: boolean;
  admin_disabled: boolean;
  clicks: number;
  unique_visitors: number;
  created_at: string;
}

export interface CreatorSummary {
  clicks: number;
  unique_visitors: number;
  orders: number;
  delivered_orders: number;
  cancelled_orders: number;
  revenue: number;
  commission: { pending: number; approved: number; reversed: number };
}

export interface CreatorEarning {
  id: number;
  date: string;
  link: string | null;
  order_value: number;
  amount: number;
  status: 'pending' | 'approved' | 'reversed';
  order_status: 'open' | 'delivered' | 'cancelled';
}

export interface AttributionDestination {
  type: 'home' | 'product' | 'category' | 'page';
  id?: number;
  name?: string;
  alias?: string;
  path?: string;
}

export interface AttributionResult {
  attributed: boolean;
  destination: AttributionDestination;
  coupon: { id: number; code: string; description: string | null } | null;
}

const jsonHeaders = () => ({
  Authorization: header(),
  Accept: 'application/json',
  'Content-Type': 'application/json'
});

/**
 * First validation or error message from a failed request, for showing next to the form.
 */
export async function apiErrorMessage(error: any, fallback = 'Something went wrong. Please try again.') {
  try {
    const body = await error?.response?.json();
    const firstFieldError = body?.errors && (Object.values(body.errors)[0] as string[] | undefined)?.[0];
    return firstFieldError || body?.message || fallback;
  } catch {
    return fallback;
  }
}

export async function getCreatorProfile(): Promise<CreatorProfile | null> {
  const response: any = await request('/api/v1/creator/profile', { method: 'GET', headers: jsonHeaders() });
  return response?.data ?? null;
}

export async function saveCreatorProfile(input: CreatorProfileInput): Promise<CreatorProfile> {
  const response: any = await request('/api/v1/creator/profile', {
    method: 'PUT',
    headers: jsonHeaders(),
    body: JSON.stringify(input)
  });
  return response.data;
}

export async function submitCreatorApplication(): Promise<CreatorProfile> {
  const response: any = await request('/api/v1/creator/profile/submit', { method: 'POST', headers: jsonHeaders() });
  return response.data;
}

export async function getCreatorLinks(page = 1): Promise<{ data: CreatorLink[]; meta: { last_page: number } }> {
  return (await request(`/api/v1/creator/links?page=${page}`, { method: 'GET', headers: jsonHeaders() })) as any;
}

export async function createCreatorLink(input: { label: string } & LinkTarget): Promise<CreatorLink> {
  const response: any = await request('/api/v1/creator/links', {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(input)
  });
  return response.data;
}

export async function updateCreatorLink(
  id: number,
  input: { label?: string; is_active?: boolean }
): Promise<CreatorLink> {
  const response: any = await request(`/api/v1/creator/links/${id}`, {
    method: 'PATCH',
    headers: jsonHeaders(),
    body: JSON.stringify(input)
  });
  return response.data;
}

export async function getCreatorSummary(): Promise<CreatorSummary> {
  const response: any = await request('/api/v1/creator/summary', { method: 'GET', headers: jsonHeaders() });
  return response.data;
}

export async function getCreatorEarnings(
  page = 1
): Promise<{ data: CreatorEarning[]; meta: { current_page: number; last_page: number } }> {
  return (await request(`/api/v1/creator/commissions?page=${page}`, { method: 'GET', headers: jsonHeaders() })) as any;
}

/**
 * Records a creator link open. Works logged out; when logged in the click goes straight onto the account.
 * Resolves with a homepage destination when the link is unknown or no longer active.
 */
export async function recordAttribution(params: {
  code: string;
  linkId: string;
  utm: Record<string, string>;
}): Promise<AttributionResult> {
  const fallback: AttributionResult = { attributed: false, destination: { type: 'home' }, coupon: null };
  const visitorId = getVisitorId();
  if (!visitorId) return fallback;

  try {
    return (await request('/api/v1/creator/attribution', {
      method: 'POST',
      headers: jsonHeaders(),
      body: JSON.stringify({
        code: params.code,
        link_id: params.linkId,
        visitor_id: visitorId,
        platform: 'web',
        landing_path: window.location.pathname.slice(0, 255),
        referrer: document.referrer ? document.referrer.slice(0, 512) : undefined,
        ...params.utm
      })
    })) as AttributionResult;
  } catch {
    return fallback;
  }
}
