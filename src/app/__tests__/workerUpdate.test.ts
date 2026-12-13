import { describe, expect, it } from 'vitest';
import {
  isSecondBuild,
  landingShellRevisions,
  markSecondBuild,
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

  it('prints one line per question with its verdict', () => {
    const table = renderTable(updateRows(good));
    expect(table.split('\n')).toHaveLength(7);
    expect(table).toContain('PASS — ');
  });
});
