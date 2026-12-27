import { describe, expect, it } from 'vitest';
import { buildTree } from '../tree';
import type { FieldDef, FieldMap } from '../types';
import { STANDARD_DETAIL_FIELDS, getDetailFields } from './detail-fields';

function contextOf(row: object, fields?: FieldMap) {
  const { tree } = buildTree([{ id: 'boss', name: 'Mira Okafor', [fields?.name ?? 'name']: 'Mira Okafor' }, row], fields);
  const person = [...tree.nodes.values()].at(-1);
  if (!person) throw new Error('no person');
  return { person, tree };
}

const full = {
  id: 'E5',
  parentId: 'boss',
  name: 'Priya Nair',
  department: 'Engineering',
  employeeId: 'K-5',
  email: 'priya@example.com',
  phone: '+1 (555) 010-0105',
  location: 'Pune',
  joiningDate: '2021-03-15',
  skills: ['Go', 'SQL'],
  start: '2020-01-02',
};
const linesOf = (row: object, detailFields?: readonly FieldDef[]) =>
  getDetailFields(contextOf(row), { detailFields }).map(({ key, text }) => [key, text]);
const only = (field: Partial<FieldDef>, value: unknown) =>
  getDetailFields(contextOf({ id: 'x', value }), { detailFields: [{ key: 'value', label: 'V', ...field }] })[0];

describe('getDetailFields', () => {
  it('shows the standard fields in order', () => {
    expect(getDetailFields(contextOf(full))).toEqual([
      { key: 'employeeId', label: 'Employee ID', type: 'text', text: 'K-5', href: null },
      { key: 'email', label: 'Email', type: 'email', text: 'priya@example.com', href: 'mailto:priya@example.com' },
      { key: 'phone', label: 'Phone', type: 'phone', text: '+1 (555) 010-0105', href: 'tel:+15550100105' },
      { key: 'department', label: 'Department', type: 'text', text: 'Engineering', href: null },
      { key: 'location', label: 'Location', type: 'text', text: 'Pune', href: null },
      { key: 'manager', label: 'Manager', type: 'text', text: 'Mira Okafor', href: null },
      { key: 'joiningDate', label: 'Joining date', type: 'date', text: '15 Mar 2021', href: null },
    ]);
  });

  it('uses the id as employee ID and leaves out lines without a value', () => {
    expect(linesOf({ id: 'E9' })).toEqual([['employeeId', 'E9']]);
  });

  it('shows no manager for a root or an unknown parent', () => {
    expect(linesOf({ id: 'E9', parentId: 'nobody' })).toEqual([['employeeId', 'E9']]);
  });

  it('adds, removes and reorders fields', () => {
    const added: FieldDef[] = [...STANDARD_DETAIL_FIELDS.slice(5), { key: 'skills', label: 'Skills' }];
    expect(linesOf(full, added)).toEqual([
      ['manager', 'Mira Okafor'],
      ['joiningDate', '15 Mar 2021'],
      ['skills', 'Go, SQL'],
    ]);
    expect(linesOf(full, [])).toEqual([]);
  });

  it('keeps the standard type unless another is given', () => {
    const context = contextOf(full);
    const [inherited, plain] = getDetailFields(context, {
      detailFields: [
        { key: 'email', label: 'Mail' },
        { key: 'email', label: 'Mail', type: 'text' },
      ],
    });
    expect(inherited).toMatchObject({ label: 'Mail', type: 'email', href: 'mailto:priya@example.com' });
    expect(plain).toMatchObject({ type: 'text', href: null });
  });

  it('reads chart fields through the field map and other keys from the row', () => {
    const row = { emp: 'E1', boss: 'x', mobile: '555 0100', phone: 'desk', manager: 'raw id' };
    const lines = getDetailFields(contextOf(row, { id: 'emp', parentId: 'boss', phone: 'mobile' }), {
      detailFields: [
        { key: 'phone', label: 'P' },
        { key: 'manager', label: 'M' },
        { key: 'mobile', label: 'Mobile' },
      ],
    });
    expect(lines.map(({ key, text }) => [key, text])).toEqual([
      ['phone', '555 0100'],
      ['mobile', '555 0100'],
    ]);
  });

  it.each(['__proto__', 'constructor', 'toString', 'hasOwnProperty'])('does not read %s from a prototype', (key) => {
    expect(linesOf(full, [{ key, label: key }])).toEqual([]);
  });

  it.each([
    [0, '0'],
    [false, 'false'],
    [{ a: 1 }, undefined],
    [NaN, undefined],
    [() => 'x', undefined],
    [['a', null, ['b'], 2], 'a, 2'],
  ])('shows %j as %j', (value, expected) => {
    expect(only({}, value)?.text).toBe(expected);
  });

  it.each([
    ['a@b.com?cc=evil@x.com', null],
    ['a?cc=x@b.com', 'mailto:a%3Fcc%3Dx@b.com'],
    ['o.b+c@b.com', 'mailto:o.b%2Bc@b.com'],
    ['javascript:alert(1)', null],
    ['\ud800@b.com', null],
    ['not an address', null],
  ])('links email %j to %j', (value, href) => {
    expect(only({ type: 'email' }, value).href).toBe(href);
  });

  it.each([
    [5550100, 'tel:5550100'],
    ['+44 (0)20 7946 0000', 'tel:+442079460000'],
    ['(020) 7946-0000 ext. 12', 'tel:02079460000;ext=12'],
    ['ask reception', null],
    ['12', null],
  ])('links phone %j to %j', (value, href) => {
    expect(only({ type: 'phone' }, value).href).toBe(href);
  });

  it.each([
    ['2021-03-15T23:30:00.000Z', '15 Mar 2021'],
    [new Date(2024, 0, 1), '1 Jan 2024'],
    ['2021-02-30', '2021-02-30'],
    ['03/04/2021', '03/04/2021'],
  ])('shows date %j as %j', (value, text) => {
    expect(only({ type: 'date' }, value).text).toBe(text);
  });
});
