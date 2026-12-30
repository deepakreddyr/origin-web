// Pure basket (gift hamper) rules shared by the cart slice, payload builder and basket sheet.
// Mirrors the backend rules in madras-mandi-laravel ValidateBasketSelection /
// CalculateBasketItemsPriceForOrder so the web UI rejects what the server would reject.

export interface BasketItem {
  id: number;
  parent_id?: number;
  child_id?: number;
  name: string;
  image?: string;
  uom: string;
  price: string | number; // API sends decimal strings, e.g. "300.00"
  min_qty: number;
  max_qty: number;
  cart_qty: number;
  uom_conversion_in_grams: number;
  is_available?: boolean;
  has_gst?: boolean;
  gst_percentage?: number | null;
}

export interface BasketData {
  capacity: number; // grams, per single basket
  basket_items: BasketItem[];
}

export type BasketStepError = 'max' | 'capacity' | 'unavailable';

export const GIFT_TEXT_MAX_LENGTH = 100;

const num = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export const isBasketUom = (uom: any): boolean => !!uom && !!uom.basket && typeof uom.basket.capacity === 'number';

/**
 * A product is treated as a basket only when a variant carries basket data. `type: 'basket'` alone is
 * not enough: without the fillables the sheet would be a dead end (e.g. a backend that is not on the
 * basket release yet), so such products fall back to the normal add-to-cart flow.
 */
export const isBasketProduct = (product: any): boolean => {
  if (!product) return false;
  const uoms = product.multiple_uoms || product.uoms || product.uom || [];
  return Array.isArray(uoms) && uoms.some(isBasketUom);
};

/** Children a customer may pick: available with stock headroom. */
export const isPickable = (item: BasketItem): boolean => item.is_available !== false && num(item.max_qty) > 0;

/** Weight of ONE basket in grams. Basket count does not scale it; every basket holds the same items. */
export const basketWeightGrams = (items: BasketItem[] = []): number =>
  items.reduce((sum, item) => sum + num(item.cart_qty) * num(item.uom_conversion_in_grams), 0);

/** 1450 → "1.45Kg", 2000 → "2.0Kg", 0 → "0.0Kg" */
export const formatKg = (grams: number): string => {
  const kg = num(grams) / 1000;
  const fixed = kg.toFixed(2);
  return `${fixed.endsWith('0') ? kg.toFixed(1) : fixed}Kg`;
};

/** Price of the picked children for ONE basket. */
export const basketChildrenPrice = (items: BasketItem[] = []): number =>
  items.reduce((sum, item) => sum + num(item.price) * num(item.cart_qty), 0);

/** Price of ONE basket = basket's own price + picked children. */
export const basketUnitPrice = (uom: any): number =>
  num(uom?.price) + (isBasketUom(uom) ? basketChildrenPrice(uom.basket.basket_items) : 0);

/** qty × (basket price + Σ child.price × cart_qty) — matches the server's line subtotal. */
export const basketLineTotal = (uom: any, qty: number = uom?.cart_quantity): number => num(qty) * basketUnitPrice(uom);

/**
 * Apply one +/- tap on a child item. Returns the new list (unchanged on error).
 * - first "+" jumps 0 → min_qty
 * - "-" below min_qty drops to 0
 * - "+" blocked at max_qty or when the basket would exceed capacity
 */
export const stepChild = (
  items: BasketItem[],
  id: number,
  dir: 'inc' | 'dec',
  capacityGrams: number
): { items: BasketItem[]; error?: BasketStepError } => {
  const target = items.find((item) => item.id === id);
  if (!target) return { items };

  const current = num(target.cart_qty);
  const min = Math.max(1, num(target.min_qty));
  let next: number;

  if (dir === 'inc') {
    if (!isPickable(target)) return { items, error: 'unavailable' };
    next = current === 0 ? min : current + 1;
    if (next > num(target.max_qty)) return { items, error: 'max' };
    const otherWeight = basketWeightGrams(items.filter((item) => item.id !== id));
    if (otherWeight + next * num(target.uom_conversion_in_grams) > num(capacityGrams)) {
      return { items, error: 'capacity' };
    }
  } else {
    if (current === 0) return { items };
    next = current - 1 < min ? 0 : current - 1;
  }

  return { items: items.map((item) => (item.id === id ? { ...item, cart_qty: next } : item)) };
};

/** Clamp basket count to [1, max]. */
export const stepBasketQty = (qty: number, dir: 'inc' | 'dec', max: number): number => {
  const upper = num(max) > 0 ? num(max) : 99;
  const next = dir === 'inc' ? qty + 1 : qty - 1;
  return Math.min(upper, Math.max(1, next));
};

/**
 * Build the editable list for the sheet: every fillable from product detail, with the
 * quantities already in the cart overlaid. Quantities are clamped to current max_qty and
 * picks that no longer exist / are no longer pickable are dropped and flagged as stale.
 */
export const mergeBasketForEdit = (
  allFillables: BasketItem[] = [],
  cartPicked: BasketItem[] = []
): { items: BasketItem[]; stale: boolean } => {
  let stale = false;
  const byId = new Map(allFillables.map((item) => [item.id, item]));

  cartPicked.forEach((picked) => {
    const fresh = byId.get(picked.id);
    if (num(picked.cart_qty) > 0 && (!fresh || !isPickable(fresh))) stale = true;
  });

  const items = allFillables.filter(isPickable).map((item) => {
    const picked = cartPicked.find((p) => p.id === item.id);
    let qty = picked ? num(picked.cart_qty) : 0;
    if (qty > num(item.max_qty)) {
      qty = num(item.max_qty);
      stale = true;
    }
    if (qty > 0 && qty < num(item.min_qty)) {
      qty = num(item.min_qty);
      stale = true;
    }
    return { ...item, cart_qty: qty };
  });

  return { items, stale };
};

/** Client-side mirror of ValidateBasketSelection for the CONFIRM action. */
export const validateBasketForConfirm = (
  items: BasketItem[],
  capacityGrams: number
): { valid: true } | { valid: false; message: string } => {
  const picked = items.filter((item) => num(item.cart_qty) > 0);
  if (picked.length === 0) return { valid: false, message: 'Please add at least one item to your basket' };

  for (const item of picked) {
    if (item.cart_qty < num(item.min_qty)) {
      return { valid: false, message: `Minimum quantity for ${item.name} is ${item.min_qty}` };
    }
    if (item.cart_qty > num(item.max_qty)) {
      return { valid: false, message: `Maximum quantity of ${item.max_qty} reached for ${item.name}` };
    }
  }

  if (basketWeightGrams(picked) > num(capacityGrams)) {
    return { valid: false, message: capacityMessage(capacityGrams) };
  }
  return { valid: true };
};

export const capacityMessage = (capacityGrams: number) =>
  `Maximum Capacity for selected basket is ${num(capacityGrams) / 1000}Kg`;

/** Children for the cart / order API: only picked ones, only the fields the server reads. */
export const toBasketPayload = (items: BasketItem[] = []): { id: number; cart_qty: number }[] =>
  items.filter((item) => num(item.cart_qty) > 0).map((item) => ({ id: item.id, cart_qty: num(item.cart_qty) }));

/** Count characters by code point so emoji count as one. */
export const giftTextLength = (text: string = ''): number => Array.from(text).length;

export const clampGiftText = (text: string = ''): string => Array.from(text).slice(0, GIFT_TEXT_MAX_LENGTH).join('');

export const sanitizeGiftText = (text?: string | null): string | null => {
  const trimmed = clampGiftText((text || '').trim()).trim();
  return trimmed.length > 0 ? trimmed : null;
};
