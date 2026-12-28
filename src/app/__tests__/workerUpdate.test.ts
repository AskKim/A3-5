import { describe, expect, it } from 'vitest';
import {
  isSecondBuild,
  landingShellRevisions,
  markSecondBuild,
  missingUpdateSetItems,
  precacheCacheNames,
  renderTable,
  revisionsOf,
  summary,
  updateRows,
} from '../../../scripts/lib/worker-update';

const SOURCE = [
  '        <h1 className="page-title">',
  '          Welcome to The Free Pedigree Project',
  '        </h1>',
].join('\n');

/** A healthy update: the update reload is served old, then the new build arrives and stays. */
const good = {
  headingsAfterUpdate: [
    'Welcome to The Free Pedigree Project',
    'Welcome to The Free Pedigree Project (second build)',
    'Welcome to The Free Pedigree Project (second build)',
  ],
  precacheRevisionsOfShell: 1,
  missingUpdateEntries: [],
  offlineRoutesOpen: 9,
  offlineRoutesTried: 9,
  offlineOnSecondBuild: true,
  firstVisitRendered: true,
  firstVisitConsoleErrors: [],
};

describe('worker update: the second build marker', () => {
  it('changes the Getting Started heading and nothing else', () => {
    const patched = markSecondBuild(SOURCE);
    expect(patched).toContain('Welcome to The Free Pedigree Project (second build)');
    expect(patched.split('\n')).toHaveLength(SOURCE.split('\n').length);
  });

  it('recognises the marked page and not the first build', () => {
    expect(isSecondBuild('Welcome to The Free Pedigree Project (second build)')).toBe(true);
    expect(isSecondBuild('Welcome to The Free Pedigree Project')).toBe(false);
  });
});

describe('worker update: reading the cache', () => {
  it('looks only at the precache caches', () => {
    expect(
      precacheCacheNames(['workbox-precache-v2-http://x/', 'ocr-engine', 'diagnostics-chunks'])
    ).toEqual(['workbox-precache-v2-http://x/']);
  });

  it('counts revisions of one URL, not entries', () => {
    const entries = [
      'http://x/index.html?__WB_REVISION__=aaa',
      'http://x/index.html?__WB_REVISION__=aaa',
      'http://x/index.html?__WB_REVISION__=bbb',
      'http://x/assets/index-1.js?__WB_REVISION__=ccc',
    ];
    expect(revisionsOf(entries, 'index.html')).toBe(2);
    expect(revisionsOf(entries, 'assets/index-1.js')).toBe(1);
  });

  it('counts the landing shell only, not a deep link page that ends the same way', () => {
    const entries = [
      'http://x/index.html?__WB_REVISION__=aaa',
      'http://x/index.html?__WB_REVISION__=bbb',
      'http://x/import-export/index.html?__WB_REVISION__=ccc',
    ];
    expect(landingShellRevisions(entries)).toBe(2);
    expect(landingShellRevisions(['http://x/index.html?__WB_REVISION__=aaa'])).toBe(1);
  });
});

