import { useEffect, useLayoutEffect, useState } from 'react';
import { getAddressAndStoreId } from '@/utilities/utils';

// Pages are server-rendered with the public, default-store API response (for SEO and visitors without a
// store). A visitor who has picked a store gets different data from their own API call, so for them the
// server data must never be shown: they see a loader until their response arrives.

export const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** Class set on <html> before first paint (see _document) when the visitor has a store selected. */
export const HAS_STORE_CLASS = 'mm-has-store';

/** Inline script for _document: hides server-seeded content before React loads for visitors with a store. */
// Same rule as resolveStoreId (utilities/storeId): the bare `store-id` key only counts when logged in.
export const HAS_STORE_SCRIPT = `try{var a=localStorage.getItem('selected_address'),s=localStorage.getItem('store-id'),t=localStorage.getItem('user_token'),id=null;if(a){id=JSON.parse(a).store_id}if(!id&&t&&s&&s!=='null'){id=s}if(id){document.documentElement.classList.add('${HAS_STORE_CLASS}')}}catch(e){}`;

export const HAS_STORE_STYLE = `.${HAS_STORE_CLASS} [data-store-seeded]{visibility:hidden}`;

export const visitorHasStore = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return !!getAddressAndStoreId()?.store_id;
  } catch {
    return false;
  }
};

/**
 * Whether the server-rendered seed may be shown. Always true on the server and on the first client render
 * (so hydration matches), then false before paint when the visitor has a store selected.
 */
export const useServerSeedAllowed = (): boolean => {
  const [allowed, setAllowed] = useState(true);
  useIsomorphicLayoutEffect(() => {
    if (visitorHasStore()) setAllowed(false);
  }, []);
  return allowed;
};

/** The seed when it may be shown, otherwise null. */
export const useServerSeed = <T>(seed: T | null | undefined): T | null => {
  const allowed = useServerSeedAllowed();
  return allowed ? (seed ?? null) : null;
};

/** Props for the element wrapping seeded content, so the pre-paint guard can hide it. */
export const seededAttr = (isSeeded: boolean) => (isSeeded ? { 'data-store-seeded': '' } : {});
