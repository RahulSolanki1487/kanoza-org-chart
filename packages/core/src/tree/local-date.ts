/**
 * The calendar day of a `Date` as the local clock shows it, as `yyyy-mm-dd`. `toISOString` would move
 * local midnight to the previous day east of Greenwich.
 */
export function toLocalDate(date: Date): string {
  const two = (value: number): string => String(value).padStart(2, '0');
  return `${String(date.getFullYear()).padStart(4, '0')}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
