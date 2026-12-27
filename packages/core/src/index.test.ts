import { expect, it } from 'vitest';
import { CORE_PACKAGE } from './index';

it('imports without a DOM', () => {
  expect(typeof window).toBe('undefined');
  expect(CORE_PACKAGE).toBe('kanoza-orgchart-core');
});
