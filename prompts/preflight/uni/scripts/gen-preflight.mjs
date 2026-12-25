#!/usr/bin/env node
//
// PART 1 — FOR HUMANS: Generates the launcher steps from the preflight manifest, so the checklist has one source of truth.
// PART 2 — FOR AI / DEVELOPERS:
//
// SPDX-FileCopyrightText: 2024-2026 AskKim
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// prompts/preflight/uni/scripts/gen-preflight.mjs — the preflight generator.
//
// `prompts/preflight/uni/manifest/preflight.manifest.json` is the single source of truth for which
// steps exist, which prompt file each one runs, which phase owns it, and whether it runs once or
// stays reusable. Everything else that lists steps is rendered from it here:
//
//   - the launcher's two step blocks (every line is always rendered armed; nothing retires in place)
//   - the launcher's module summary line
//   - the launcher's release-track step blocks in both phases
//   - pf-launcher-wiring.md
//   - templates/pf-launcher-clean.md (a copy of the launcher, every step armed)
//
// Nothing else may list steps by hand. `--check` fails when a generated file has drifted, which is
// what used to happen silently when the launcher and the manifest were edited separately.
//
// Zero dependencies: node built-ins only, on purpose (it must run inside a sandboxed AI Studio).

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = 'prompts/preflight/uni';
const MANIFEST = `${ROOT}/manifest/preflight.manifest.json`;
const WIRING = `${ROOT}/pf-launcher-wiring.md`;
const LAUNCHER = `${ROOT}/pf-launcher.md`;
const TEMPLATE = `${ROOT}/templates/pf-launcher-clean.md`;

export const PHASES = ['A', 'B'];
// Ordered runner brackets per phase: the first entry is the preferred agent, and `freebuff` appears
// in both because it has a shell (so it can run Phase B work) at zero marginal cost (so it is an
// acceptable Phase A runner too). Order is a cost/preference decision the owners made, not a probe.
export const RUNNERS = new Set(['ai-studio', 'antigravity', 'freebuff']);
// Exactly two step types. "Once per release" is not a third type: the duplicate guard in
// docs/preflight-state.json already skips a REUSABLE step completed for the same branch + version +
// HEAD, so a separate PER_RELEASE class only forced every consumer to branch on a third case.
export const TYPES = new Set(['FIRST_TIME', 'REUSABLE']);
// Two tracks, one launcher. `preflight` is the sweep that runs for any piece of work and always
// finishes on its own; `release` is the tail that only runs when cutting a release, because it ends
// in decisions only the owner can make. Keeping them in one manifest and one launcher means neither
// can drift from the other, and a step still cannot be listed by hand anywhere.
export const TRACKS = new Set(['preflight', 'release']);
export const trackOf = (step) => step.track ?? 'preflight';

// A launcher never rewrites itself: there is no retired-line marker any more. This pattern only
// exists so the lint can refuse a step line that still carries the removed self-rewrite marker.
export const RETIRED_MARKER = /^\s*-\s*\[SINGLE-USE-COMPLETED:/;

const LABEL = { FIRST_TIME: 'FIRST-TIME-SINGLE-USE', REUSABLE: 'REUSABLE' };

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

export function validateManifest(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.steps)) {
    return ['manifest must be an object with a `steps` array'];
  }
  const errors = [];
  const seen = new Set();
  data.steps.forEach((step, idx) => {
    if (!step || typeof step !== 'object') {
      errors.push(`steps[${idx}] must be an object`);
      return;
    }
    for (const key of ['id', 'file', 'type', 'phase', 'instruction', 'description']) {
      if (typeof step[key] !== 'string' || !step[key].trim()) {
        errors.push(`steps[${idx}].${key} must be a non-empty string`);
      }
    }
    if (!Array.isArray(step.runners) || step.runners.length === 0) {
      errors.push(`steps[${idx}].runners must be a non-empty array`);
    } else {
      for (const runner of step.runners) {
        if (!RUNNERS.has(runner)) {
          errors.push(`steps[${idx}].runners has unknown runner "${runner}" (${[...RUNNERS].join(' | ')})`);
        }
      }
      // Phase A must be runnable without a shell, so it can never list antigravity alone; Phase B
      // needs one, so it can never list ai-studio.
      if (step.phase === 'A' && step.runners.includes('antigravity') && !step.runners.includes('ai-studio')) {
        errors.push(`steps[${idx}] is Phase A but only offers antigravity`);
      }
      if (step.phase === 'B' && step.runners.includes('ai-studio')) {
        errors.push(`steps[${idx}] is Phase B but offers ai-studio, which has no shell or git`);
      }
    }
    if (typeof step.type === 'string' && !TYPES.has(step.type)) {
      errors.push(`steps[${idx}].type "${step.type}" must be ${[...TYPES].join(' | ')}`);
    }
    if (step.track !== undefined && !TRACKS.has(step.track)) {
      errors.push(`steps[${idx}].track "${step.track}" must be ${[...TRACKS].join(' | ')}`);
    }
    // Human gates are gone from the preflight: a step completes on the evidence its runner
    // recorded, and no declaration may put a signature back in front of the run.
    if (step.human_signoff === true) {
      errors.push(`steps[${idx}] declares human_signoff, but the preflight has no human gates`);
    }
    if (typeof step.phase === 'string' && !PHASES.includes(step.phase)) {
      errors.push(`steps[${idx}].phase "${step.phase}" must be A | B`);
    }
    if (typeof step.id === 'string') {
      if (seen.has(step.id)) errors.push(`duplicate step id: ${step.id}`);
      seen.add(step.id);
    }
  });
  return errors;
}

