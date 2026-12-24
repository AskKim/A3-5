/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A small, strict XML reader for Evans export files. It reads tags, text and the
 * five XML entities Evans writes; it does not run scripts, fetch anything or accept a broken file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript XML tokenizer and tree builder for `src/domain/importers/evans/evansReader.ts`.
 *
 * The domain layer has no DOM (`DOMParser` is unavailable in Node tests and native shells), and the
 * project carries no XML library. This reader covers the XML that Evans exports: an XML declaration,
 * comments, CDATA, simple elements with optional quoted attributes, self-closing tags, named and
 * numeric character entities, and the root element. It rejects empty input, text outside the root,
 * unclosed elements, mismatched closing tags and unexpected end of file, each with a line number.
 *
 * Attribute values are skipped because Evans does not use them for herd data. Unknown named entities
 * are kept as written rather than guessed.
 */

/** Error thrown when the XML text is not well-formed. Carries the line where reading stopped. */
export class EvansXmlError extends Error {
  readonly line: number;

  constructor(message: string, line: number) {
    super(message);
    this.name = 'EvansXmlError';
    this.line = line;
  }
}

/** One element in the parsed XML tree. `text` holds direct character data only. */
export interface EvansXmlElement {
  name: string;
  line: number;
  children: EvansXmlElement[];
  text: string;
}

const NAME_START = /[A-Za-z_:]/;
const NAME_CHAR = /[A-Za-z0-9_.:-]/;
const MAX_EVANS_XML_DEPTH = 128;
const MAX_EVANS_XML_ELEMENTS = 200_000;
const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

function decodeXmlText(raw: string): string {
  return raw.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);/g,
    (whole, body: string) => {
      if (body.startsWith('#x') || body.startsWith('#X')) {
        const code = Number.parseInt(body.slice(2), 16);
        return Number.isInteger(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : whole;
      }
      if (body.startsWith('#')) {
        const code = Number.parseInt(body.slice(1), 10);
        return Number.isInteger(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : whole;
      }
      return NAMED_ENTITIES[body] ?? whole;
    },
  );
}

class XmlReader {
  private pos = 0;
  private line = 1;
  private elementCount = 0;

  constructor(private readonly source: string) {}

  parse(): EvansXmlElement {
    this.skipMisc();
    if (this.pos >= this.source.length) {
      throw new EvansXmlError('the file is empty', this.line);
    }
    if (this.source[this.pos] !== '<') {
      throw new EvansXmlError('expected the root element', this.line);
    }
    const root = this.readElement();
    this.skipMisc();
    if (this.pos < this.source.length) {
      throw new EvansXmlError('unexpected content after the root element', this.line);
    }
    return root;
  }

  private advance(count = 1): void {
    for (let i = 0; i < count; i += 1) {
      if (this.source[this.pos] === '\n') this.line += 1;
      this.pos += 1;
    }
  }

  private startsWith(text: string): boolean {
    return this.source.startsWith(text, this.pos);
  }

  private skipWhitespace(): void {
    while (this.pos < this.source.length && /\s/.test(this.source[this.pos] ?? '')) {
      this.advance();
    }
  }

  private readName(): string {
    const first = this.source[this.pos] ?? '';
    if (!NAME_START.test(first)) {
      throw new EvansXmlError('expected an element name', this.line);
    }
    let name = first;
    this.advance();
    while (this.pos < this.source.length) {
      const ch = this.source[this.pos] ?? '';
      if (!NAME_CHAR.test(ch)) break;
      name += ch;
      this.advance();
    }
    return name;
  }

  private skipUntil(terminator: string, label: string): void {
    const end = this.source.indexOf(terminator, this.pos);
    if (end < 0) {
      throw new EvansXmlError(`unclosed ${label}`, this.line);
    }
    this.advance(end - this.pos + terminator.length);
  }

