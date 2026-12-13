/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for `npm run verify:offline-deep-links` that need no browser: the list of
 * addresses, the pass or fail verdict, the printed table, and the message a missing Chromium gets.
 *
 * PART 2 — FOR AI / DEVELOPERS: Tests `scripts/lib/offline-deep-links.ts` only.
 */
import { describe, expect, it } from 'vitest';
import {
  assetBaseFromIndex,
  deepLinkPath,
  missingBrowserMessage,
  normaliseText,
  parseRouteTitles,
  renderOfflineTable,
  rowPasses,
  rowProblems,
  type OfflineRow,
} from '../../../scripts/lib/offline-deep-links';

const ROUTE_SOURCE = [
  'export const ROUTE_TITLES: Readonly<Record<string, string>> = {',
  "  home: 'All Species',",
  "  importExport: 'Import / Export',",
  "  'e-legs': 'E-Legs',",
  '};',
].join('\n');

const row = (over: Partial<OfflineRow> = {}): OfflineRow => ({
  name: 'herd',
  path: '/A3-5/herd/',
  title: 'Herd',
  heading: 'Herd',
  documentTitle: 'Herd',
  networkHits: 0,
  rendered: true,
  ...over,
});

describe('offline deep links: the list', () => {
  it('reads plain and hyphenated titles from ROUTE_TITLES', () => {
    const titles = parseRouteTitles(ROUTE_SOURCE);
    expect(titles.get('home')).toBe('All Species');
    expect(titles.get('importExport')).toBe('Import / Export');
    expect(titles.get('e-legs')).toBe('E-Legs');
  });

  it('throws when the titles block is missing or empty of titles', () => {
    expect(() => parseRouteTitles('export const OTHER = {}')).toThrow(/no ROUTE_TITLES block/);
    expect(() => parseRouteTitles('export const ROUTE_TITLES = {\n  home: SOME_CONST,\n};')).toThrow(
      /no plain quoted title/
    );
  });

  it('builds the published path under the build base', () => {
    expect(deepLinkPath('/A3-5', 'importExport')).toBe('/A3-5/import-export/');
    expect(deepLinkPath('/A3-5/', 'home')).toBe('/A3-5/home/');
    expect(deepLinkPath('/', 'home')).toBe('/home/');
    expect(deepLinkPath('', 'home')).toBe('/home/');
  });

  it('takes the base from the asset URLs, not from the canonical link', () => {
    expect(assetBaseFromIndex('<script type="module" src="/assets/index-abc.js"></script>')).toBe('');
    expect(assetBaseFromIndex('<script type="module" src="/A3-5/assets/index-abc.js"></script>')).toBe(
      '/A3-5'
    );
    expect(assetBaseFromIndex('<link rel="canonical" href="https://example.test/Pedigree/" />')).toBe('');
  });
});

describe('offline deep links: the verdict', () => {
  it('passes a row that rendered the expected title and heading with no network', () => {
    expect(rowProblems(row())).toEqual([]);
    expect(rowPasses(row())).toBe(true);
  });

  it('accepts the app name after the title and a screen-specific heading', () => {
    expect(normaliseText('  Import /   Export ')).toBe('import / export');
    expect(
      rowProblems(
        row({
          title: 'Memo Pad',
          heading: 'Rabbit Memo Pad',
          documentTitle: 'Memo Pad — The Free Pedigree Project',
        })
      )
    ).toEqual([]);
    expect(
      rowProblems(
        row({ title: 'Bench Mode', heading: 'Bench · Rabbit', documentTitle: 'Bench Mode — The Free Pedigree Project' })
      )
    ).toEqual([]);
  });

  it('names each way a row fails', () => {
    expect(rowProblems(row({ rendered: false, heading: '(none)' }))).toContain(
      'no page-title heading rendered'
    );
    expect(rowProblems(row({ heading: 'Species Workspace Hub' }))[0]).toBe(
      'heading is "Species Workspace Hub", expected a "Herd" screen'
    );
    expect(rowProblems(row({ networkHits: 2 }))).toContain('2 request(s) reached the network');
    expect(rowPasses(row({ documentTitle: 'Something Else' }))).toBe(false);
  });
});

describe('offline deep links: the report', () => {
  it('prints one line per route with its result', () => {
    const table = renderOfflineTable([
      row(),
      row({ name: 'herd', path: '/A3-5/herd/', rendered: false, heading: '(none)', documentTitle: '(none)' }),
    ]);
    const [header, , pass, fail] = table.split('\n');
    expect(header).toMatch(/route\s+path\s+loaded\s+title\s+result/);
    expect(pass).toMatch(/PASS$/);
    expect(fail).toContain('no page-title heading rendered');
  });

  it('tells a reader how to install Chromium and says it is not a skip', () => {
    const message = missingBrowserMessage('libglib-2.0.so.0: cannot open shared object file');
    expect(message).toContain('npx playwright install chromium');
    expect(message).toContain('BROWSER_GATES_ROOTLESS.md');
    expect(message).toContain('not a skip');
  });
});