function renderStep(step) {
  const file = `prompts/preflight/uni/${step.file}`;
  const releaseTag = trackOf(step) === 'release' ? ' `[RELEASE-ONLY]`' : '';
  const head = `- [ ]${releaseTag} \`[${LABEL[step.type]}]\` \`[${step.runners.join(' | ')}]\` \`step_id: ${step.id}\` — \`${file}\``;
  return `${head} (${step.instruction}).`;
}

function renderModuleSummary(data) {
  const sweep = data.steps.filter((s) => trackOf(s) === 'preflight');
  const release = data.steps.filter((s) => trackOf(s) === 'release');
  const phaseA = sweep.filter((s) => s.phase === 'A').length;
  const phaseB = sweep.filter((s) => s.phase === 'B').length;
  const relA = release.filter((s) => s.phase === 'A').length;
  const relB = release.filter((s) => s.phase === 'B').length;
  return (
    `- **All ${sweep.length + release.length + 1} Paired Modules (\`prompts/preflight/uni/run/\` <-> \`prompts/preflight/uni/run/read/*-readme.md\`):** ` +
    `1 shared guardrail (\`guardrails.md\`) + ${sweep.length} sweep steps (${phaseA} Phase A, ${phaseB} Phase B) + ` +
    `${release.length} release-track steps (${relA} Phase A, ${relB} Phase B) in this one launcher. ` +
    'Release-track steps open only when cutting a release, after the sweep is complete. ' +
    'The authoritative table is generated into `prompts/preflight/uni/pf-launcher-wiring.md`; never list steps by hand here.'
  );
}

function replaceRegion(text, start, end, body) {
  const startIdx = text.indexOf(start);
  if (startIdx === -1) throw new Error(`launcher is missing the ${start} marker`);
  const endIdx = text.indexOf(end, startIdx + start.length);
  if (endIdx === -1) throw new Error(`launcher is missing the ${end} marker`);
  return `${text.slice(0, startIdx + start.length)}\n${body}\n${text.slice(endIdx)}`;
}

export function renderLauncher(text, data) {
  let out = text;
  for (const phase of PHASES) {
    const body = data.steps
      .filter((step) => trackOf(step) === 'preflight' && step.phase === phase)
      .map((step) => renderStep(step))
      .join('\n');
    out = replaceRegion(
      out,
      `<!-- PHASE_${phase}_STEPS_START -->`,
      `<!-- PHASE_${phase}_STEPS_END -->`,
      body
    );
    const releaseBody = data.steps
      .filter((step) => trackOf(step) === 'release' && step.phase === phase)
      .map((step) => renderStep(step))
      .join('\n');
    out = replaceRegion(
      out,
      `<!-- PHASE_${phase}_RELEASE_STEPS_START -->`,
      `<!-- PHASE_${phase}_RELEASE_STEPS_END -->`,
      releaseBody
    );
  }
  // A one-shot token replacement silently stops updating once the token is consumed (that is how
  // the summary kept stale 8/10 counts after the phases moved), so the summary is a region too.
  return replaceRegion(
    out,
    '<!-- MODULE_SUMMARY_START -->',
    '<!-- MODULE_SUMMARY_END -->',
    renderModuleSummary(data)
  );
}

export function renderTemplate(launcherText, _data) {
  // No step ever retires in place, so the armed launcher IS the pristine template.
  return launcherText;
}

