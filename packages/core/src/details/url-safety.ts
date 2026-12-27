/** Schemes a value may bring along. */
const SAFE_SCHEMES: ReadonlySet<string> = new Set(['http', 'https', 'mailto', 'tel']);
/** Schemes that are refused even when the template itself spells them out. */
const SCRIPT_SCHEMES: ReadonlySet<string> = new Set(['javascript', 'data', 'vbscript']);

/** The named references that can hide a scheme. Any other one leaves a `&`, which no safe scheme has. */
const NAMED_REFERENCES: ReadonlyMap<string, string> = new Map([
  ['colon', ':'],
  ['tab', ''],
  ['newline', ''],
  ['amp', '&'],
]);

const decodeCodePoint = (code: number): string => (code <= 0x10ffff ? String.fromCodePoint(code) : '');

function decodeOnce(text: string): string {
  return text.replace(/&(?:#x([\da-f]+)|#(\d+)|(colon|tab|newline|amp));?/gi, (_, hex, decimal, name) =>
    name
      ? (NAMED_REFERENCES.get(name.toLowerCase()) ?? '')
      : decodeCodePoint(hex ? parseInt(hex, 16) : parseInt(decimal, 10)),
  );
}

/** Decodes a few times, because a value may be encoded more than once. A browser decodes once. */
function decode(text: string): string {
  let decoded = text;
  for (let pass = 0; pass < 3; pass += 1) decoded = decodeOnce(decoded);
  return decoded;
}

/** The scheme as a lenient browser would see it, or `null` for a relative URL. */
function schemeOf(url: string): string | null {
  const plain = decode(url).replace(/[\s\p{C}]/gu, '');
  return /^([^/?#:]*):/.exec(plain)?.[1].toLowerCase() ?? null;
}

/**
 * Whether a URL is safe to use in an attribute.
 * @param url the attribute as written in the template, with the raw values filled in
 * @param prefix the template's own text before the first value; a scheme in it is the developer's choice
 */
export function isSafeUrl(url: string, prefix: string): boolean {
  const scheme = schemeOf(url);
  if (scheme === null || SAFE_SCHEMES.has(scheme)) return true;
  return schemeOf(prefix) === scheme && !SCRIPT_SCHEMES.has(scheme);
}
