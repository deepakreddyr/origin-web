import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useDispatch } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { setSubscriptionBoxItem } from '@/store/slice/SubscriptionBoxCartSlice';
import { selectContinent, selectPlan, selectVariant } from '@/store/slice/LatitudeSlice';
import { setLoginDetails } from '@/store/slice/loginSlice';
import { setCartTabType } from '@/store/slice/CartSlice';
import { TabTypeConstant } from '@/components/Login/constants/tabTypeContent';
import { useLatitudeData, useLatitudeSelection, useSaveLatitudeSelection } from './useLatitudeData';
import { BASKET_LABELS } from './latitudeData';
import { formatRupees } from './pricing';
import { Button, sans, serif } from './ui';
import JourneyHeader from './JourneyHeader';
import PlanCrateStep from './steps/PlanCrateStep';
import HiddenHarvestStep from './steps/HiddenHarvestStep';

const queryValue = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) || '';

/**
 * Plan page for one basket (?basket=<item id>, opened from the /subscriptionbox listing):
 * step 1 Plan (size, plan, what's inside), step 2 Hidden harvest (continent of the free surprises), then the existing cart.
 */
const LatitudeJourney: React.FC = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const basketId = Number(queryValue(router.query.basket)) || null;
  useLatitudeData(basketId);
  useSaveLatitudeSelection();
  const { basket, continents, status, uom, continent, plan, pricing } = useLatitudeSelection();
  // forward steps we pushed, so in-page Back can pop history instead of stacking it
  const pushedSteps = useRef(0);

  const isCurrentBasket = basket !== null && basket.id === basketId;
  const maxReachable = !isCurrentBasket || !uom ? 1 : 2;
  const step = Math.min(Math.max(Number(queryValue(router.query.step)) || 1, 1), maxReachable);

  // No basket in the URL: this page is always opened from the listing
  useEffect(() => {
    if (router.isReady && !basketId) router.replace('/subscriptionbox');
  }, [router, basketId]);

  // Deep links (?size=&plan=) seed the selection once, then leave only basket + step in the URL
  useEffect(() => {
    if (status !== 'ready' || !router.isReady) return;
    const { size, plan: planQuery, step: stepQuery } = router.query;
    if (!size && !planQuery) return;
    if (size) dispatch(selectVariant(Number(queryValue(size))));
    if (planQuery) dispatch(selectPlan(queryValue(planQuery) === 'trial' ? 'trial' : 'monthly'));
    router.replace(
      { pathname: router.pathname, query: { basket: basketId, ...(stepQuery ? { step: queryValue(stepQuery) } : {}) } },
      undefined,
      { shallow: true, scroll: false }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, router.isReady]);

  const goToStep = (target: number) => {
    if (target > step) pushedSteps.current += 1;
    const navigate = target > step ? router.push : router.replace;
    navigate({ pathname: router.pathname, query: { basket: basketId, step: target } }, undefined, {
      shallow: true,
      scroll: false
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    if (step === 1) {
      router.push('/subscriptionbox');
    } else if (pushedSteps.current > 0) {
      pushedSteps.current -= 1;
      router.back();
    } else {
      goToStep(step - 1);
    }
  };

  const handleSubscribe = () => {
    if (!basket || !uom || !continent || !pricing) return;
    dispatch(
      setSubscriptionBoxItem({
        id: basket.id,
        item_code: basket.item_code,
        name: basket.display_title || basket.name,
        image: basket.image,
        variant_id: uom.variant_id,
        uom_id: uom.uom_id,
        unit: uom.unit,
        weight: uom.weight,
        plan_type: plan,
        plan_title:
          plan === 'monthly'
            ? basket.subscription_details?.title || 'Monthly Crate'
            : basket.single_trail?.title || 'Single Trial',
        price: pricing.price,
        single_price: uom.single_price ?? pricing.price,
        per_delivery: pricing.perDelivery,
        quantity: 1,
        harvest_items: uom.harvest_items || [],
        basket_type: basket.basket_type,
        continent_id: continent.id,
        continent_name: continent.name,
        continent_accent: continent.accent_color
      })
    );
    dispatch(setLoginDetails({ isSidebarOpen: true, tabType: TabTypeConstant.CART }));
    dispatch(setCartTabType(TabTypeConstant.CART_MAIN));
  };

  if (status === 'error' || (status === 'ready' && (!basket || continents.length === 0))) {
    return (
      <div className="max-w-[480px] mx-auto px-4 py-20 text-center" style={sans}>
        <p className="text-[#132B1E] text-[24px] font-semibold mb-2" style={serif}>
          Not available right now
        </p>
        <p className="text-[#556057] text-[15px] mb-6">Please check back shortly.</p>
        <Button variant="secondary" onClick={() => router.push('/subscriptionbox')}>
          Back to subscription box
        </Button>
      </div>
    );
  }

  if (!isCurrentBasket || status !== 'ready') {
    return (
      <div className="max-w-[1080px] mx-auto px-4 sm:px-6 py-6 animate-pulse" aria-busy="true">
        <div className="h-10 w-40 bg-[#EFEBE2] rounded-full mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_400px] gap-6 md:gap-10">
          <div className="aspect-[4/3] bg-[#EFEBE2] rounded-[16px]" />
          <div className="h-[420px] bg-[#EFEBE2] rounded-[16px]" />
        </div>
      </div>
    );
  }

  const summary = [
    BASKET_LABELS[basket.basket_type || 'mixed'],
    uom?.unit,
    step === 2 && continent && `Hidden harvest: ${continent.name} (free)`
  ]
    .filter(Boolean)
    .join(' · ');

  const primary =
    step === 1
      ? { label: 'Continue', disabled: !uom, onClick: () => goToStep(2), variant: 'primary' as const }
      : {
          label: continent ? 'Subscribe' : 'Pick a continent',
          disabled: !continent,
          onClick: handleSubscribe,
          variant: 'cta' as const
        };

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-6 pb-28 md:pb-16">
      <JourneyHeader step={step} maxReachable={maxReachable} onBack={handleBack} onStepClick={goToStep} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.section
          key={step}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {step === 1 && (
            <PlanCrateStep
              basket={basket}
              uom={uom}
              plan={plan}
              onSelectVariant={(id) => dispatch(selectVariant(id))}
              onSelectPlan={(value) => dispatch(selectPlan(value))}
            />
          )}
          {step === 2 && (
            <HiddenHarvestStep
              continents={continents}
              selected={continent}
              onSelect={(item) => dispatch(selectContinent(item.slug))}
            />
          )}
        </motion.section>
      </AnimatePresence>

      {/* Summary + next action: fixed on phones and tablets, inline on desktop */}
      <div className="fixed md:static inset-x-0 bottom-0 z-30 bg-white/95 md:bg-transparent backdrop-blur md:backdrop-blur-none border-t border-[#ECE7DC] md:border-0 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] md:p-0 md:mt-10">
        <div className="max-w-[1080px] mx-auto flex items-center justify-between gap-4">
          <div className="min-w-0" style={sans}>
            <p className="text-[#7A837A] text-[13px] truncate">{summary}</p>
            {pricing && (
              <p className="text-[#132B1E] text-[16px] font-bold leading-tight">{formatRupees(pricing.price)}</p>
            )}
          </div>
          <Button
            variant={primary.variant}
            disabled={primary.disabled}
            onClick={primary.onClick}
            className="shrink-0 min-w-[140px]"
          >
            {primary.label}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default LatitudeJourney;
