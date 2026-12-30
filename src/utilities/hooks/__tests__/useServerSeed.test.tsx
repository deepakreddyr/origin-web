import { describe, it, expect, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { HAS_STORE_CLASS, HAS_STORE_SCRIPT, useServerSeed, visitorHasStore } from '@/utilities/hooks/useServerSeed';

const runGuard = () => new Function(HAS_STORE_SCRIPT)();

afterEach(() => document.documentElement.classList.remove(HAS_STORE_CLASS));

describe('useServerSeed', () => {
  it('keeps the server seed for visitors without a store (crawlers, first-time visitors)', () => {
    const { result } = renderHook(() => useServerSeed(['default-store']));
    expect(result.current).toEqual(['default-store']);
  });

  it('drops the seed for visitors with a selected store', () => {
    localStorage.setItem('selected_address', JSON.stringify({ store_id: 7 }));
    expect(visitorHasStore()).toBe(true);
    const { result } = renderHook(() => useServerSeed(['default-store']));
    expect(result.current).toBeNull();
  });

  it('also treats a bare store-id as a selected store', () => {
    localStorage.setItem('store-id', '7');
    const { result } = renderHook(() => useServerSeed(['default-store']));
    expect(result.current).toBeNull();
  });

  it('ignores a "null" store-id', () => {
    localStorage.setItem('store-id', 'null');
    expect(visitorHasStore()).toBe(false);
  });
});

describe('pre-paint guard script', () => {
  it('marks <html> when the visitor has a store', () => {
    localStorage.setItem('selected_address', JSON.stringify({ store_id: 7 }));
    runGuard();
    expect(document.documentElement.classList.contains(HAS_STORE_CLASS)).toBe(true);
  });

  it('leaves <html> alone without a store, and survives bad JSON', () => {
    runGuard();
    expect(document.documentElement.classList.contains(HAS_STORE_CLASS)).toBe(false);
    localStorage.setItem('selected_address', '{not json');
    expect(runGuard).not.toThrow();
  });
});
