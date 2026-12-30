import React from 'react';
import { vi } from 'vitest';

// Shared module mocks for component tests. Import this file before the component under test.
export const apiMocks = {
  get: vi.fn(),
  send: vi.fn()
};

export const routerMocks = { push: vi.fn() };

vi.mock('next/router', () => ({
  useRouter: () => ({ pathname: '/', asPath: '/', query: {}, push: routerMocks.push })
}));

vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: (props: any) =>
    React.createElement('img', {
      src: typeof props.src === 'string' ? props.src : '',
      alt: props.alt,
      onError: props.onError
    })
}));

vi.mock('@/utilities/hooks/useGetDataFromApi', () => ({
  useGetDataFromApi: () => apiMocks.get
}));

vi.mock('@/utilities/hooks/useSendDataToApi', () => ({
  useSendDataToApi: () => apiMocks.send
}));

vi.mock('@/utilities/analytics', () => ({ trackEvent: vi.fn() }));
