/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Refuses a release note that offers a feature this build switches off, and
 * refuses a hidden module that the note never mentions. Run with `--write` after flipping a module
 * to `hidden`, and the changelog line goes and the "not in this build" note appears.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `verify:changelog-modules` — static, no `dist/`, so it belongs in the `verify:gates` chain and in
 * CI. Reads `MODULE_STATUS` / `HIDDEN_MODULE_IDS`, resolves each hidden id's copy from
 * `src/app/moduleChangelog.ts`, then asks the pure rule in that file about `CHANGELOG.md` and the
 * newest Fastlane changelog.
 *
 * `--write` is the other direction the owner asked for: hiding a module is a one-word edit, so the
 * changelog has to follow mechanically rather than by memory. It strips the bullets that advertise
 * the module, adds one id-tagged note per hidden module under the newest release's "Not in this
 * release" heading, and retires that note when the module is switched back on. It never invents prose
 * beyond that one sentence, and it is idempotent.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  HIDDEN_MODULE_IDS,
  MODULE_STATUS,
  hiddenModuleIdsWithOwners,
  type AppModuleId,
} from '../src/app/moduleHiderIds';
import {
  MODULE_CHANGELOG_COPY,
  analyzeChangelog,
  applyChangelogFixes,
  changelogLineMentionsTerms,
  type HiddenModuleChangelogEntry,
} from '../src/app/moduleChangelog';

const ROOT = process.cwd();
const CHANGELOG = path.join(ROOT, 'CHANGELOG.md');
const FASTLANE_DIR = path.join(ROOT, 'fastlane/metadata/android/en-US/changelogs');
const write = process.argv.includes('--write') && process.env.A35_BASELINE_WRITE === '1';
if (process.argv.includes('--write') && process.env.A35_BASELINE_WRITE !== '1') {
  console.error('[changelog:modules] FAIL — baseline was not rewritten: --write requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.');
  process.exit(1);
}

const problems: string[] = [];

function knownEntries(): HiddenModuleChangelogEntry[] {
  const entries: HiddenModuleChangelogEntry[] = [];
  for (const id of Object.keys(MODULE_CHANGELOG_COPY) as AppModuleId[]) {
    const copy = MODULE_CHANGELOG_COPY[id];
    if (copy) entries.push({ id, label: copy.label, terms: copy.terms });
  }
  return entries;
}

function hiddenEntries(): HiddenModuleChangelogEntry[] {
  const entries: HiddenModuleChangelogEntry[] = [];
  // The same ownership rule the runtime and the build use: hiding `admin` also hides the Prompts
  // Directory, the Suggestion Backlog, the Hide Module Helper and the Workflows page, so a release
  // note may not advertise any of them either.
  for (const id of hiddenModuleIdsWithOwners(HIDDEN_MODULE_IDS)) {
    const copy = MODULE_CHANGELOG_COPY[id];
    if (!copy) {
      problems.push(
        `\`${id}\` is hidden but has no \`MODULE_CHANGELOG_COPY\` entry — add the words a release note would use for it in \`src/app/moduleChangelog.ts\`, so the changelog can be checked.`
      );
      continue;
    }
    entries.push({ id, label: copy.label, terms: copy.terms });
  }
  return entries;
}

/** The Fastlane blurb a release is about to publish: the highest-numbered changelog file. */
function newestFastlaneChangelog(): string | null {
  if (!fs.existsSync(FASTLANE_DIR)) return null;
  const files = fs
    .readdirSync(FASTLANE_DIR)
    .filter((name) => /^\d+\.txt$/.test(name))
    .sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10));
  return files.length > 0 ? path.join(FASTLANE_DIR, files[files.length - 1]) : null;
}

const hidden = hiddenEntries();

if (write && problems.length > 0) {
  console.error('[changelog:modules] FAIL — cannot rewrite the changelog yet:');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

if (!fs.existsSync(CHANGELOG)) {
  problems.push('CHANGELOG.md is missing — the release note is what this gate reads.');
} else {
  const text = fs.readFileSync(CHANGELOG, 'utf8');
  if (write) {
    const result = applyChangelogFixes(text, hidden, knownEntries());
    if (result.text !== text) fs.writeFileSync(CHANGELOG, result.text, 'utf8');
    for (const bullet of result.removedBullets) {
      console.log(`[changelog:modules] removed: ${bullet}`);
    }
    for (const id of result.notedModules) {
      console.log(`[changelog:modules] noted as not in this build: ${id}`);
    }
    if (result.text === text) console.log('[changelog:modules] CHANGELOG.md already matched the hide list.');
  } else {
    const analysis = analyzeChangelog(text, hidden);
    if (!analysis.hasHiddenNoteSection) {
      problems.push(
        'the newest release has no "Not in this release"-style heading — add one, or run `npm run changelog:modules -- --write` to create it.'
      );
    }
    for (const advert of analysis.advertised) {
      problems.push(
        `CHANGELOG.md:${advert.lineNumber} advertises hidden module \`${advert.moduleId}\`: "${advert.line}"`
      );
    }
    for (const id of analysis.undeclared) {
      problems.push(
        `CHANGELOG.md never says \`${id}\` is missing from this build (expected a bullet naming \`${id}\` under the newest release's "Not in this release")`
      );
    }
  }
}

const fastlane = newestFastlaneChangelog();
if (fastlane) {
  const lines = fs.readFileSync(fastlane, 'utf8').split(/\r?\n/);
  const kept: string[] = [];
  for (const line of lines) {
    const hit = hidden.find((entry) => changelogLineMentionsTerms(line, entry.terms));
    if (hit) {
      if (write) {
        console.log(`[changelog:modules] removed from ${path.basename(fastlane)}: ${line.trim()}`);
        continue;
      }
      problems.push(
        `${path.relative(ROOT, fastlane)} advertises hidden module \`${hit.id}\`: "${line.trim().slice(0, 120)}"`
      );
    }
    kept.push(line);
  }
  if (write && kept.join('\n') !== lines.join('\n')) {
    fs.writeFileSync(fastlane, kept.join('\n'), 'utf8');
  }
}

if (write) {
  console.log(
    `[changelog:modules] WROTE — ${hidden.length} hidden module(s) reconciled with CHANGELOG.md. Run \`npm run verify:changelog-modules\` to confirm.`
  );
  process.exit(0);
}

if (problems.length > 0) {
  console.error(`[verify:changelog-modules] FAIL — ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error(
    '  Fix: run `npm run changelog:modules -- --write` to strip the lines and add the notes, then read the diff.'
  );
  process.exit(1);
}

const hiddenLabel = hidden.length === 0 ? 'no hidden modules' : `${hidden.length} hidden module(s)`;
console.log(
  `[verify:changelog-modules] PASS — ${hiddenLabel} against ${Object.keys(MODULE_STATUS).length} registered module(s): the newest release neither advertises a hidden one nor omits one.`
);
