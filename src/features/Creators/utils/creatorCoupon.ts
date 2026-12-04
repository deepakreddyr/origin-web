import type { CreatorCoupon } from '../services/creatorApi';

// A coupon that came with a creator link, offered (and auto-applied once) in the cart.
// It is only a convenience: the backend validates the coupon and credits the creator itself.
const COUPON_KEY = 'origin_creator_coupon';
const TRIED_KEY = 'origin_creator_coupon_tried';
const KEEP_DAYS = 30;

export function saveCreatorCoupon(coupon: CreatorCoupon) {
  try {
    localStorage.setItem(COUPON_KEY, JSON.stringify({ coupon, savedAt: Date.now() }));
    sessionStorage.removeItem(TRIED_KEY);
  } catch {}
}

export function getCreatorCoupon(): CreatorCoupon | null {
  try {
    const stored = JSON.parse(localStorage.getItem(COUPON_KEY) || 'null');
    if (!stored?.coupon) return null;

    if (Date.now() - stored.savedAt > KEEP_DAYS * 24 * 60 * 60 * 1000) {
      localStorage.removeItem(COUPON_KEY);
      return null;
    }
    return stored.coupon;
  } catch {
    return null;
  }
}

/**
 * Auto-apply happens once per browser session, so removing the coupon in the cart sticks.
 */
export function shouldAutoApplyCreatorCoupon(code: string): boolean {
  try {
    if (sessionStorage.getItem(TRIED_KEY) === code) return false;
    sessionStorage.setItem(TRIED_KEY, code);
    return true;
  } catch {
    return false;
  }
}
