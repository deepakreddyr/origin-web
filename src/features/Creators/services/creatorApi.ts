import { header, request } from '@/utilities/request';
import { getVisitorId } from '@/utilities/visitor';
import { saveCreatorCoupon } from '../utils/creatorCoupon';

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
  // send it for review in the same call; `note` says what changed when sending it again
  submit?: boolean;
  note?: string;
}

export type LinkTarget =
  | { target_type: 'home' }
  | { target_type: 'product' | 'category'; target_id: number }
  | { target_type: 'page'; target_path: string };

export interface CreatorLink {
  id: number;
  label: string;
  url: string;
  target: { type: LinkTarget['target_type']; id: number | null; path: string | null; name: string; url: string };
  coupon: { id: number; code: string } | null;
  is_active: boolean;
  admin_disabled: boolean;
  clicks: number;
  unique_visitors: number;
  orders: number;
  sales: number;
  earned: number;
  pending: number;
  created_at: string;
}

export interface CreatorSummary {
  clicks: number;
  unique_visitors: number;
  orders: number;
  delivered_orders: number;
  cancelled_orders: number;
  revenue: number;
  commission: { pending: number; approved: number; paid: number; payable: number; reversed: number };
}

export interface CreatorEarning {
  id: number;
  date: string;
  link_id: number | null;
  link: string | null;
  source: 'link' | 'coupon';
  order_value: number;
  amount: number;
  status: 'pending' | 'approved' | 'paid' | 'reversed';
  order_status: 'open' | 'delivered' | 'cancelled';
}

export interface CreatorEarningsPage {
  data: CreatorEarning[];
  meta: { current_page: number; last_page: number; total: number };
}

export interface CreatorProduct {
  item_id: number;
  name: string;
  qty: number;
}

export interface CreatorCollaboration {
  id: number;
  title: string;
  description: string | null;
  deliverables: string | null;
  products: CreatorProduct[];
  submission_deadline: string | null;
  status:
    | 'offered'
    | 'accepted'
    | 'declined'
    | 'allocated'
    | 'shipped'
    | 'delivered'
    | 'content_submitted'
    | 'approved'
    | 'completed'
    | 'cancelled';
  shipping_address: string | null;
  dispatch_reference: string | null;
  submissions: { id: number; platform: string; url: string; status: string; review_note: string | null }[];
}

export interface CreatorGoodies {
  id: number;
  title: string;
  week_of: string;
  products: CreatorProduct[];
  status: 'selected' | 'dispatched' | 'delivered' | 'cancelled';
  dispatch_reference: string | null;
}

export interface CreatorPayout {
  id: number;
  amount: number;
  method: string;
  reference: string | null;
  paid_at: string;
}

export interface CreatorUpdate {
  id: string;
  title: string;
  body: string;
  kind: string | null;
  read: boolean;
  created_at: string;
}

export interface CreatorCoupon {
  id: number;
  name: string;
  code: string;
  description: string | null;
  discount_type: 'percentage' | 'fixed';
  discount: number;
  min_cart_value: number;
  max_cart_value: number | null;
  is_cod_available: boolean;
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
  coupon: CreatorCoupon | null;
}

const jsonHeaders = () => ({
  Authorization: header(),
  Accept: 'application/json',
  'Content-Type': 'application/json'
});

/**
 * First validation or error message from a failed request, for showing next to the form.
 */
// Thrown when the backend accepted the profile update but has no creator programme (not deployed yet)
export class CreatorProgrammeUnavailableError extends Error {
  constructor() {
    super("Creator applications aren't open yet. Please try again later.");
  }
}

export async function apiErrorMessage(error: any, fallback = 'Something went wrong. Please try again.') {
  if (error instanceof CreatorProgrammeUnavailableError) return error.message;
  try {
    const body = await error?.response?.json();
    const firstFieldError = body?.errors && (Object.values(body.errors)[0] as string[] | undefined)?.[0];
    return firstFieldError || body?.message || fallback;
  } catch {
    return fallback;
  }
}

// One profile: the creator part lives in the customer profile, whose name and email it shares
const toCreatorProfile = (data: any): CreatorProfile | null =>
  data?.creator ? { ...data.creator, full_name: data.name ?? '', email: data.email ?? null } : null;

export interface MyProfile {
  account: { name: string; email: string | null };
  creator: CreatorProfile | null;
}

export async function getMyProfile(): Promise<MyProfile> {
  const response: any = await request('/api/v1/user/profile', { method: 'GET', headers: jsonHeaders() });
  return {
    account: { name: response?.data?.name ?? '', email: response?.data?.email ?? null },
    creator: toCreatorProfile(response?.data)
  };
}

export async function getCreatorProfile(): Promise<CreatorProfile | null> {
  return (await getMyProfile()).creator;
}

// name and email are saved on the profile itself; the rest is its creator part (and the submit flag)
export async function saveCreatorProfile({
  full_name,
  email,
  ...creator
}: CreatorProfileInput): Promise<CreatorProfile> {
  const response: any = await request('/api/v1/user/profile/update', {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify({ name: full_name, email, creator })
  });
  const profile = toCreatorProfile(response?.data);
  // A backend without the creator programme ignores `creator` and returns no creator profile;
  // don't report that as a successful application.
  if (!profile) throw new CreatorProgrammeUnavailableError();
  return profile;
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

export async function getCreatorEarnings(page = 1, linkId?: number): Promise<CreatorEarningsPage> {
  const query = `page=${page}${linkId ? `&link_id=${linkId}` : ''}`;
  return (await request(`/api/v1/creator/commissions?${query}`, { method: 'GET', headers: jsonHeaders() })) as any;
}

/**
 * Everything the creator dashboard shows, in one call. Sections other than `profile` and `updates`
 * are null until the creator is approved; `profile` is null when the user hasn't applied.
 */
export interface CreatorDashboard {
  profile: CreatorProfile | null;
  updates: CreatorUpdate[];
  summary: CreatorSummary | null;
  links: CreatorLink[] | null;
  earnings: CreatorEarningsPage | null;
  collaborations: CreatorCollaboration[] | null;
  goodies: CreatorGoodies[] | null;
  payouts: CreatorPayout[] | null;
}

export async function getCreatorDashboard(): Promise<CreatorDashboard> {
  const response: any = await request('/api/v1/creator/dashboard', { method: 'GET', headers: jsonHeaders() });
  return response.data;
}

export async function markCreatorUpdatesRead(): Promise<void> {
  await request('/api/v1/creator/notifications/read', { method: 'POST', headers: jsonHeaders() });
}

export async function respondToCollaboration(
  id: number,
  input: { decision: 'accept' | 'decline'; shipping_address?: string }
): Promise<CreatorCollaboration> {
  const response: any = await request(`/api/v1/creator/collaborations/${id}/respond`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(input)
  });
  return response.data;
}

export async function submitCollaborationContent(
  id: number,
  input: { url: string; platform?: string; note?: string }
): Promise<CreatorCollaboration> {
  const response: any = await request(`/api/v1/creator/collaborations/${id}/submissions`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(input)
  });
  return response.data;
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
    const result = (await request('/api/v1/creator/attribution', {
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

    if (result.coupon) saveCreatorCoupon(result.coupon);

    return result;
  } catch {
    return fallback;
  }
}
