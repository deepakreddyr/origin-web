// @vitest-environment node
import { describe, it, expect, vi, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { isRouteDisabled } from '@/utilities/featureFlags';

const OFF = { subscriptionBox: false, creators: false };
const ON = { subscriptionBox: true, creators: true };

describe('isRouteDisabled', () => {
  it('blocks subscription box and creator routes when the flags are off', () => {
    for (const path of [
      '/subscriptionbox',
      '/subscriptionbox/build',
      '/subscriptionbox/pdp',
      '/subscriptionbox/12',
      '/creators',
      '/creators/dashboard',
      '/ref/ASHA'
    ]) {
      expect(isRouteDisabled(path, OFF)).toBe(true);
    }
  });

  it('leaves every other route alone, including /subscription and lookalike paths', () => {
    for (const path of [
      '/',
      '/shop',
      '/subscription',
      '/subscriptions',
      '/creatorsclub',
      '/refund-policy',
      '/grapefruit/246'
    ]) {
      expect(isRouteDisabled(path, OFF)).toBe(false);
    }
  });

  it('allows the routes again when the flags are on', () => {
    expect(isRouteDisabled('/subscriptionbox/build', ON)).toBe(false);
    expect(isRouteDisabled('/creators/dashboard', ON)).toBe(false);
    expect(isRouteDisabled('/ref/ASHA', ON)).toBe(false);
  });
});

describe('middleware', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  const run = async (url: string) => {
    const { middleware } = await import('@/middleware');
    return middleware(new NextRequest(new URL(url)));
  };

  it('redirects disabled routes to the homepage by default (flags unset)', async () => {
    const res = await run('https://originfresh.in/subscriptionbox/build?basket=3');
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('https://originfresh.in/');
    expect((await run('https://originfresh.in/creators/dashboard')).headers.get('location')).toBe(
      'https://originfresh.in/'
    );
    expect((await run('https://originfresh.in/ref/ASHA?link_id=x')).status).toBe(307);
  });

  it('lets requests through when the features are enabled', async () => {
    vi.stubEnv('NEXT_PUBLIC_ENABLE_SUBSCRIPTION_BOX', 'true');
    vi.stubEnv('NEXT_PUBLIC_ENABLE_CREATORS', 'true');
    const res = await run('https://originfresh.in/subscriptionbox');
    expect(res.headers.get('location')).toBeNull();
    expect(res.headers.get('x-middleware-next')).toBe('1');
  });
});
