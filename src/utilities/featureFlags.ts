// Features whose backend is not live yet. Off unless explicitly enabled at build time, e.g.
// NEXT_PUBLIC_ENABLE_SUBSCRIPTION_BOX=true / NEXT_PUBLIC_ENABLE_CREATORS=true in the environment.
export const featureFlags = {
  subscriptionBox: process.env.NEXT_PUBLIC_ENABLE_SUBSCRIPTION_BOX === 'true',
  creators: process.env.NEXT_PUBLIC_ENABLE_CREATORS === 'true'
};

const SUBSCRIPTION_BOX_PREFIXES = ['/subscriptionbox'];
// /ref/{code} is the creator link landing page
const CREATOR_PREFIXES = ['/creators', '/ref'];

const matchesPrefix = (pathname: string, prefixes: string[]) =>
  prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

/** True when the path belongs to a feature that is switched off. */
export const isRouteDisabled = (pathname: string, flags = featureFlags): boolean =>
  (!flags.subscriptionBox && matchesPrefix(pathname, SUBSCRIPTION_BOX_PREFIXES)) ||
  (!flags.creators && matchesPrefix(pathname, CREATOR_PREFIXES));
