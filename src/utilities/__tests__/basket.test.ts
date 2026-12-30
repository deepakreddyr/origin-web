import { describe, it, expect } from 'vitest';
import {
  basketLineTotal,
  basketUnitPrice,
  basketWeightGrams,
  capacityMessage,
  clampGiftText,
  formatKg,
  giftTextLength,
  isBasketProduct,
  isBasketUom,
  mergeBasketForEdit,
  sanitizeGiftText,
  stepBasketQty,
  stepChild,
  toBasketPayload,
  validateBasketForConfirm
} from '@/utilities/basket';
import {
  basketChildren,
  basketProduct,
  basketUom,
  normalMultiUomProduct,
  screenshotPicks
} from '@/__tests__/fixtures/cart';

const CAP = 2000;
const qtyOf = (items: any[], id: number) => items.find((i) => i.id === id).cart_qty;

describe('basket detection', () => {
  it('detects by uom.basket (cart payload has no type)', () => {
    expect(isBasketProduct(basketProduct())).toBe(true);
    const { type, ...noType } = basketProduct();
    expect(isBasketProduct(noType)).toBe(true);
    // type alone (backend without basket data) is not a basket: avoids a dead-end sheet
    expect(isBasketProduct({ ...normalMultiUomProduct(), type: 'basket' })).toBe(false);
    expect(isBasketProduct({ uom: [basketUom()] })).toBe(true);
    expect(isBasketProduct(normalMultiUomProduct())).toBe(false);
    expect(isBasketProduct(null)).toBe(false);
  });

  it('a null basket or missing capacity is not a basket', () => {
    expect(isBasketUom({ basket: null })).toBe(false);
    expect(isBasketUom({ basket: { basket_items: [] } })).toBe(false);
  });
});

describe('weight and formatting', () => {
  it('matches the screenshot meter: 1.45Kg out of 2.0Kg', () => {
    expect(basketWeightGrams(screenshotPicks())).toBe(1450);
    expect(formatKg(1450)).toBe('1.45Kg');
    expect(formatKg(CAP)).toBe('2.0Kg');
    expect(formatKg(1950)).toBe('1.95Kg');
    expect(formatKg(1500)).toBe('1.5Kg');
    expect(formatKg(0)).toBe('0.0Kg');
  });

  it('capacity message uses kg', () => {
    expect(capacityMessage(2000)).toBe('Maximum Capacity for selected basket is 2Kg');
    expect(capacityMessage(2500)).toBe('Maximum Capacity for selected basket is 2.5Kg');
  });
});

describe('pricing', () => {
  it('matches the screenshot totals (₹2790 then ₹3390 with an extra onion)', () => {
    const uom = basketUom({ basket: { capacity: CAP, basket_items: screenshotPicks() } });
    expect(basketUnitPrice(uom)).toBe(95 + 600 + 200 + 500);
    expect(basketLineTotal(uom, 2)).toBe(2790);
    const more = stepChild(screenshotPicks(), 12, 'inc', CAP).items;
    expect(basketLineTotal(basketUom({ basket: { capacity: CAP, basket_items: more } }), 2)).toBe(3390);
  });

  it('basket count scales price linearly but not weight', () => {
    const items = screenshotPicks();
    const uom = basketUom({ basket: { capacity: CAP, basket_items: items } });
    expect(basketLineTotal(uom, 3)).toBe(3 * basketUnitPrice(uom));
    expect(basketWeightGrams(items)).toBe(1450);
  });

  it('parses string prices and never yields NaN', () => {
    const items: any = [
      { ...basketChildren()[0], price: '0.00', cart_qty: 1 },
      { ...basketChildren()[1], price: null, cart_qty: 1 },
      { ...basketChildren()[2], price: 'abc', cart_qty: 1 }
    ];
    expect(basketUnitPrice(basketUom({ price: '95', basket: { capacity: CAP, basket_items: items } }))).toBe(95);
  });

  it('a non-basket uom is just its own price', () => {
    expect(basketUnitPrice({ price: 120 })).toBe(120);
  });
});

