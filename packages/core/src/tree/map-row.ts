import { toLocalDate } from './local-date';
import type { FieldKey, FieldMap, NodeType, OrgNode } from '../types';

const NODE_TYPES: ReadonlyMap<string, NodeType> = new Map([
  ['person', 'person'],
  ['vacant', 'vacant'],
  ['assistant', 'assistant'],
]);

/** Text of a scalar value, trimmed. Anything else, such as an object or `NaN`, is `''`. */
function toText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'bigint' || (typeof value === 'number' && Number.isFinite(value))) return String(value);
  if (value instanceof Date && Number.isFinite(value.getTime())) return toLocalDate(value);
  return '';
}

function toIds(value: unknown): string[] {
  const parts: unknown[] = Array.isArray(value) ? value : toText(value).split(',');
  return parts.map(toText).filter((id) => id !== '');
}

function toCount(value: unknown): number | null {
  const text = toText(value);
  const count = Number(text);
  return text !== '' && Number.isFinite(count) && count >= 0 ? Math.floor(count) : null;
}

/** Applies the field map to one row. Returns `null` when the value is not an object or has no usable id. */
export function mapRow(source: unknown, fields: FieldMap = {}): OrgNode | null {
  if (typeof source !== 'object' || source === null) return null;
  const row = source as Readonly<Record<string, unknown>>;
  const read = (key: FieldKey): unknown => row[fields[key] ?? key];
  const text = (key: FieldKey): string => toText(read(key));

  const id = text('id');
  if (id === '') return null;

  return {
    id,
    declaredParentId: text('parentId') || null,
    dottedParentIds: [...new Set(toIds(read('dottedParentIds')))].filter((dottedId) => dottedId !== id),
    type: NODE_TYPES.get(text('type').toLowerCase()) ?? 'person',
    childCount: toCount(read('childCount')),
    name: text('name'),
    title: text('title'),
    department: text('department'),
    photo: text('photo'),
    employeeId: text('employeeId'),
    email: text('email'),
    phone: text('phone'),
    location: text('location'),
    joiningDate: text('joiningDate'),
    row,
  };
}
