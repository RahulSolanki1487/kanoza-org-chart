import type { FieldDef, FieldType, OrgChartOptions, OrgNode, OrgTree } from '../types';
import { formatValue, toDisplayText } from './format';

export interface DetailContext {
  readonly person: OrgNode;
  /** Where the manager's name is looked up. */
  readonly tree: Pick<OrgTree, 'nodes' | 'parentOf'>;
}

export type DetailFieldOptions = Pick<OrgChartOptions, 'detailFields'>;

/** A line in the details view, ready to draw. `text` is plain text and is never empty. */
export interface DetailField {
  readonly key: string;
  readonly label: string;
  readonly type: FieldType;
  readonly text: string;
  /** A `mailto:` or `tel:` link; `null` when the value is not a usable address or number. */
  readonly href: string | null;
}

/** The lines shown without `detailFields`. Spread it to add to them, or filter and reorder it. */
export const STANDARD_DETAIL_FIELDS: readonly FieldDef[] = [
  { key: 'employeeId', label: 'Employee ID' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'phone', label: 'Phone', type: 'phone' },
  { key: 'department', label: 'Department' },
  { key: 'location', label: 'Location' },
  { key: 'manager', label: 'Manager' },
  { key: 'joiningDate', label: 'Joining date', type: 'date' },
];

const STANDARD_TYPES: ReadonlyMap<string, FieldType | undefined> = new Map(
  STANDARD_DETAIL_FIELDS.map(({ key, type }) => [key, type]),
);

function managerNameOf({ person, tree }: DetailContext): string {
  const parentId = tree.parentOf.get(person.id) ?? null;
  return parentId === null ? '' : (tree.nodes.get(parentId)?.name ?? '');
}

/** Keys with a meaning in the chart, whatever the caller's columns are called. */
const CHART_VALUES: ReadonlyMap<string, (context: DetailContext) => string> = new Map([
  ['id', ({ person }) => person.id],
  ['type', ({ person }) => person.type],
  ['name', ({ person }) => person.name],
  ['title', ({ person }) => person.title],
  ['department', ({ person }) => person.department],
  ['photo', ({ person }) => person.photo],
  ['employeeId', ({ person }) => person.employeeId || person.id],
  ['email', ({ person }) => person.email],
  ['phone', ({ person }) => person.phone],
  ['location', ({ person }) => person.location],
  ['manager', managerNameOf],
  ['joiningDate', ({ person }) => person.joiningDate],
]);

/** A chart value, or else the row's own property; never one inherited from a prototype. */
function readValue(context: DetailContext, key: string): string {
  const chartValue = CHART_VALUES.get(key);
  if (chartValue) return chartValue(context);
  const { row } = context.person;
  return Object.hasOwn(row, key) ? toDisplayText(row[key]) : '';
}

function toDetailField(context: DetailContext, { key, label, type }: FieldDef): DetailField {
  const actualType = type ?? STANDARD_TYPES.get(key) ?? 'text';
  return { key, label, type: actualType, ...formatValue(readValue(context, key), actualType) };
}

/**
 * The lines to show for a person. `detailFields` replaces the standard list, in its own order. Its
 * keys are chart fields (also `id` and `manager`) or property names in the row. Lines without a
 * value are left out.
 */
export function getDetailFields(context: DetailContext, options: DetailFieldOptions = {}): DetailField[] {
  return (options.detailFields ?? STANDARD_DETAIL_FIELDS)
    .map((field) => toDetailField(context, field))
    .filter(({ text }) => text !== '');
}

/** Looks up `{{key}}` values: the same keys and formatting as in the field list. */
export function createTemplateValues(context: DetailContext, { detailFields = [] }: DetailFieldOptions) {
  return (key: string): string =>
    toDetailField(context, detailFields.find((field) => field.key === key) ?? { key, label: key }).text;
}
