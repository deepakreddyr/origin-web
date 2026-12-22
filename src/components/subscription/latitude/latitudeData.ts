import { getAddressAndStoreId } from '@/utilities/utils';
import { BasketType } from './types';

export interface GeoPoint {
  lat: number;
  lng: number;
}

// Where crates land when the visitor hasn't picked a location yet (the store city)
export const DEFAULT_HOME: GeoPoint = { lat: 12.97, lng: 77.59 };

// The visitor's location from the skip-login location popup or their saved address
export const getHomePoint = (): GeoPoint => {
  const address = getAddressAndStoreId();
  const lat = Number(address?.latitude);
  const lng = Number(address?.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0 ? { lat, lng } : DEFAULT_HOME;
};

// Point the globe turns to for each continent, keyed by the backend continent slug
export const CONTINENT_CENTRES: Record<string, GeoPoint> = {
  asia: { lat: 32, lng: 95 },
  europe: { lat: 50, lng: 14 },
  'north-america': { lat: 42, lng: -100 },
  'south-america': { lat: -15, lng: -60 }
};

export const BASKET_LABELS: Record<BasketType, string> = {
  fruit: 'Fruit',
  vegetable: 'Vegetable',
  mixed: 'Fruit & Vegetable'
};

export const resolveBasketType = (basketType: string | null | undefined, name: string): BasketType => {
  if (basketType === 'fruit' || basketType === 'vegetable' || basketType === 'mixed') {
    return basketType;
  }
  // items configured before basket_type existed: infer from the name
  const lower = name.toLowerCase();
  const hasFruit = lower.includes('fruit');
  const hasVeg = lower.includes('veg');
  if (hasFruit && !hasVeg) return 'fruit';
  if (hasVeg && !hasFruit) return 'vegetable';
  return 'mixed';
};

// Sundays covered by a plan, starting from the first delivery date (d-m-Y from web-subscription-checkout)
export const getDeliverySundays = (plan: 'monthly' | 'trial', firstDelivery?: string | null): Date[] => {
  let start: Date;
  if (firstDelivery && /^\d{2}-\d{2}-\d{4}$/.test(firstDelivery)) {
    const [d, m, y] = firstDelivery.split('-').map(Number);
    start = new Date(y, m - 1, d);
  } else {
    // mirror WebSubscriptionCheckoutResponse: order by Saturday 4 PM for the coming Sunday
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() + ((6 - now.getDay() + 7) % 7));
    cutoff.setHours(16, 0, 0, 0);
    start = new Date(cutoff);
    start.setHours(0, 0, 0, 0);
    start.setDate(cutoff.getDate() + (now <= cutoff ? 1 : 8));
  }
  const count = plan === 'monthly' ? 4 : 1;
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i * 7);
    return date;
  });
};
