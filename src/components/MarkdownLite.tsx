/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns a Markdown page into ordinary formatted text, so a document opened in the app reads like a document instead of showing its own punctuation.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Markdown Lite (`MarkdownLite`, `src/components/MarkdownLite.tsx`).
 *
 * A deliberately small renderer for the operator pages under `src/app/adminDocs/`. It renders to
 * React elements rather than HTML strings, so there is no `dangerouslySetInnerHTML` and no sanitiser
 * to get wrong: untrusted text stays text.
 *
 * Supported, because the docs use it: `#`–`####` headings, paragraphs, `-`/`*` bullets, numbered
 * lists, tables with a `|---|` divider, fenced code blocks, blockquotes, horizontal rules, and
 * inline `code`, **bold**, *italic* and [links](url).
 *
 * Not supported on purpose: nested lists, images, HTML passthrough, footnotes, and emphasis nested
 * in emphasis (`**outer *inner* bold**`) — both levels share `*`, so the outer span simply stays
 * text; the operator pages do not use it, and the suite pins that it degrades rather than hangs. Adding a real
 * Markdown dependency was rejected — this page set is four constructs deep, and the bundle is
 * budgeted, so a 40 KiB parser for it is the wrong trade. If the documents grow features, extend
 * this file instead of pulling one in.
 */
import React from 'react';

interface MarkdownLiteProps {
  source: string;
  className?: string;
}

/**
 * Inline token source. Deliberately not a shared `/g` regex: `renderInline` recurses into bold and
 * italic spans, and a module-level global regex has its `lastIndex` reset by the inner call, which
 * makes the outer loop re-match and never terminate (it froze the Admin modal once). Each call
 * builds its own instance from this source.
 */