  private skipDoctype(): void {
    let brackets = 0;
    let quote: string | null = null;
    while (this.pos < this.source.length) {
      const ch = this.source[this.pos] ?? '';
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '[') {
        brackets += 1;
      } else if (ch === ']') {
        brackets = Math.max(0, brackets - 1);
      } else if (ch === '>' && brackets === 0) {
        this.advance();
        return;
      }
      this.advance();
    }
    throw new EvansXmlError('unclosed document type declaration', this.line);
  }

  private skipMisc(): void {
    for (;;) {
      this.skipWhitespace();
      if (this.startsWith('<?')) {
        this.skipUntil('?>', 'processing instruction');
      } else if (this.startsWith('<!--')) {
        this.skipUntil('-->', 'comment');
      } else if (this.startsWith('<!DOCTYPE')) {
        this.skipDoctype();
      } else {
        return;
      }
    }
  }

  private readElement(depth = 0): EvansXmlElement {
    if (depth > MAX_EVANS_XML_DEPTH) {
      throw new EvansXmlError(`XML nesting is deeper than ${MAX_EVANS_XML_DEPTH} levels`, this.line);
    }
    this.elementCount += 1;
    if (this.elementCount > MAX_EVANS_XML_ELEMENTS) {
      throw new EvansXmlError(
        `XML file contains more than ${MAX_EVANS_XML_ELEMENTS.toLocaleString('en-US')} elements`,
        this.line,
      );
    }
    const line = this.line;
    if (this.source[this.pos] !== '<') {
      throw new EvansXmlError('expected an element', this.line);
    }
    this.advance();
    if (this.source[this.pos] === '/') {
      throw new EvansXmlError('unexpected closing tag', this.line);
    }
    const name = this.readName();
    const element: EvansXmlElement = { name, line, children: [], text: '' };

    // Attributes are skipped: Evans writes simple elements, and herd data lives in child elements.
    for (;;) {
      this.skipWhitespace();
      if (this.startsWith('/>')) {
        this.advance(2);
        return element;
      }
      if (this.source[this.pos] === '>') {
        this.advance();
        break;
      }
      if (this.pos >= this.source.length) {
        throw new EvansXmlError(`unclosed element <${name}>`, line);
      }
      this.readName();
      this.skipWhitespace();
      if (this.source[this.pos] !== '=') {
        throw new EvansXmlError(`expected "=" after attribute on <${name}>`, this.line);
      }
      this.advance();
      this.skipWhitespace();
      const quote = this.source[this.pos];
      if (quote !== '"' && quote !== "'") {
        throw new EvansXmlError(`expected a quoted attribute on <${name}>`, this.line);
      }
      this.advance();
      const end = this.source.indexOf(quote, this.pos);
      if (end < 0) {
        throw new EvansXmlError(`unclosed attribute on <${name}>`, this.line);
      }
      this.advance(end - this.pos + 1);
    }

    for (;;) {
      if (this.pos >= this.source.length) {
        throw new EvansXmlError(`unclosed element <${name}>`, line);
      }
      if (this.startsWith('</')) {
        this.advance(2);
        const closing = this.readName();
        this.skipWhitespace();
        if (this.source[this.pos] !== '>') {
          throw new EvansXmlError(`expected ">" after </${closing}>`, this.line);
        }
        this.advance();
        if (closing !== name) {
          throw new EvansXmlError(
            `closing tag </${closing}> does not match <${name}> opened on line ${line}`,
            this.line,
          );
        }
        return element;
      }
      if (this.startsWith('<!--')) {
        this.skipUntil('-->', 'comment');
      } else if (this.startsWith('<![CDATA[')) {
        this.advance(9);
        const end = this.source.indexOf(']]>', this.pos);
        if (end < 0) {
          throw new EvansXmlError(`unclosed CDATA section in <${name}>`, this.line);
        }
        element.text += this.source.slice(this.pos, end);
        this.advance(end - this.pos + 3);
      } else if (this.startsWith('<?')) {
        this.skipUntil('?>', 'processing instruction');
      } else if (this.source[this.pos] === '<') {
        element.children.push(this.readElement(depth + 1));
      } else {
        const end = this.source.indexOf('<', this.pos);
        const stop = end < 0 ? this.source.length : end;
        const raw = this.source.slice(this.pos, stop);
        element.text += decodeXmlText(raw);
        this.advance(stop - this.pos);
      }
    }
  }
}

/** Parses one XML document and returns its root element, or throws `EvansXmlError`. */
export function parseXmlTree(source: string): EvansXmlElement {
  return new XmlReader(source).parse();
}
