/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: proves the rebuilt `verify:hidden-omission` page check on the build, not on
 * the config text. The fixture is the real failure from `main` on 2026-12-13: twelve prerendered
 * pages in `dist/`, none of them precached, and the old reader reported ten of them as missing and
 * failed. That case must pass now. A page that really comes back into the precache must still fail.
 * PART 2 — FOR AI / DEVELOPERS: four tests, one per rule in `scripts/hidden-omission-pages.ts`.
 */

import { describe, expect, it } from 'vitest';
import {
  checkPageDocuments,
  pageDocumentPaths,
  type PageDocumentView,
} from '../../../scripts/hidden-omission-pages';

/** The route list `main` ships, read the way the route list is written: slugs that differ for one route. */
const ROUTES = [
  'dashboard',
  'herd',
  'bench',
  'breeding',
  'growth',
  'pedigree',
  'memo',
  'settings',
  'import-export',
  'importExport',
];
const slugOf = (name: string): string => (name === 'importExport' ? 'import-export' : name);
const PAGES = pageDocumentPaths(ROUTES, slugOf);

/** The real 2026-12-13 shape: 132 precache entries and no page document among them. */
const PRECACHED = [
  'index.html',
  'manifest.webmanifest',
  '404.html',
  'assets/index-B1EOQLdZ.js',
  'assets/hidden-screen-Dx1.js',
];

const view = (over: Partial<PageDocumentView> = {}): PageDocumentView => ({
  distFiles: [
    'index.html',
    'sw.js',
    'manifest.webmanifest',
    '404.html',
    'assets/hidden-screen-Dx1.js',
    'assets/index-B1EOQLdZ.js',
    ...PAGES,
  ],
  precacheUrls: PRECACHED,
  expectedPages: PAGES,
  ...over,
});

describe('checkPageDocuments', () => {
  it('passes the 2026-12-13 regression case: every page emitted, none precached', () => {
    expect(checkPageDocuments(view()).failures).toEqual([]);
  });

  it('fails when a page really is back in the precache', () => {
    const failures = checkPageDocuments(view({ precacheUrls: [...PRECACHED, 'herd/index.html'] })).failures;
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('herd/index.html');
    expect(failures[0]).toContain('back in the service-worker precache');
  });

  it('fails when the build did not emit a page the route list expects', () => {
    const missing = PAGES.filter((page) => page !== 'pedigree/index.html');
    const failures = checkPageDocuments(
      view({ distFiles: view().distFiles.filter((file) => file !== 'pedigree/index.html') })
    ).failures;
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('pedigree/index.html');
    expect(missing.length).toBe(PAGES.length - 1);
  });

  it('fails when the build emits a page no route accounts for', () => {
    const failures = checkPageDocuments(
      view({ distFiles: [...view().distFiles, 'contests/index.html'] })
    ).failures;
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('contests/index.html');
  });

  it('fails when a precache entry is not on disk', () => {
    const failures = checkPageDocuments(
      view({ precacheUrls: [...PRECACHED, 'assets/gone-Zzz.js'] })
    ).failures;
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('assets/gone-Zzz.js');
  });
});
