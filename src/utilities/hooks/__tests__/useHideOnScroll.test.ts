import { describe, it, expect } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useHideOnScroll } from '@/utilities/hooks/useHideOnScroll';

const scrollTo = (y: number) =>
  act(() => {
    Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
    window.dispatchEvent(new Event('scroll'));
  });

describe('useHideOnScroll', () => {
  it('hides on scroll down and shows again on scroll up', () => {
    scrollTo(0);
    const { result } = renderHook(() => useHideOnScroll());
    scrollTo(300);
    expect(result.current).toBe(true);
    scrollTo(250);
    expect(result.current).toBe(false);
  });

  it('stays visible near the top of the page and ignores tiny jitters', () => {
    scrollTo(0);
    const { result } = renderHook(() => useHideOnScroll());
    scrollTo(60);
    expect(result.current).toBe(false);
    scrollTo(300);
    scrollTo(297);
    expect(result.current).toBe(true);
  });

  it('never hides when disabled', () => {
    scrollTo(0);
    const { result } = renderHook(() => useHideOnScroll(false));
    scrollTo(500);
    expect(result.current).toBe(false);
  });
});
