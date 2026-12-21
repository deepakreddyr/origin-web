import { SubscriptionItemData } from '../pdp/mockSubscriptionData';

export type BasketType = 'fruit' | 'vegetable' | 'mixed';

export type PlanType = 'monthly' | 'trial';

export interface ContinentTeaser {
  title: string;
  origin_country: string | null;
  partner_brand: string | null;
  image: string | null;
  is_mystery: boolean;
}

export interface Continent {
  id: number;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  image: string | null;
  accent_color: string;
  teasers: ContinentTeaser[];
}

// A subscription box item in the journey (one per basket: Fruit / Vegetable / Fruit & Veg)
export interface LatitudeBasket extends SubscriptionItemData {
  basket_type: BasketType | null;
}

export const JOURNEY_STEPS = ['Plan', 'Hidden harvest'] as const;
