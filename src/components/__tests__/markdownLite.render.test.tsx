// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The renderer is what the owner actually reads in Admin, so the suite checks the constructs the
 * operator pages use (headings, lists, tables, code, quotes) and — because a shared global regex
 * once made the modal hang — that nested emphasis still terminates instead of looping forever.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MarkdownLite } from '../MarkdownLite';

afterEach(cleanup);

function renderMarkdown(source: string) {
  return render(<MarkdownLite source={source} />).container;
}

describe('MarkdownLite', () => {
  it('turns heading levels one to four into real headings', () => {
    renderMarkdown('# One\n\n## Two\n\n### Three\n\n#### Four');

    expect(screen.getByRole('heading', { level: 1, name: 'One' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Two' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Three' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 4, name: 'Four' })).toBeTruthy();
  });

  it('renders inline code, bold, italic and links, leaving no markers in the text', () => {
    const container = renderMarkdown('Use `npm run verify` then **merge** and *release* via [the doc](https://example.com/x).');

    expect(container.querySelector('code')?.textContent).toBe('npm run verify');
    expect(container.querySelector('strong')?.textContent).toBe('merge');
    expect(container.querySelector('em')?.textContent).toBe('release');
    expect(container.querySelector('a')?.getAttribute('href')).toBe('https://example.com/x');
    expect(container.textContent).not.toContain('**');
    expect(container.textContent).not.toContain('`');
  });

  it('refuses a link target outside the allowlist, so a document cannot produce an executable href', () => {
    const container = renderMarkdown(
      'See [a](javascript:alert) then [b](data:text/html;base64,PHNjcmlwdD4=) and [c](file:///etc/passwd) or [d](//evil.example/x).'
    );

    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(container.textContent).toContain('javascript:alert');
  });

  it('keeps the target shapes the operator pages use: https, mailto, an app-root path and a fragment', () => {
    const container = renderMarkdown(
      '[a](https://example.com/x) [b](mailto:owner@example.com) [c](/docs/threat-model) [d](#part-2)'
    );

    const hrefs = Array.from(container.querySelectorAll('a')).map((anchor) => anchor.getAttribute('href'));
    expect(hrefs).toEqual([
      'https://example.com/x',
      'mailto:owner@example.com',
      '/docs/threat-model',
      '#part-2',
    ]);
  });

  it('renders bullet and numbered lists as list elements with every item', () => {
    const container = renderMarkdown('- first\n- second\n\n1. one\n2. two');

    expect(container.querySelectorAll('ul > li')).toHaveLength(2);
    expect(container.querySelectorAll('ol > li')).toHaveLength(2);
    expect(container.querySelectorAll('ol > li')[1].textContent).toBe('two');
  });

  it('renders a pipe table with its header row and body rows, dropping the divider', () => {
    const container = renderMarkdown('| Engine | Risk |\n| --- | --- |\n| Blink | ES syntax |\n| WebKit | PWA state |');

    expect(container.querySelectorAll('table')).toHaveLength(1);
    const headers = [...container.querySelectorAll('thead th')].map((cell) => cell.textContent);
    expect(headers).toEqual(['Engine', 'Risk']);
    const rows = [...container.querySelectorAll('tbody tr')];
    expect(rows).toHaveLength(2);
    expect(rows[1].textContent).toContain('WebKit');
    expect(container.textContent).not.toContain('---');
  });

  it('keeps fenced code verbatim inside a pre element', () => {
    const container = renderMarkdown('Before\n\n```\nVerified: PASS\nline two\n```\n\nAfter');

    const code = container.querySelector('pre code');
    expect(code?.textContent).toContain('Verified: PASS');
    expect(code?.textContent).toContain('line two');
    expect(container.textContent).not.toContain('```');
  });

  it('renders blockquotes and horizontal rules', () => {
    const container = renderMarkdown('> quoted line\n\n---\n\ntail');

    expect(container.querySelector('blockquote')?.textContent).toContain('quoted line');
    expect(container.querySelector('hr')).toBeTruthy();
  });

  it('recurses into a bold span that holds a link, the once-freezing path', () => {
    const container = renderMarkdown('**[the doc](https://example.com/x)** is the reference');

    const strong = container.querySelector('strong');
    expect(strong?.textContent).toBe('the doc');
    expect(strong?.querySelector('a')?.getAttribute('href')).toBe('https://example.com/x');
  });

  it('degrades emphasis nested in emphasis without hanging', () => {
    const container = renderMarkdown('**outer *inner* bold** and *italic with **bold** inside*');

    expect(container.textContent).toContain('outer');
    expect(container.textContent).toContain('inner');
    expect(container.querySelectorAll('strong, em').length).toBeGreaterThan(0);
  });

  it('renders the emphasis inside a table cell without hanging', () => {
    const container = renderMarkdown('| Term |\n| --- |\n| **bold** and *italic* |');

    expect(container.querySelector('td strong')?.textContent).toBe('bold');
    expect(container.querySelector('td em')?.textContent).toBe('italic');
  });

  it('leaves unmatched markers and empty input as plain text instead of throwing', () => {
    const container = renderMarkdown('an **unclosed bold and a lone ` tick\n\n');

    expect(container.textContent).toContain('an **unclosed bold');
    expect(renderMarkdown('').textContent).toBe('');
  });
});
