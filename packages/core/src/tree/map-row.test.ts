import { describe, expect, it, vi } from 'vitest';
import { mapRow } from './map-row';

describe('mapRow', () => {
  it('uses the field names by default and keeps the original row', () => {
    const row = { id: 1, parentId: 0, name: ' Asha ', extra: 'x' };
    const node = mapRow(row);
    expect(node).toMatchObject({ id: '1', declaredParentId: '0', name: 'Asha', title: '', type: 'person' });
    expect(node?.row).toBe(row);
  });

  it('reads renamed properties', () => {
    const node = mapRow({ empNo: 'E1', boss: 'E0', role: 'CTO' }, { id: 'empNo', parentId: 'boss', title: 'role' });
    expect(node).toMatchObject({ id: 'E1', declaredParentId: 'E0', title: 'CTO' });
  });

  it.each([
    [['a', 2, null, 'a', {}], ['a', '2']],
    ['a, b,,a ', ['a', 'b']],
    [7, ['7']],
    ['self', []],
    [undefined, []],
  ])('reads dotted ids from %j', (dottedParentIds, expected) => {
    expect(mapRow({ id: 'self', dottedParentIds })?.dottedParentIds).toEqual(expected);
  });

  it.each([
    ['Vacant', 'vacant'],
    ['assistant', 'assistant'],
    ['robot', 'person'],
    [null, 'person'],
  ])('maps type %j to %s', (type, expected) => {
    expect(mapRow({ id: 1, type })?.type).toBe(expected);
  });

  it.each([
    [3, 3],
    ['4', 4],
    [0, 0],
    ['', null],
    [-1, null],
    ['many', null],
    [undefined, null],
  ])('maps childCount %j to %j', (childCount, expected) => {
    expect(mapRow({ id: 1, childCount })?.childCount).toBe(expected);
  });

  it('turns dates into ISO text and ignores invalid ones', () => {
    // Local midnight is the previous day in UTC east of Greenwich, and the next one is not west of it.
    for (const zone of ['Asia/Kolkata', 'America/New_York']) {
      vi.stubEnv('TZ', zone);
      expect(mapRow({ id: 1, joiningDate: new Date(2024, 0, 1) })?.joiningDate).toBe('2024-01-01');
    }
    vi.unstubAllEnvs();
    expect(mapRow({ id: 1, joiningDate: new Date('nope') })?.joiningDate).toBe('');
  });

  it.each([null, undefined, 'text', 5, [], {}, { id: null }, { id: ' ' }, { id: NaN }, { id: {} }, { id: Symbol('s') }])(
    'returns null for unusable row %#',
    (row) => {
      expect(mapRow(row)).toBeNull();
    },
  );
});
