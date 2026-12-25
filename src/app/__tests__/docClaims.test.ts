import { describe, expect, it } from 'vitest';
import {
  checkablePath,
  claimsOnLine,
  normalise,
  pageExists,
  renderClaim,
  scriptExists,
  summary,
  CLAIM_FILE_SKIP_DIRS,
  DOC_SOURCE_SKIP_DIRS,
  type Claim,
  type World,
} from '../../../scripts/lib/doc-claims';

/** A tiny tree: one page, one component, one route, two scripts. */
const world: World = {
  files: new Set([
    'docs/agent/rules/AGENT_READING_MAP.md',
    'scripts/check-doc-claims.ts',
    'src/components/SettingsScreen.tsx',
    'src/app/adminDocs/AGENT_EXPECTATIONS.md',
  ]),
  baseNames: new Set([
    'AGENT_READING_MAP.md',
    'check-doc-claims.ts',
    'SettingsScreen.tsx',
    'AGENT_EXPECTATIONS.md',
  ]),
  scripts: new Set(['verify:gates', 'verify:offline-deep-links']),
  routeNames: new Set(['herd', 'settings', 'import-export']),
  srcText: normalise('Settings screen header Herd records Import Export Hub admin room'),
};

const line = (text: string, context = '', from: World = world): Claim[] =>
  claimsOnLine(from, 'docs/agent/rules/AGENT_READING_MAP.md', 12, text, context);

describe('doc claims: paths', () => {
  it('flags a file the tree does not have', () => {
    const [claim] = line('The runbook is `docs/agent/RUNBOOK.md`.');
    expect(claim.kind).toBe('path');
    expect(claim.named).toBe('docs/agent/RUNBOOK.md');
  });

  it('passes a real file, however its folder is written', () => {
    expect(line('Read `docs/agent/rules/AGENT_READING_MAP.md` first.')).toEqual([]);
    expect(line('Read `AGENT_READING_MAP.md` first.')).toEqual([]);
    expect(line('Read `./AGENT_READING_MAP.md` first.')).toEqual([]);
    expect(line('The check is `scripts/check-doc-claims.ts`.')).toEqual([]);
  });

  it('leaves an output or a scratch path alone: the repo writes it, it does not own it', () => {
    expect(line('It writes `dist/sw.js` and `diagnostics/support-report.txt`.')).toEqual([]);
    expect(checkablePath('dist/sw.js')).toBe(false);
    expect(checkablePath('docs/x.md')).toBe(true);
  });

  it('leaves a finished plan alone: a plan is deleted in the run that finishes it', () => {
    expect(line('Born in `docs/plans/workorder-old-thing.yaml`.')).toEqual([]);
  });
});

describe('doc claims: npm scripts', () => {
  it('flags a command package.json cannot resolve', () => {
    const [claim] = line('Then run `npm run regen:entries` to rebuild it.');
    expect(claim.kind).toBe('script');
    expect(claim.named).toBe('regen:entries');
  });

  it('passes a real script and an unambiguous prefix', () => {
    expect(line('Run `npm run verify:gates`.')).toEqual([]);
    expect(line('Run `npm run verify:off` for the offline check.')).toEqual([]);
    expect(scriptExists(world, 'verify:off')).toBe(true);
    expect(scriptExists(world, 'verify:o')).toBe(true);
    expect(scriptExists(world, 'verify:z')).toBe(false);
  });
});

describe('doc claims: routes', () => {
  it('flags a link address the app never opens', () => {
    const [claim] = line('A `?route=storage-stress` link opens the page.');
    expect(claim.kind).toBe('route');
    expect(claim.named).toBe('storage-stress');
  });

  it('passes a real route, and says nothing about a link that is refused', () => {
    expect(line('A `?route=herd` link opens the Herd screen.')).toEqual([]);
    expect(line('`?route=crm` lands on the first screen.')).toEqual([]);
  });
});

describe('doc claims: pages', () => {
  it('flags a screen nothing in src/ draws', () => {
    const [claim] = line('She needs the build stamp, the queue and the Storage Stress page.');
    expect(claim.kind).toBe('page');
    expect(claim.named).toBe('Storage Stress page');
  });

  it('passes a screen the code mentions, and a generic word', () => {
    expect(line('The Settings screen is where it lives.')).toEqual([]);
    expect(line('The Admin screen keeps it.')).toEqual([]);
    expect(pageExists(world, 'Import / Export Hub')).toBe(true);
  });
});

describe('doc claims: the correction is not the lie', () => {
  it('skips a sentence that says the thing is not there', () => {
    expect(line('The Storage Stress page is not in this tree.')).toEqual([]);
    expect(line('That file does not exist; it lives in an unmerged pull request.')).toEqual([]);
    expect(line('The page was removed in the cold-store rename.')).toEqual([]);
    expect(line('The `scripts/verify-gone.ts` script is gone from the tree.')).toEqual([]);
    expect(line('Note: there is no `src/domain/openTaskRule.ts` file.')).toEqual([]);
  });

  it('reads the correction from the paragraph around the line', () => {
    expect(
      line('Propose `scripts/verify-api-floor.ts`, shape below.', 'Shape only; no work order is open.')
    ).toEqual([]);
  });
});

describe('doc claims: an archived page is a file, its prose is not a source', () => {
  const archived = 'docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md';
  const archivedWorld: World = {
    ...world,
    files: new Set([...world.files, archived]),
    baseNames: new Set([...world.baseNames, 'LESSONS_BUFFY_B_2026-12-13.md']),
  };

  it('keeps archive/ out of the sources and in the files a claim may name', () => {
    expect(DOC_SOURCE_SKIP_DIRS.has('archive')).toBe(true);
    expect(CLAIM_FILE_SKIP_DIRS.has('archive')).toBe(false);
  });

  it('passes a claim to a file under docs/archive/', () => {
    expect(line(`The log is \`${archived}\`.`, undefined, archivedWorld)).toEqual([]);
  });

  it('still fails a claim to a path that is not there', () => {
    const claims = line('The log is `docs/archive/agent/LESSONS_GONE.md`.', undefined, archivedWorld);
    expect(claims).toHaveLength(1);
    expect(claims[0].kind).toBe('path');
  });
});

describe('doc claims: the report', () => {
  it('renders one actable line per claim', () => {
    const [claim] = line('The runbook is `docs/agent/RUNBOOK.md`.');
    expect(renderClaim(claim)).toBe(
      'docs/agent/rules/AGENT_READING_MAP.md:12 — path claim "docs/agent/RUNBOOK.md": no file named `docs/agent/RUNBOOK.md` is in the tree'
    );
  });

  it('passes only when there is nothing to report', () => {
    expect(summary([], 3).ok).toBe(true);
    expect(summary([], 3).line).toContain('PASS');
    expect(summary(line('See `docs/agent/RUNBOOK.md`.'), 3).ok).toBe(false);
    expect(summary(line('See `docs/agent/RUNBOOK.md`.'), 3).line).toContain('FAIL — 1 claim(s)');
  });
});
