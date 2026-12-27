import { toLocalDate } from '../tree/local-date';
import type { FieldType } from '../types';

export interface FormattedValue {
  readonly text: string;
  readonly href: string | null;
}

function scalarToText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'bigint' || typeof value === 'boolean') return String(value);
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (value instanceof Date && Number.isFinite(value.getTime())) return toLocalDate(value);
  return '';
}

/** Text of a scalar or a list of scalars. Anything else, such as an object or a function, is `''`. */
export const toDisplayText = (value: unknown): string =>
  Array.isArray(value)
    ? value.map(scalarToText).filter(Boolean).join(', ')
    : scalarToText(value);

function toMailHref(text: string): string | null {
  // \p{C} also excludes lone surrogates, on which encodeURIComponent throws.
  const match = /^([^\s@\p{C}]+)@([^\s@\p{C}]+)$/u.exec(text);
  return match && `mailto:${encodeURIComponent(match[1])}@${encodeURIComponent(match[2])}`;
}

function toTelHref(text: string): string | null {
  const match = /^(\+?[\d\s().\-/]+?)(?:\s*(?:ext\.?|x)\s*(\d+))?$/i.exec(text);
  if (!match) return null;
  // "+44 (0)20": the zero is not dialled together with the country code.
  const number = match[1].replace(/^(\+.*?)\(0\)/, '$1').replace(/[^\d+]/g, '');
  if (number.length < 3) return null;
  return `tel:${number}${match[2] ? `;ext=${match[2]}` : ''}`;
}

/** A fixed locale and time zone, so that a server and a browser give the same text. */
const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Formats the calendar day of an ISO date. Other notations are ambiguous and stay as they are. */
function toDateText(text: string): string {
  const day = /^\d{4}-\d{2}-\d{2}(?=$|[T ])/.exec(text)?.[0];
  if (day === undefined) return text;
  const date = new Date(`${day}T00:00:00Z`);
  const isRealDay = Number.isFinite(date.getTime()) && date.toISOString().startsWith(day);
  return isRealDay ? DATE_FORMAT.format(date) : text;
}

const asText = (text: string): FormattedValue => ({ text, href: null });

const FORMATTERS: ReadonlyMap<FieldType, (text: string) => FormattedValue> = new Map([
  ['text', asText],
  ['email', (text) => ({ text, href: toMailHref(text) })],
  ['phone', (text) => ({ text, href: toTelHref(text) })],
  ['date', (text) => asText(toDateText(text))],
]);

export const formatValue = (text: string, type: FieldType): FormattedValue =>
  (FORMATTERS.get(type) ?? asText)(text);
