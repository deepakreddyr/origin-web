import { describe, it, expect, vi } from 'vitest';
import { resolveStoreId } from '@/utilities/storeId';
import { getAddressAndStoreId } from '@/utilities/utils';

describe('resolveStoreId', () => {
  it('skip login, no address, leftover store-id: no store', () => {
    localStorage.setItem('store-id', '7');
    expect(resolveStoreId()).toBeNull();
    expect(getAddressAndStoreId()).toBeNull();
  });

  it('skip login with a selected address: uses the address store', () => {
    localStorage.setItem('selected_address', JSON.stringify({ store_id: 3, latitude: 1, longitude: 2 }));
    localStorage.setItem('store-id', '7');
    expect(resolveStoreId()).toBe('3');
  });

  it('logged in without an address (registration): falls back to the store-id key', () => {
    localStorage.setItem('user_token', 'tok');
    localStorage.setItem('store-id', '"7"');
    expect(resolveStoreId()).toBe('7');
    expect(getAddressAndStoreId()).toEqual({ store_id: '7' });
  });

  it('ignores null-ish values and unreadable addresses', () => {
    localStorage.setItem('user_token', 'tok');
    localStorage.setItem('store-id', 'null');
    expect(resolveStoreId()).toBeNull();
    localStorage.setItem('selected_address', '{bad json');
    expect(resolveStoreId()).toBeNull();
  });
});

describe('request headers', () => {
  it('axiosFetch sends no store-id for a logged-out visitor without an address', async () => {
    vi.resetModules();
    const axios = vi.fn().mockResolvedValue({ status: 200, data: {} });
    vi.doMock('axios', () => ({ default: axios }));
    const { axiosFetch } = await import('@/utilities/hooks/useAxiosFetch');
    localStorage.setItem('store-id', '7');
    await axiosFetch('https://api.example/x', undefined, 'GET', {});
    expect(axios.mock.calls[0][0].headers).not.toHaveProperty('store-id');

    localStorage.setItem('selected_address', JSON.stringify({ store_id: 3, latitude: 1, longitude: 2 }));
    await axiosFetch('https://api.example/x', undefined, 'GET', {});
    expect(axios.mock.calls[1][0].headers['store-id']).toBe('3');
    vi.doUnmock('axios');
  });

  it('request() sends no store-id for a logged-out visitor without an address', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const { request } = await import('@/utilities/request');
    localStorage.setItem('store-id', '7');
    await request('https://api.example/y', { method: 'GET', headers: {} });
    expect(fetchMock.mock.calls[0][1].headers).not.toHaveProperty('store-id');
    vi.unstubAllGlobals();
  });
});
