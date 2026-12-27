/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the small strict XML reader used by Evans import files: valid
 * documents with comments, CDATA, entities and attributes, and every malformed-file rejection.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers `src/domain/importers/evans/evansXml.ts` directly through `parseXmlTree` and
 * `EvansXmlError`. All strings are invented test XML; no real Evans file or keeper data is used.
 */

import { describe, expect, it } from 'vitest';
import { EvansXmlError, parseXmlTree } from '../importers/evans/evansXml';

describe('parseXmlTree — valid Evans-style XML', () => {
  it('reads declarations, misc nodes, attributes, CDATA, comments and entities', () => {
    const xml = `<?xml version="1.0" encoding="utf-8"?>
<!-- a leading comment -->
<!DOCTYPE ExportedData ["internal > subset" 'and quote > here']>
<ExportedData test='1' other = "a > b" empty="">
  <Text>Hello &amp; &lt;world&gt; &quot;x&quot; &apos;y&apos;</Text>
  <Numeric>&#65;&#x42;&#x1F600;&#0;&#x110000;&#999999999; &unknown; &amp;</Numeric>
  <Markup><![CDATA[raw <b>text</b> & not decoded]]><!-- inner comment --><?inner pi?></Markup>
  <Empty />
  <Nested><Child>one</Child>tail<Child2>two</Child2></Nested>
</ExportedData>
<?after?>
<!-- trailing comment -->`;
    const root = parseXmlTree(xml);

    expect(root.name).toBe('ExportedData');
    expect(root.line).toBe(4);
    expect(root.children.map((child) => child.name)).toEqual([
      'Text',
      'Numeric',
      'Markup',
      'Empty',
      'Nested',
    ]);
    expect(root.children[0].text).toBe('Hello & <world> "x" \'y\'');
    expect(root.children[1].text).toBe('AB😀&#0;&#x110000;&#999999999; &unknown; &');
    expect(root.children[2].text).toBe('raw <b>text</b> & not decoded');
    expect(root.children[3]).toMatchObject({ name: 'Empty', children: [], text: '' });
    expect(root.children[4].text).toBe('tail');
    expect(root.children[4].children.map((child) => [child.name, child.text])).toEqual([
      ['Child', 'one'],
      ['Child2', 'two'],
    ]);
  });

  it('accepts an unclosed comment-free document and reports line numbers across newlines', () => {
    const root = parseXmlTree('<a x="1">\n  <b>\n    text\n  </b>\n</a>');
    expect(root.line).toBe(1);
    expect(root.children[0].line).toBe(2);
    expect(root.children[0].text.trim()).toBe('text');
    expect(parseXmlTree('<a/>')).toMatchObject({ name: 'a', line: 1 });
  });

  it('keeps unknown numeric and named entities as written and decodes known ones', () => {
    expect(parseXmlTree('<a>&#xZZ;&#-1;&amp&#;x;&amp;</a>').text).toBe(
      '&#xZZ;&#-1;&amp&#;x;&'
    );
  });
});

describe('parseXmlTree — malformed XML rejections', () => {
  function expectError(xml: string, message: string | RegExp, line?: number): EvansXmlError {
    let caught: unknown;
    try {
      parseXmlTree(xml);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(EvansXmlError);
    const err = caught as EvansXmlError;
    expect(err.name).toBe('EvansXmlError');
    if (typeof message === 'string') {
      expect(err.message).toBe(message);
    } else {
      expect(err.message).toMatch(message);
    }
    if (line !== undefined) expect(err.line).toBe(line);
    return err;
  }

  it('rejects empty input, text before the root and content after the root', () => {
    expectError('', 'the file is empty', 1);
    expectError('  \n ', 'the file is empty', 2);
    expectError('text', 'expected the root element', 1);
    expectError('<a/>extra', 'unexpected content after the root element', 1);
    expectError('<a/>\n< b', 'unexpected content after the root element', 2);
  });

  it('rejects unclosed comments, processing instructions and doctypes', () => {
    expectError('<?xml version="1.0"', 'unclosed processing instruction', 1);
    expectError('<!-- no end', 'unclosed comment', 1);
    expectError('<!DOCTYPE x [\n', 'unclosed document type declaration', 2);
    expectError(
      '<a><!-- inner',
      'unclosed comment',
      1
    );
    expectError('<a><![CDATA[never closed</a>', 'unclosed CDATA section in <a>', 1);
    expectError('<a><?inner', 'unclosed processing instruction', 1);
    expectError('<?xml?><!DOCTYPE x "quote > still in quote', 'unclosed document type declaration', 1);
  });

  it('rejects missing, mismatched and trailing junk in tags', () => {
    expectError('</a>', 'unexpected closing tag', 1);
    expectError('<1/>', 'expected an element name', 1);
    expectError('<a><', 'expected an element name', 1);
    expectError('<a', 'unclosed element <a>', 1);
    expectError('<a>', 'unclosed element <a>', 1);
    expectError('<a></a', 'expected ">" after </a>', 1);
    expectError('<a></b>', /closing tag <\/b> does not match <a> opened on line 1/, 1);
    expectError('<a></a x>', 'expected ">" after </a>', 1);
    expectError('<a></>', 'expected an element name', 1);
    expectError('<a b>', 'expected "=" after attribute on <a>', 1);
    expectError('<a b=1>', 'expected a quoted attribute on <a>', 1);
    expectError('<a b="open>', 'unclosed attribute on <a>', 1);
    expectError('<a b="ok" ', 'unclosed element <a>', 1);
    expect(parseXmlTree('<a b="ok" c = \'done\'></a>')).toMatchObject({ name: 'a', text: '' });
  });

  it('rejects a document nested deeper than the depth ceiling', () => {
    const deep = '<a>'.repeat(131) + 'x' + '</a>'.repeat(131);
    expectError(deep, /XML nesting is deeper than 128 levels/);
  });

  it('rejects a document with more than the element ceiling', () => {
    const many = '<r>' + '<a/>'.repeat(200_000) + '</r>';
    expectError(many, /XML has more than 200000 elements/);
  });
});