export function renderWiring(data) {
  const rows = data.steps
    .map(
      (step) =>
        `| ${step.id} | ${trackOf(step)} | \`${step.file}\` | ${step.type} | ${step.phase} | ${step.runners.join(' → ')} |`
    )
    .join('\n');
  return [
    '<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->',
    '<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->',
    '',
    '# Preflight Launcher Wiring Guide',
    '',
    '> Generated by `prompts/preflight/uni/scripts/gen-preflight.mjs` from',
    '> `prompts/preflight/uni/manifest/preflight.manifest.json`. Do not edit by hand: run',
    '> `npm run preflight:gen -- --write`, and `npm run preflight:lint` fails on drift.',
    '',
    '| Step ID | Track | Prompt File | Type | Phase | Runners (preferred first) |',
    '|---|---|---|---|---|---|',
    rows,
    '',
    '## Step Types',
    '',
    '- **FIRST_TIME** is setup work: it is recorded once per branch and version in',
    '  `docs/preflight-state.json`.',
    '- **REUSABLE** runs again on every sweep that reaches it.',
    '',
    'The launcher never rewrites itself. Every step line stays armed, and the duplicate guard',
    'reads `docs/preflight-state.json`: a step with a `completed` entry for the same branch +',
    'version + HEAD is skipped with the completion timestamp. There is no third class for work',
    'that happens once per release, and no retired-line marker of any kind.',
    '',
    '## The Two Tracks',
    '',
    '- **preflight** — the sweep in `pf-launcher.md`. It runs for any piece of work and always',
    '  reaches the end. Its steps fill the Phase A and Phase B blocks.',
    '- **release** — the tail in the same `pf-launcher.md`, under each phase block. It only runs',
    '  when cutting a release, because it ends in decisions a person has to make. `preflight-log.mjs`',
    '  refuses a release step with `RELEASE_BLOCKED` until every sweep step has a `completed` entry',
    '  for the same branch and version. The preflight has no human gates: a step records',
    '  `completed` on its own evidence.',
    '',
    '## Phase Routing And Runner Brackets',
    '',
    'The phase is decided by the **minimum environment a step needs**, never by who is cheapest:',
    '',
    '- **Phase A** needs no environment access at all: no git, no `npm`, no `dist/`, no device.',
    '  Only file reads and file edits. A sandboxed browser AI can run it.',
    '- **Phase B** needs some of it: git history, installs, build output, CI status, the native',
    '  wrapper, or the running app.',
    '',
    'Each step then carries an ordered **runner bracket**. First listed is preferred, and the order',
    'is the front-loading rule: put the work on the cheapest runner that can finish it.',
    '',
    '- `ai-studio | freebuff` — the sandbox tier. AI Studio is preferred because it is the cheapest;',
    '  `freebuff` is the fallback when a sandbox cannot finish the step.',
    '- `antigravity | freebuff` — the local tier. Antigravity is preferred where the device, the',
    '  native SDK, or the owner\'s own data is required; `freebuff` may run the shell/git/build',
    '  subset and must defer anything on-device.',
    '',
    '`freebuff` is named in both brackets because it is a shell-capable cloud runner at no marginal',
    'cost: able to take Phase B work, acceptable for Phase A, and never allowed to claim a step it',
    'cannot finish end to end.',
    '',
  ].join('\n');
}

/** Render every derived file, keyed by workspace-relative path. */
export function renderAll() {
  const data = JSON.parse(read(MANIFEST));
  const errors = validateManifest(data);
  if (errors.length > 0) throw new Error(`manifest validation failed: ${errors.join('; ')}`);
  const launcher = renderLauncher(read(LAUNCHER), data);
  return new Map([
    [LAUNCHER, launcher],
    [TEMPLATE, renderTemplate(launcher, data)],
    [WIRING, renderWiring(data)],
  ]);
}

function main() {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const check = args.includes('--check');

  let rendered;
  try {
    rendered = renderAll();
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }

  const drift = [];
  for (const [file, expected] of rendered) {
    const actual = fs.existsSync(file) ? read(file) : null;
    if (actual === expected) continue;
    drift.push(`${file} (${actual === null ? 'missing' : 'stale'})`);
    if (write) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, expected, 'utf8');
    }
  }

  const steps = JSON.parse(read(MANIFEST)).steps;
  if (check && drift.length > 0) {
    console.error(`PREFLIGHT_GEN_STALE:\n${drift.map((d) => `- ${d}`).join('\n')}`);
    process.exit(1);
  }
  if (write) {
    console.log(`Preflight generated ${drift.length} file(s) from ${steps.length} manifest steps.`);
    return;
  }
  console.log(
    drift.length === 0
      ? `Preflight manifest valid (${steps.length} steps); generated files in sync.`
      : `Preflight manifest valid (${steps.length} steps); drifted: ${drift.join(', ')}. Run with --write.`
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
