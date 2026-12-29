// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: every refusal or failure a keeper reads must say what went wrong and what to
 * do next. This test reads the keeper-facing source and fails when a failure sentence has no next
 * step. Sentences that are not keeper copy (internal errors that are mapped to plain words, status
 * notes and the slow-boot notice) are listed below with the reason.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guard for the ERROR-WORDS rule (docs/agent/state/ERROR-WORDS-2026-12-21.md). It scans string
 * literals in keeper code, skips Admin/Developer, hidden modules, logs and diagnostics, and flags any
 * failure sentence whose words do not name a next step. Add a next step to the sentence; do not add
 * an allowlist row unless the words never reach a keeper as a failure. Run with
 * `npx vitest run src/domain/__tests__/keeperFailureSentences.test.ts`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOTS = ['components', 'hooks', 'domain', 'storage', 'utils', 'app', 'engine'];
const SRC = path.resolve(process.cwd(), 'src');

/** Admin, Developer, diagnostics, simulated faults and hidden modules are out of keeper scope. */
const SKIP =
  /__tests__|\.test\.|admin|Admin|Development|herdboss|pedigree-cards|cage-cards|binder|elegs|ELegs|Shows|shows|Feed|feed|Economics|economics|Crm|crm|Journal|journal|Judge|judge|Genetics|genetics|HealthReference|healthReference|Youth|youth|Wool|wool|Cages|cages|Ocr|ocr|P2P|p2p|CloudAppFolder|cloudAppFolder|documentation|Diagnostic|StorageStress|SimulateErrors|simulatedFaults|SchedulerGantt|CoatExplorer|PromptsDirectory|SuggestionsBacklog|capturedIdeas|Mileage|moduleCrosstalk|moduleChangelog|routeHeadMetadata|installerBuilds|humanAttentionRegister|milestones|lostAndFound|promptsCatalog|reportCatalog|handoverPack|sampleData/i;

const FAILURE =
  /\b(Could not|Cannot|Can't|Failed|failed|Unable|unable|not saved|Not saved|refused|denied|expired|timed out|Invalid|invalid|blocked|Blocked|not allowed|not found|is empty|has no |have no |no longer|already exists|too large|too big|too small|went wrong|error occurred|requires|required|must|did not|Did not|was not|were not|is not a|not valid|unavailable|unsupported|out of space|is full|mismatch|not granted|not open|not added|not available|not possible|not supported|is missing|are missing|no longer exists|No rows|No matching|No eligible|No predefined|No sample|No testing|No new rows|Nothing)\b/;

const NEXT_STEP =
  /\b(try again|Try again|Try |try |pick |Pick |Choose |choose |Check |check |reload|Reload|update|Update|fix|Fix|add |Add |fill|Fill|set |Set |type |Type|widen|Widen|open |Open |go back|Go back|delete|Delete|remove|Remove|restore|Restore|connect|Connect|sign in|Sign in|retry|Retry|export|Export|download|Download|contact|Contact|change|Change|lower|Lower|raise|Raise|select|Select|enter|Enter|keep|Keep|use |Use |wait|Wait|close|Close|turn on|Turn on|enable|Enable|first|First|instead|Instead|then |Then |reconnect|Reconnect|refresh|Refresh|paste|Paste|upload|Upload|drag|Drag|assign|Assign|skip|Skip|resolve|Resolve|unlink|Unlink|edit|Edit|install|Install|clear|Clear|free |Free |record |Record |save |Save |start |Start |read |Read |apply|Apply|allow|Allow|share|Share|print|Print|activate|Activate|verify|Verify|create|Create|dismiss|Dismiss|cancel|Cancel|continue|Continue|log |Log |finish|Finish|answer|Answer|confirm|Confirm)\b/;

/**
 * Owner exemptions for keeper-facing failure sentences. Empty: no failure sentence a keeper can
 * read is excused from naming a next step.
 */
const ALLOWED: Record<string, string> = {};

/**
 * Failure-looking words that never reach a keeper as a failure (internal errors, diagnostics and
 * status notes). Keys are the exact sentence shape after `${...}` becomes `{N}` and whitespace is
 * collapsed.
 */
const NOT_KEEPER_COPY: Record<string, string> = {
  // Status note, not a failure; no keeper action (left as written by the 2026-12-21 fix round).
  'This workspace holds {N} rows. Opening it took {N} seconds on this device.':
    'slow-boot notice; no keeper action',
  // Internal errors and diagnostics that are mapped to plain sentences before display.
  'Unexpected token \'<\', "<!DOCTYPE "... is not valid JSON':
    'parser text quoted in a comment, never shown',
  'Vault backup checksum verification failed — the file may be truncated or corrupted.':
    'internal throw, mapped to a plain restore sentence',
  'Archive import failed for "{N}" ({N} bytes, mode={N})': 'diagnostic log line only',
  'Selected file is not valid JSON, so it is not a valid Pedigree delta log.': 'hidden sync panel error',
  'Selected file is not a valid Pedigree delta log.': 'hidden sync panel error',
  'Passphrase required to unlock encrypted Pedigree file.': 'internal throw, callers use their own sentence',
  'IndexedDB is unavailable in this browser context.': 'internal storage error, mapped',
  'IndexedDB unavailable': 'internal storage error, mapped',
  'SQLite WebAssembly engine is not available in this browser.': 'internal storage error, mapped',
  'Diagnostics IndexedDB schema upgrade failed': 'diagnostics log only',
  'Backup Sync folder write failed': 'internal status string only',
  'TypeError: Failed to fetch dynamically imported module: …': 'error-shape detector, not keeper copy',
  // Shared fragments that are always joined with a next step or a button before display.
  'Nothing in your records was changed.': 'shared tail of a refusal sentence that names the next try',
  'Not saved.': 'sticky line next to the Open the warning button (A4)',
  // Keeper-facing info and success notes, not refusals.
  'No testing records found in {N}.': 'status note: there is nothing to delete, not a failure',
  'Saved Backup Copy to browser storage (local file storage unavailable here).':
    'success notice with a note',
  'Could not reach Google Calendar —': 'prefix joined with a next step by the caller',
  'Google session unavailable —': 'prefix joined with a next step by the caller',
  'Normalized negative/invalid numeric quantity on feed batch "{N}".': 'health-scan repair note',
  'Reset negative/invalid price or deposit field on reservation "{N}".': 'health-scan repair note',
  'Reset negative/invalid fiber measurement on wool harvest "{N}".': 'health-scan repair note',
  'Desktop storage bridge failed': 'internal bridge diagnostics',
  'Content importer id must be a non-empty string.': 'developer contract check',
  'Content exporter id must be a non-empty string.': 'developer contract check',
  'Installing from outside the store requires allowing unknown sources':
    'capability description, not an error',
  'Some features may be unavailable without warning': 'capability description, not an error',
  'Direct folder access (showDirectoryPicker) is unsupported in this browser.':
    'capability description, not an error',
  'WebAssembly is blocked, so the database runs in the slower IndexedDB JSON mode.':
    'capability description, not an error',
  'OPFS unavailable, so rolling Backup Copies stay in IndexedDB.':
    'capability description, not an error',
};

interface Finding {
  file: string;
  line: number;
  sentence: string;
}

function walk(dir: string, out: string[]): void {
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      if (!SKIP.test(full)) walk(full, out);
    } else if (/\.(ts|tsx)$/.test(entry) && !SKIP.test(full)) {
      out.push(full);
    }
  }
}