const INLINE_PATTERN_SOURCE = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\n]+\*)|(\[[^\]]+\]\([^)\s]+\))/.source;
const HEADING_PATTERN = /^(#{1,4})\s+(.*)$/;
const UL_PATTERN = /^\s*[-*]\s+(.*)$/;
const OL_PATTERN = /^\s*(\d+)\.\s+(.*)$/;
const TABLE_DIVIDER_PATTERN = /^\|?[\s:|-]+\|[\s:|-]*$/;
const RULE_PATTERN = /^(-{3,}|\*{3,}|_{3,})$/;

const CODE_CLASS =
  'rounded bg-[var(--workspace-subtle)] px-1 py-0.5 font-mono text-[0.92em] text-[var(--workspace-ink)]';
const LINK_CLASS = 'inline-block min-h-[24px] leading-6 text-[var(--workspace-sage)] underline underline-offset-2 break-words';

/**
 * The link targets the operator pages may produce: an `https`/`http` address, a `mailto` address, an
 * app-root path (`/docs/x`) or an in-page fragment. These documents are agent-editable text, so a
 * target outside this set — `javascript:`, `data:`, `vbscript:`, `file:`, a protocol-relative
 * `//host` — renders as text instead of an `href`. The CSP does not cover this: `script-src 'self'`
 * stops a `javascript:` navigation from executing, but nothing stops a link that walks the page
 * away from the app or hands a `data:` document to the browser.
 */
const SAFE_LINK_TARGET = /^(?:https?:\/\/[^\s]+|mailto:[^\s]+|\/(?!\/)[^\s]*|#[^\s]+)$/i;

function safeLinkTarget(raw: string): string {
  const candidate = raw.trim();
  return SAFE_LINK_TARGET.test(candidate) ? candidate : '';
}

function renderInline(text: string, keyBase: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  const pattern = new RegExp(INLINE_PATTERN_SOURCE, 'g');
  while ((match = pattern.exec(text)) !== null) {
    if (match.index < cursor) continue;
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    const token = match[0];
    const key = `${keyBase}-${match.index}`;
    if (token.startsWith('`')) {
      nodes.push(
        <code key={key} className={CODE_CLASS}>
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**')) {
      nodes.push(<strong key={key}>{renderInline(token.slice(2, -2), key)}</strong>);
    } else if (token.startsWith('*')) {
      nodes.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>);
    } else {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      const href = link ? safeLinkTarget(link[2]) : '';
      if (link && href) {
        nodes.push(
          <a key={key} href={href} target="_blank" rel="noreferrer noopener" className={LINK_CLASS}>
            {link[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }
    cursor = match.index + token.length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

function splitRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

export function MarkdownLite({ source, className }: MarkdownLiteProps): React.ReactElement {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let index = 0;

  const paragraph: string[] = [];
  const flushParagraph = (): void => {
    if (paragraph.length === 0) return;
    const text = paragraph.join(' ').trim();
    if (text) {
      blocks.push(
        <p key={`p-${blocks.length}`} className="text-[12px] leading-relaxed">
          {renderInline(text, `p-${blocks.length}`)}
        </p>
      );
    }
    paragraph.length = 0;
  };

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (trimmed === '') {
      flushParagraph();
      index += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      flushParagraph();
      const language = trimmed.slice(3).trim();
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        code.push(lines[index]);
        index += 1;
      }
      index += 1;
      blocks.push(
        <pre
          key={`code-${blocks.length}`}
          role="region"
          tabIndex={0}
          aria-label={language ? `${language} code block, scrolls sideways` : 'Code block, scrolls sideways'}
          className="overflow-x-auto rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 font-mono text-[11px] leading-relaxed"
          data-language={language || undefined}
        >
          <code>{code.join('\n')}</code>
        </pre>
      );
      continue;
    }

    const heading = HEADING_PATTERN.exec(trimmed);
    if (heading) {
      flushParagraph();
      const level = heading[1].length;
      const text = heading[2];
      const key = `h-${blocks.length}`;
      const sizes: Record<number, string> = {
        1: 'font-display text-base font-bold',
        2: 'font-display text-sm font-bold mt-3',
        3: 'text-xs font-bold uppercase tracking-wide mt-2',
        4: 'text-xs font-semibold',
      };
      const Tag = (`h${level}` as 'h1' | 'h2' | 'h3' | 'h4');
      blocks.push(
        React.createElement(
          Tag,
          { key, className: `${sizes[level]} text-[var(--workspace-ink)]` },
          renderInline(text, key)
        )
      );
      index += 1;
      continue;
    }

    if (RULE_PATTERN.test(trimmed)) {
      flushParagraph();
      blocks.push(
        <hr key={`hr-${blocks.length}`} className="border-[var(--workspace-border)]" />
      );
      index += 1;
      continue;
    }

    if (trimmed.startsWith('|') && index + 1 < lines.length && TABLE_DIVIDER_PATTERN.test(lines[index + 1].trim())) {
      flushParagraph();
      const header = splitRow(trimmed);
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && lines[index].trim().startsWith('|')) {
        rows.push(splitRow(lines[index]));
        index += 1;
      }
      const tableKey = `t-${blocks.length}`;
      blocks.push(
        <div
          key={`tw-${blocks.length}`}
          role="region"
          tabIndex={0}
          aria-label="Markdown table, scrolls sideways"
          className="overflow-x-auto rounded-lg border border-[var(--workspace-border)]"
        >
          <table className="w-full border-collapse text-left text-[11px]">
            <thead className="bg-[var(--workspace-subtle)]">
              <tr>
                {header.map((cell, cellIndex) => (
                  <th
                    key={`${tableKey}-h-${cellIndex}`}
                    scope="col"
                    className="border-b border-[var(--workspace-border)] px-1.5 py-1.5 font-semibold align-bottom hyphens-auto break-words"
                  >
                    {renderInline(cell, `${tableKey}-h-${cellIndex}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={`${tableKey}-r-${rowIndex}`}>
                  {row.map((cell, cellIndex) => (
                    <td
                      key={`${tableKey}-r-${rowIndex}-c-${cellIndex}`}
                      className="border-b border-[var(--workspace-border)] px-1.5 py-1.5 align-top"
                    >
                      {renderInline(cell, `${tableKey}-r-${rowIndex}-c-${cellIndex}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    const bullet = UL_PATTERN.exec(line);
    const numbered = OL_PATTERN.exec(line);
    if (bullet || numbered) {
      flushParagraph();
      const ordered = !bullet;
      const items: string[] = [];
      while (index < lines.length) {
        const nextBullet = UL_PATTERN.exec(lines[index]);
        const nextNumbered = OL_PATTERN.exec(lines[index]);
        if (ordered && nextNumbered) items.push(nextNumbered[2]);
        else if (!ordered && nextBullet) items.push(nextBullet[1]);
        else break;
        index += 1;
      }
      const listKey = `l-${blocks.length}`;
      const listClass = 'space-y-1 pl-4 text-[12px] leading-relaxed';
      const rendered = items.map((item, itemIndex) => (
        <li key={`${listKey}-${itemIndex}`} className={ordered ? 'list-decimal' : 'list-disc'}>
          {renderInline(item, `${listKey}-${itemIndex}`)}
        </li>
      ));
      blocks.push(
        ordered ? (
          <ol key={listKey} className={listClass}>
            {rendered}
          </ol>
        ) : (
          <ul key={listKey} className={listClass}>
            {rendered}
          </ul>
        )
      );
      continue;
    }

    if (trimmed.startsWith('> ')) {
      flushParagraph();
      const quoted: string[] = [];
      while (index < lines.length && lines[index].trim().startsWith('> ')) {
        quoted.push(lines[index].trim().slice(2));
        index += 1;
      }
      blocks.push(
        <blockquote
          key={`q-${blocks.length}`}
          className="border-l-2 border-[var(--workspace-sage)] pl-3 text-[12px] leading-relaxed text-[var(--workspace-muted)]"
        >
          {renderInline(quoted.join(' '), `q-${blocks.length}`)}
        </blockquote>
      );
      continue;
    }

    paragraph.push(trimmed);
    index += 1;
  }
  flushParagraph();

  return (
    <div className={`space-y-2 text-[var(--workspace-ink)] ${className ?? ''}`.trim()}>
      {blocks}
    </div>
  );
}