describe('worker update: the update set', () => {
  const observed = {
    origin: 'http://127.0.0.1:47831',
    basePath: '/',
    shellEntry: 'assets/index-ABC.js',
    precacheEntryUrls: [
      'http://127.0.0.1:47831/index.html?__WB_REVISION__=aaa',
      'http://127.0.0.1:47831/manifest.webmanifest?__WB_REVISION__=aaa',
      'http://127.0.0.1:47831/404.html?__WB_REVISION__=aaa',
      'http://127.0.0.1:47831/assets/index-ABC.js?__WB_REVISION__=aaa',
    ],
    cacheNames: ['workbox-precache-v2-http://127.0.0.1:47831/'],
    controllerScriptUrl: 'http://127.0.0.1:47831/sw.js',
    landingRouteOpened: true,
    workerFilePresent: true,
  };

  it('covers all seven items on a healthy update', () => {
    expect(missingUpdateSetItems(observed)).toEqual([]);
  });

  it('names each item when it is missing', () => {
    expect(
      missingUpdateSetItems({
        ...observed,
        precacheEntryUrls: observed.precacheEntryUrls.filter((url) => !url.includes('index.html')),
      })
    ).toEqual(['/index.html']);
    const subpath = {
      ...observed,
      basePath: '/app/',
      precacheEntryUrls: observed.precacheEntryUrls.map((url) =>
        url.replace('127.0.0.1:47831/', '127.0.0.1:47831/app/')
      ),
      cacheNames: ['workbox-precache-v2-http://127.0.0.1:47831/app/'],
      controllerScriptUrl: 'http://127.0.0.1:47831/app/sw.js',
    };
    expect(missingUpdateSetItems(subpath)).toEqual([]);
    expect(missingUpdateSetItems({ ...subpath, landingRouteOpened: false })).toEqual(['/app/']);
    expect(missingUpdateSetItems({ ...observed, workerFilePresent: false })).toEqual(['/sw.js']);
    expect(missingUpdateSetItems({ ...observed, controllerScriptUrl: '' })).toEqual(['/sw.js']);
    expect(
      missingUpdateSetItems({
        ...observed,
        precacheEntryUrls: observed.precacheEntryUrls.filter(
          (url) => !url.includes('manifest.webmanifest')
        ),
      })
    ).toEqual(['/manifest.webmanifest']);
    expect(
      missingUpdateSetItems({
        ...observed,
        precacheEntryUrls: observed.precacheEntryUrls.filter((url) => !url.includes('404.html')),
      })
    ).toEqual(['/404.html']);
    expect(
      missingUpdateSetItems({
        ...observed,
        precacheEntryUrls: observed.precacheEntryUrls.filter(
          (url) => !url.includes('index-ABC.js')
        ),
      })
    ).toEqual(['/assets/index-ABC.js']);
    expect(missingUpdateSetItems({ ...observed, cacheNames: [] })).toEqual([
      'workbox-precache-v2-http://127.0.0.1:47831/',
    ]);
    expect(missingUpdateSetItems({ ...observed, landingRouteOpened: false })).toEqual(['/']);
  });
});

describe('worker update: the table', () => {
  it('passes a healthy update, where the update reload is still the old build', () => {
    expect(updateRows(good).every((row) => row.pass)).toBe(true);
    expect(summary(updateRows(good)).ok).toBe(true);
    expect(updateRows(good)[0].answer).toBe('reload 1: old, reload 2: new, reload 3: new');
  });

  it('fails a version that never arrives', () => {
    const rows = updateRows({
      ...good,
      headingsAfterUpdate: [
        'Welcome to The Free Pedigree Project',
        'Welcome to The Free Pedigree Project',
        'Welcome to The Free Pedigree Project',
      ],
    });
    expect(rows[0].pass).toBe(false);
    expect(rows[1].answer).toBe('never arrived');
    expect(summary(rows).line).toContain('FAIL — 2 of 5');
  });

  it('fails the old build coming back after the new one arrived', () => {
    const rows = updateRows({
      ...good,
      headingsAfterUpdate: [
        'Welcome to The Free Pedigree Project (second build)',
        'Welcome to The Free Pedigree Project',
        'Welcome to The Free Pedigree Project',
      ],
    });
    expect(rows[1].pass).toBe(false);
    expect(rows[1].answer).toBe('yes — the old build came back on reload 2');
  });

  it('fails a cache that keeps both revisions and a dead first visit', () => {
    const bothRevisions = updateRows({ ...good, precacheRevisionsOfShell: 2 });
    expect(bothRevisions[2].answer).toContain('2 revisions');

    const noPage = updateRows({
      ...good,
      firstVisitRendered: false,
      firstVisitConsoleErrors: ['Failed to register a ServiceWorker'],
    });
    expect(noPage[4].pass).toBe(false);
  });

  it('fails offline when a deep link does not open', () => {
    const rows = updateRows({ ...good, offlineRoutesOpen: 8 });
    expect(rows[3].pass).toBe(false);
    expect(rows[3].answer).toBe('8 of 9 open, all on the second build');
  });

  it('fails the precache row when an update-set item is missing and keeps the pass answer the same', () => {
    expect(updateRows(good)[2].answer).toBe(
      'one revision of the shell — the old one was cleaned out'
    );
    const rows = updateRows({ ...good, missingUpdateEntries: ['/manifest.webmanifest'] });
    expect(rows[2].pass).toBe(false);
    expect(rows[2].answer).toContain('/manifest.webmanifest');
    expect(summary(rows).ok).toBe(false);
  });

  it('prints one line per question with its verdict', () => {
    const table = renderTable(updateRows(good));
    expect(table.split('\n')).toHaveLength(7);
    expect(table).toContain('PASS — ');
  });
});