function scan(file: string): Finding[] {
  const source = fs.readFileSync(file, 'utf8');
  const pattern = /(["'`])((?:\\.|(?!\1)[^\\]){10,})\1/g;
  const findings: Finding[] = [];
  const seen = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source))) {
    const normalized = match[2].replace(/\$\{[^}]*\}/g, '{N}').replace(/\s+/g, ' ').trim();
    if (seen.has(normalized)) continue;
    if (!/^[A-Z\d"“]/.test(normalized)) continue;
    if (!/\s/.test(normalized)) continue;
    if (!FAILURE.test(normalized)) continue;
    if (NEXT_STEP.test(normalized)) continue;
    if (ALLOWED[normalized]) continue;
    if (NOT_KEEPER_COPY[normalized]) continue;
    const before = source.slice(Math.max(0, match.index - 80), match.index);
    if (/console\.|logger\.|logDiagnostic|logEvent|emitDiagnostic|recordDiag|data-testid/.test(before)) {
      continue;
    }
    if (/^import|require/.test(before)) continue;
    seen.add(normalized);
    findings.push({
      file: path.relative(SRC, file),
      line: source.slice(0, match.index).split('\n').length,
      sentence: normalized,
    });
  }
  return findings;
}

describe('keeper failure sentences name a next step', () => {
  it('has no exempted keeper failure sentences in the allowlist', () => {
    expect(ALLOWED).toEqual({});
  });

  it('finds no failure sentence without a way out', () => {
    const files: string[] = [];
    for (const root of ROOTS) {
      const dir = path.join(SRC, root);
      if (fs.existsSync(dir)) walk(dir, files);
    }
    const findings = files.flatMap(scan);
    const report = findings.map((f) => `${f.file}:${f.line} — ${f.sentence}`).join('\n');
    expect(
      report,
      'Give each failure sentence a plain next step (see ERROR-WORDS-2026-12-21.md). ' +
        'Add a next step; NOT_KEEPER_COPY is only for words that never reach a keeper as a failure.\n' +
        report
    ).toBe('');
  });
});
