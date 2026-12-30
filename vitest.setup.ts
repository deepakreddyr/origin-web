import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  // node-environment test files (e.g. middleware) have no localStorage
  if (typeof localStorage !== 'undefined') localStorage.clear();
});
