import { isSafeUrl } from './url-safety';

/** The plain text for a placeholder key; `''` when there is none. */
export type TemplateValues = (key: string) => string;

const PLACEHOLDER = String.raw`\{\{[^{}]*\}\}`;
const ALL_PLACEHOLDERS = new RegExp(PLACEHOLDER, 'g');

// Sticky patterns for the parts of HTML that decide what a placeholder may do. A placeholder counts
// as one unit, so that spaces or quotes in it do not end a name or a value.
const TEXT = /[^<{]+|\{/y;
const TEXT_PLACEHOLDER = new RegExp(PLACEHOLDER, 'y');
const COMMENT = /<!--(?:-?>|[^]*?(?:--!?>|$))|<(?:[!?]|\/(?![a-z]))[^>]*>?/iy;
const TAG_OPEN = new RegExp(String.raw`<\/?(?=[a-z])(?:${PLACEHOLDER}|[^\s/>])+`, 'iy');
const TAG_SPACE = /[\s/]+/y;
const TAG_CLOSE = />/y;
const ATTRIBUTE_NAME = new RegExp(`=?(?:${PLACEHOLDER}|[^\\s/>=])*`, 'y');
const EQUALS = /\s*=\s*/y;
const ATTRIBUTE_VALUE = new RegExp(
  `"(?<double>(?:${PLACEHOLDER}|[^"])*)"?|'(?<single>(?:${PLACEHOLDER}|[^'])*)'?|(?<bare>(?:${PLACEHOLDER}|[^\\s>])+)`,
  'y',
);

/** Elements whose content is not parsed as HTML, so that escaping does not work in it. */
const RAW_ELEMENTS: ReadonlySet<string> = new Set([
  'script',
  'style',
  'iframe',
  'noembed',
  'noframes',
  'noscript',
  'plaintext',
  'xmp',
]);
/** Elements that no value may configure. */
const CODE_ELEMENTS: ReadonlySet<string> = new Set(['script', 'style']);
/** Attributes holding CSS or a whole document; event handlers are matched by their `on` prefix. */
const CODE_ATTRIBUTES: ReadonlySet<string> = new Set(['style', 'srcdoc']);
/** Includes the SVG animation attributes, which can set an `href`. */
const URL_ATTRIBUTES: ReadonlySet<string> = new Set([
  'action',
  'background',
  'base',
  'by',
  'cite',
  'classid',
  'codebase',
  'content',
  'data',
  'dynsrc',
  'formaction',
  'from',
  'href',
  'icon',
  'longdesc',
  'lowsrc',
  'manifest',
  'poster',
  'profile',
  'src',
  'to',
]);
/** Attributes with several URLs, each of which is checked. */
const URL_LIST_ATTRIBUTES: ReadonlySet<string> = new Set(['archive', 'imagesrcset', 'ping', 'srcset', 'values']);

const ESCAPES: ReadonlyMap<string, string> = new Map([
  ['&', '&amp;'],
  ['<', '&lt;'],
  ['>', '&gt;'],
  ['"', '&quot;'],
  ["'", '&#39;'],
  ['`', '&#96;'],
]);
const escapeHtml = (text: string): string => text.replace(/[&<>"'`]/g, (char) => ESCAPES.get(char) ?? '');

const keyOf = (placeholder: string): string => placeholder.slice(2, -2).trim();
const removePlaceholders = (source: string): string => source.replace(ALL_PLACEHOLDERS, '');

function acceptsValues(tag: string, attribute: string, source: string, values: TemplateValues): boolean {
  // `xlink:href` works like `href`.
  const name = attribute.slice(attribute.lastIndexOf(':') + 1);
  if (CODE_ELEMENTS.has(tag) || name.startsWith('on') || CODE_ATTRIBUTES.has(name)) return false;

  const isList = URL_LIST_ATTRIBUTES.has(name);
  if (!isList && !URL_ATTRIBUTES.has(name)) return true;
  // The whole URL counts, as its scheme can be spread over the template and several values.
  const url = source.replace(ALL_PLACEHOLDERS, (placeholder) => values(keyOf(placeholder)));
  if (isList) return url.split(/[\s,;]+/).every((part) => isSafeUrl(part, ''));
  return isSafeUrl(url, source.slice(0, source.search(ALL_PLACEHOLDERS)));
}

/** Reads the template from start to end. Only the template decides the structure, never a value. */
class TemplateRenderer {
  private position = 0;
  private output = '';

  constructor(
    private readonly template: string,
    private readonly values: TemplateValues,
  ) {}

  render(): string {
    while (this.position < this.template.length) this.renderNext();
    return this.output;
  }

  private take(pattern: RegExp): RegExpExecArray | null {
    pattern.lastIndex = this.position;
    const match = pattern.exec(this.template);
    if (match) this.position += match[0].length;
    return match;
  }

  private renderNext(): void {
    const placeholder = this.take(TEXT_PLACEHOLDER);
    if (placeholder) {
      this.output += escapeHtml(this.values(keyOf(placeholder[0])));
      return;
    }
    const comment = this.take(COMMENT);
    if (comment) {
      this.output += removePlaceholders(comment[0]);
      return;
    }
    const tag = this.take(TAG_OPEN);
    if (tag) {
      this.renderTag(removePlaceholders(tag[0]));
      return;
    }
    const text = this.take(TEXT);
    if (text) {
      this.output += text[0];
      return;
    }
    // A lone "<" is text. Escaped, it cannot form a tag with the value after it.
    this.position += 1;
    this.output += '&lt;';
  }

  private renderTag(opening: string): void {
    const tag = opening.replace(/^<\/?/, '').toLowerCase();
    this.output += opening;
    while (this.position < this.template.length) {
      this.output += this.take(TAG_SPACE)?.[0] ?? '';
      if (this.take(TAG_CLOSE)) {
        this.output += '>';
        if (!opening.startsWith('</') && RAW_ELEMENTS.has(tag)) this.renderRawContent(tag);
        return;
      }
      this.renderAttribute(tag);
    }
  }

  private renderRawContent(tag: string): void {
    const content = this.take(new RegExp(`[^]*?(?=</${tag}[\\s/>]|$)`, 'iy'));
    this.output += removePlaceholders(content?.[0] ?? '');
  }

  private renderAttribute(tag: string): void {
    const name = removePlaceholders(this.take(ATTRIBUTE_NAME)?.[0] ?? '');
    const equals = this.take(EQUALS)?.[0];
    const value = equals === undefined ? null : this.take(ATTRIBUTE_VALUE);
    // Without its name, the rest of the attribute would be read as something else.
    if (name === '') return;
    this.output += name + (equals ?? '') + (value ? this.renderValue(tag, name.toLowerCase(), value) : '');
  }

  private renderValue(tag: string, name: string, match: RegExpExecArray): string {
    const { double, single, bare } = match.groups ?? {};
    const source = double ?? single ?? bare ?? '';
    if (source.search(ALL_PLACEHOLDERS) === -1) return match[0];

    const isAccepted = acceptsValues(tag, name, source, this.values);
    const filled = source.replace(ALL_PLACEHOLDERS, (placeholder) =>
      isAccepted ? escapeHtml(this.values(keyOf(placeholder))) : '',
    );
    if (single !== undefined) return `'${filled}'`;
    // An unquoted value gets quotes, or a space in it would start a new attribute.
    return `"${bare === undefined ? filled : filled.replaceAll('"', '&quot;')}"`;
  }
}

/**
 * Fills the `{{key}}` placeholders of an HTML template. The template is the developer's and is kept
 * as written; the values are data and cannot add markup or script:
 * - they are escaped in text and in attributes;
 * - in a URL attribute they are dropped if they make the scheme anything but http, https, mailto or tel;
 * - they are dropped in scripts, styles, comments, event handlers, and tag and attribute names.
 */
export const renderDetailTemplate = (template: string, values: TemplateValues): string =>
  new TemplateRenderer(template, values).render();
