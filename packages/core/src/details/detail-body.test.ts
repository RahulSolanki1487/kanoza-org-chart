import { describe, expect, it } from 'vitest';
import { buildTree } from '../tree';
import { resolveDetailBody } from './detail-body';
import type { DetailBodyOptions } from './detail-body';

const { tree } = buildTree([
  { id: '1', name: 'Mira <b>' },
  { id: '2', parentId: '1', name: 'Asha', joiningDate: '2021-03-15', start: '2020-01-02' },
]);
const person = tree.nodes.get('2')!;
const resolve = (options: DetailBodyOptions, hasNativeTemplate = false) =>
  resolveDetailBody({ person, tree }, options, hasNativeTemplate);

describe('resolveDetailBody', () => {
  it.each([undefined, false, 'true' as unknown as boolean, 1 as unknown as boolean])(
    'never gives custom content when the flag is %j',
    (enableCustomDetails) => {
      const options = { enableCustomDetails, detailTemplate: '<b>custom</b>' };
      expect(resolve(options, true).kind).toBe('fields');
      expect(resolve(options, false).kind).toBe('fields');
    },
  );

  it('prefers a native template', () => {
    expect(resolve({ enableCustomDetails: true, detailTemplate: 'x' }, true)).toEqual({ kind: 'native' });
  });

  it('renders the template with chart, row and configured values', () => {
    const body = resolve({
      enableCustomDetails: true,
      detailTemplate: '{{name}}|{{ manager }}|{{employeeId}}|{{joiningDate}}|{{start}}|{{constructor}}|{{__proto__}}|{{nope}}',
      detailFields: [{ key: 'start', label: 'Start', type: 'date' }],
    });
    expect(body).toEqual({ kind: 'template', html: 'Asha|Mira &lt;b&gt;|2|15 Mar 2021|2 Jan 2020|||' });
  });

  it.each([undefined, '', '  '])('falls back to the fields for template %j', (detailTemplate) => {
    expect(resolve({ enableCustomDetails: true, detailTemplate })).toMatchObject({
      kind: 'fields',
      fields: [{ key: 'employeeId' }, { key: 'manager' }, { key: 'joiningDate' }],
    });
  });
});
