// `subscription` block of GET v3/user/orders/{id} for subscription box orders and their Sunday sub-orders
export interface SubscriptionDelivery {
  delivery_no: number;
  date: string | null;
  order_id: number | null;
  order_code: string | null;
  status: string; // the sub-order's latest status, or 'Scheduled' before the sub-orders exist
  is_live: boolean;
  has_tracking: boolean;
  rider_name: string | null;
  delivered_at: string | null;
}

// a free surprise of the continent's hidden harvest
export interface HiddenHarvestTeaser {
  title: string | null;
  origin_country: string | null;
  partner_brand: string | null;
  image: string | null;
  is_mystery: boolean;
}

export interface SubscriptionInfo {
  role: 'parent' | 'delivery';
  parent_order_id: number;
  parent_order_code: string | null;
  plan_type: 'monthly_crate' | 'single_trial';
  continent: { name: string; accent_color: string | null; teasers: HiddenHarvestTeaser[] } | null;
  total_deliveries: number;
  delivered_count: number;
  next_delivery_date: string | null;
  current_delivery_no: number | null;
  deliveries: SubscriptionDelivery[];
}

// `subscription_summary` on GET v4/user/orders rows
export interface SubscriptionListSummary {
  delivered_count: number;
  total_deliveries: number;
  next_delivery_date: string | null;
  plan_type: 'monthly_crate' | 'single_trial';
}

// same colour rules as the orders list status pill
export const statusPillClass = (status: string) => {
  const value = status.toLowerCase();
  if (value.includes('cancel') || value.includes('reject') || value.includes('not')) {
    return 'bg-[#FFEBEB] text-[#C70000] border border-[#FFD6D6]';
  }
  if (value.includes('deliver') || value.includes('accept')) {
    return 'bg-[#DCF3E8] text-[#25874D] border border-[#B4E0D4]';
  }
  if (value === 'scheduled') {
    return 'bg-[#F2EEE4] text-[#231F2099] border border-[#E8E2D4]';
  }
  return 'bg-[#FFF9E6] text-[#B8860B] border border-[#FFE4B5]';
};

export const formatSunday = (date: string | null, withWeekday = true) => {
  if (!date) return '—';
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    ...(withWeekday ? { weekday: 'short' } : {}),
    day: 'numeric',
    month: 'short'
  });
};
