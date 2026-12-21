import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HarvestItem, SubscriptionUOM } from '../../pdp/mockSubscriptionData';
import { LatitudeBasket, PlanType } from '../types';
import { BASKET_LABELS, getDeliverySundays } from '../latitudeData';
import { formatRupees, getPlanPricing } from '../pricing';
import { Card, Label, Segmented, sans, serif } from '../ui';

interface PlanCrateStepProps {
  basket: LatitudeBasket;
  uom: SubscriptionUOM | null;
  plan: PlanType;
  onSelectVariant: (variantId: number) => void;
  onSelectPlan: (plan: PlanType) => void;
}

const Gallery: React.FC<{ images: string[]; alt: string }> = ({ images, alt }) => {
  const [active, setActive] = useState(0);
  const current = images[active] || images[0];
  return (
    <div className="flex flex-col gap-3">
      <div className="relative w-full aspect-[4/3] rounded-[16px] overflow-hidden bg-[#F4EFE6]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.img
            key={current}
            src={current}
            alt={alt}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </AnimatePresence>
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {images.slice(0, 5).map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Show image ${index + 1}`}
              className={`w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-[10px] overflow-hidden border-2 cursor-pointer transition-colors ${
                index === active ? 'border-[#132B1E]' : 'border-transparent opacity-80 hover:opacity-100'
              }`}
            >
              <img src={image} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const SwapIcon = () => (
  <svg
    width="11"
    height="11"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    aria-hidden="true"
  >
    <polyline points="17 1 21 5 17 9" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <polyline points="7 23 3 19 7 15" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </svg>
);

// One produce line: name + varieties, quiet tags, weight aligned right
const HarvestRow: React.FC<{ item: HarvestItem }> = ({ item }) => (
  <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 sm:px-5 py-3.5" style={sans}>
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-[#132B1E] text-[15px] font-semibold leading-tight">{item.title}</span>
        {item.isSwappable ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF1E8] text-[#8D4320] text-[11px] font-semibold px-2 py-0.5">
            <SwapIcon />
            {item.tag || 'Swappable'}
          </span>
        ) : (
          item.tag && (
            <span className="rounded-full bg-[#F4EFE6] text-[#556057] text-[11px] font-semibold px-2 py-0.5">
              {item.tag}
            </span>
          )
        )}
      </div>
      {item.description && (
        <p className="text-[#7A837A] text-[13px] leading-snug mt-0.5 truncate">{item.description}</p>
      )}
    </div>
    <span className="text-[#132B1E] text-[14px] font-semibold tabular-nums text-right">{item.weight}</span>
  </li>
);

// Product-page layout: gallery and harvest list on the left, sticky buy box on the right
const PlanCrateStep: React.FC<PlanCrateStepProps> = ({ basket, uom, plan, onSelectVariant, onSelectPlan }) => {
  const { price, marketPrice } = getPlanPricing(uom, plan);
  const sundays = getDeliverySundays(plan);
  const harvest = uom?.harvest_items || [];
  const images = (basket.multiple_images?.length ? basket.multiple_images : [basket.image]).filter(Boolean);
  const reviewCount = basket.ratings?.review_count || 0;

  return (
    <div className="flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_400px] gap-6 md:gap-10 items-start">
      {/* left column; on phones its children interleave with the buy box (image, buy box, harvest) */}
      <div className="contents md:flex md:flex-col md:gap-8 min-w-0">
        <div className="order-1 md:order-none w-full">
          <Gallery images={images} alt={basket.display_title} />
        </div>

        <section className="order-3 md:order-none w-full" aria-labelledby="harvest-title">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-[#ECE7DC]">
              <div>
                <h2
                  id="harvest-title"
                  className="text-[#132B1E] text-[18px] sm:text-[20px] font-semibold"
                  style={serif}
                >
                  In this portion
                </h2>
                <p className="text-[#7A837A] text-[13px] mt-0.5" style={sans}>
                  {harvest.length > 0 ? `${harvest.length} items · ${uom?.unit}` : uom?.unit}
                </p>
              </div>
            </div>

            {harvest.length > 0 ? (
              <ul className="divide-y divide-[#F1ECE2]">
                {harvest.map((item, index) => (
                  <HarvestRow key={`${item.title}-${index}`} item={item} />
                ))}
              </ul>
            ) : (
              <p className="text-[#556057] text-[14px] px-4 sm:px-5 py-4" style={sans}>
                This week&apos;s produce is confirmed after the morning harvest.
              </p>
            )}

            {/* what the Latitude step adds */}
            <div className="px-4 sm:px-5 py-3.5 bg-[#FAF7F0] border-t border-[#ECE7DC]" style={sans}>
              <div className="min-w-0">
                <p className="text-[#132B1E] text-[15px] font-semibold leading-tight">+ 2–3 global surprises</p>
                <p className="text-[#7A837A] text-[13px] leading-snug mt-0.5">From the continent you pick next</p>
              </div>
            </div>
          </Card>
        </section>
      </div>

      {/* buy box */}
      <Card className="order-2 md:order-none w-full md:sticky md:top-[96px] p-5 sm:p-6 flex flex-col gap-6">
        <div>
          <Label>{BASKET_LABELS[basket.basket_type || 'mixed']}</Label>
          <h1 className="text-[#132B1E] text-[24px] sm:text-[28px] leading-tight font-semibold mt-1" style={serif}>
            {basket.display_title}
          </h1>
          {reviewCount > 0 && (
            <p className="text-[#7A837A] text-[13px] mt-1" style={sans}>
              <span className="text-[#132B1E] font-semibold">★ {basket.ratings.average_ratings}</span> · {reviewCount}{' '}
              reviews
            </p>
          )}
          {basket.item_description && (
            <p className="text-[#556057] text-[14px] sm:text-[15px] leading-snug mt-3" style={sans}>
              {basket.item_description}
            </p>
          )}
        </div>

        <section>
          <Label className="mb-3">Portion</Label>
          <Segmented
            ariaLabel="Portion size"
            value={uom?.variant_id ?? null}
            onChange={onSelectVariant}
            options={basket.multiple_uoms.map((option) => ({
              value: option.variant_id,
              label: option.unit,
              disabled: !option.is_available
            }))}
          />
        </section>

        <section>
          <Label className="mb-3">Plan</Label>
          <Segmented
            ariaLabel="Plan"
            value={plan}
            onChange={onSelectPlan}
            options={[
              {
                value: 'monthly' as PlanType,
                label: basket.subscription_details?.title || 'Monthly Crate',
                hint: `4 Sundays · ${formatRupees(getPlanPricing(uom, 'monthly').price)}`
              },
              {
                value: 'trial' as PlanType,
                label: basket.single_trail?.title || 'Single Trial',
                hint: `1 Sunday · ${formatRupees(getPlanPricing(uom, 'trial').price)}`
              }
            ]}
          />
        </section>

        <section>
          <Label className="mb-3">Deliveries · Sundays, 6:30–10:30 AM</Label>
          <div className="flex gap-2">
            {sundays.map((date) => (
              <span
                key={date.toISOString()}
                className="flex-1 max-w-[64px] rounded-[10px] bg-[#FAF7F0] border border-[#ECE7DC] py-1.5 text-center"
                style={sans}
              >
                <span className="block text-[#132B1E] text-[15px] font-semibold leading-tight">{date.getDate()}</span>
                <span className="block text-[#7A837A] text-[11px] uppercase">
                  {date.toLocaleString('en-IN', { month: 'short' })}
                </span>
              </span>
            ))}
          </div>
        </section>

        <div className="pt-5 border-t border-[#ECE7DC]" style={sans}>
          <div>
            <span className="text-[#132B1E] text-[24px] sm:text-[28px] font-bold leading-none">
              {formatRupees(price)}
            </span>
            {marketPrice && (
              <span className="text-[#9BA39B] line-through text-[14px] ml-2">{formatRupees(marketPrice)}</span>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default PlanCrateStep;