describe('stepChild', () => {
  it('first + jumps to min_qty, - below min drops to 0', () => {
    const items = basketChildren().map((c) => (c.id === 13 ? { ...c, min_qty: 2, max_qty: 2 } : c));
    let r = stepChild(items, 13, 'inc', CAP);
    expect(qtyOf(r.items, 13)).toBe(2);
    r = stepChild(r.items, 13, 'dec', CAP);
    expect(qtyOf(r.items, 13)).toBe(0);
  });

  it('blocks + at max_qty', () => {
    let items = basketChildren();
    for (let i = 0; i < 3; i++) items = stepChild(items, 12, 'inc', CAP).items;
    expect(qtyOf(items, 12)).toBe(3);
    const r = stepChild(items, 12, 'inc', CAP);
    expect(r.error).toBe('max');
    expect(r.items).toBe(items);
  });

  it('blocks + that exceeds capacity and leaves state unchanged (screenshot: 1.95Kg + Kiwi)', () => {
    let items = screenshotPicks();
    items = stepChild(items, 12, 'inc', CAP).items; // onion ×3 → 1950
    expect(basketWeightGrams(items)).toBe(1950);
    const r = stepChild(items, 13, 'inc', CAP); // kiwi ×2 → 2150
    expect(r.error).toBe('capacity');
    expect(r.items).toBe(items);
    expect(basketWeightGrams(r.items)).toBe(1950);
  });

  it('allows reaching exactly the capacity', () => {
    let items = basketChildren().map((c) => (c.id === 14 ? { ...c, max_qty: 10 } : c));
    for (let i = 0; i < 8; i++) items = stepChild(items, 14, 'inc', CAP).items;
    expect(basketWeightGrams(items)).toBe(2000);
    expect(stepChild(items, 14, 'inc', CAP).error).toBe('capacity');
  });

  it('refuses unavailable or zero-stock children', () => {
    expect(stepChild(basketChildren(), 15, 'inc', CAP).error).toBe('unavailable');
  });

  it('- at 0 and unknown ids are no-ops', () => {
    const items = basketChildren();
    expect(stepChild(items, 12, 'dec', CAP).items).toBe(items);
    expect(stepChild(items, 999, 'inc', CAP).items).toBe(items);
  });

  it('does not mutate the input', () => {
    const items = basketChildren();
    stepChild(items, 12, 'inc', CAP);
    expect(qtyOf(items, 12)).toBe(0);
  });
});

describe('stepBasketQty', () => {
  it('clamps to [1, max] and defaults max to 99', () => {
    expect(stepBasketQty(1, 'dec', 5)).toBe(1);
    expect(stepBasketQty(5, 'inc', 5)).toBe(5);
    expect(stepBasketQty(2, 'inc', 5)).toBe(3);
    expect(stepBasketQty(98, 'inc', 0)).toBe(99);
  });
});

describe('mergeBasketForEdit', () => {
  it('overlays cart quantities on the full fillable list and hides unpickable items', () => {
    const picked = screenshotPicks().filter((c) => c.cart_qty > 0);
    const { items, stale } = mergeBasketForEdit(basketChildren(), picked);
    expect(stale).toBe(false);
    expect(items.map((i) => i.id)).toEqual([12, 13, 14]);
    expect(items.map((i) => i.cart_qty)).toEqual([2, 1, 1]);
  });

  it('flags stale when a picked child was removed or went out of stock', () => {
    const fresh = basketChildren().filter((c) => c.id !== 13);
    const { items, stale } = mergeBasketForEdit(fresh, [{ ...basketChildren()[1], cart_qty: 1 }]);
    expect(stale).toBe(true);
    expect(items.find((i) => i.id === 13)).toBeUndefined();
  });

  it('clamps to a reduced max_qty and flags stale', () => {
    const fresh = basketChildren().map((c) => (c.id === 12 ? { ...c, max_qty: 1 } : c));
    const { items, stale } = mergeBasketForEdit(fresh, [{ ...basketChildren()[0], cart_qty: 3 }]);
    expect(qtyOf(items, 12)).toBe(1);
    expect(stale).toBe(true);
  });
});

describe('validateBasketForConfirm', () => {
  it('requires at least one picked child', () => {
    const r = validateBasketForConfirm(basketChildren(), CAP);
    expect(r.valid).toBe(false);
  });

  it('rejects below min, above max, and over capacity', () => {
    const base = basketChildren();
    expect(validateBasketForConfirm([{ ...base[0], min_qty: 2, cart_qty: 1 }], CAP).valid).toBe(false);
    expect(validateBasketForConfirm([{ ...base[0], cart_qty: 4 }], CAP).valid).toBe(false);
    const over = validateBasketForConfirm(
      [
        { ...base[0], cart_qty: 3 },
        { ...base[2], cart_qty: 3 }
      ],
      CAP
    );
    expect(over).toEqual({ valid: false, message: 'Maximum Capacity for selected basket is 2Kg' });
  });

  it('accepts the screenshot basket', () => {
    expect(validateBasketForConfirm(screenshotPicks(), CAP)).toEqual({ valid: true });
  });
});

describe('payload and gift text', () => {
  it('toBasketPayload keeps only picked children with id and cart_qty', () => {
    expect(toBasketPayload(screenshotPicks())).toEqual([
      { id: 12, cart_qty: 2 },
      { id: 13, cart_qty: 1 },
      { id: 14, cart_qty: 1 }
    ]);
    expect(toBasketPayload(undefined)).toEqual([]);
  });

  it('caps gift text at 100 code points and nulls blank text', () => {
    expect(clampGiftText('a'.repeat(101))).toHaveLength(100);
    expect(sanitizeGiftText('   ')).toBeNull();
    expect(sanitizeGiftText(null)).toBeNull();
    expect(sanitizeGiftText('  this is a gift ')).toBe('this is a gift');
    expect(giftTextLength('🎁🎁')).toBe(2);
    expect(giftTextLength(clampGiftText('🎁'.repeat(150)))).toBe(100);
  });
});
