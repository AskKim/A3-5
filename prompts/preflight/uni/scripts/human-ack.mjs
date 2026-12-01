#!/usr/bin/env node
// prompts/preflight/uni/scripts/human-ack.mjs — the owner-check queue
//
// PART 1 — FOR HUMANS: The release steps only a person can do no longer stop the preflight run.
// Their checks become a tickable list in docs/HUMAN_ACK.md, and the release workflow you press by
// hand prints whatever is still unticked and waits for you before it builds.
// PART 2 — FOR AI / DEVELOPERS: the item extractor, renderer and open-item rule below; the CLI
// (`--list`, `--check`, `--render`, `--verify`, `sign`) runs only when this file is executed.
//
// A step that declares `human_signoff` used to hold the resume cursor, so the release tail could
// never finish and a run could never print COMPLETE. The signature was also in the wrong place:
// publishing is a manual workflow_dispatch, so the gate belongs on that button, not on an agent
// that cannot press it.
//
// A gated step therefore records `awaiting_human` and moves on, and its items live here:
//   - `docs/HUMAN_ACK.md` is rendered from the prompt modules' HUMAN_ITEMS blocks, one row per
//     item, ticked when the owner signs it off;
//   - an item is *open* while the step it belongs to carries an `awaiting_human` entry for the
//     state's branch and version and no sign-off is recorded;
//   - `--check` is the release workflow's gate: it prints the open items (and writes them to the
//     run's step summary) and exits 1 unless the dispatch ticked `allow_unacked`;
//   - `sign HUM-3 --note "…"` is the one command that closes a row.
//
// The rendered doc is a function of the prompt modules and the sign-off file only — never of the
// state file — so it does not churn every time another branch writes a run, and `--verify` can hold
// it to a fresh render.
//
// The CLI runs only when this file is executed directly: `preflight-log.mjs` and
// `preflight-state.mjs` import it for `collectItems`, `openItems` and `signItemsOfStep`.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

const PROMPT_ROOT = 'prompts/preflight/uni';
const MANIFEST_PATH = `${PROMPT_ROOT}/manifest/preflight.manifest.json`;
const STATE_PATH = 'docs/handoff-state.json';
const DOC_PATH = 'docs/HUMAN_ACK.md';
const SIGNOFF_PATH = 'docs/human-ack-signoffs.json';

const ITEMS_BLOCK = /<!--\s*HUMAN_ITEMS_START\s*-->([\s\S]*?)<!--\s*HUMAN_ITEMS_END\s*-->/;
const ITEM_LINE = /^\s*-\s*\[( |x|X)\]\s*(HUM-\d+)\s+[—–:-]\s+(.+?)\s*$/;
const ID = /^HUM-\d+$/;

function readJson(path, fallback) {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, 'utf8'));
}

/** Manifest steps, which name the prompt module each gated step reads. */
export function manifestSteps() {
  const manifest = readJson(MANIFEST_PATH, { steps: [] });
  return Array.isArray(manifest.steps) ? manifest.steps : [];
}

/**
 * Every owner-check item declared by a `human_signoff` step.
 *
 * The items are declared once, in the prompt module the person actually reads, between
 * `HUMAN_ITEMS_START` and `HUMAN_ITEMS_END`. Duplicating them in the manifest or the rendered doc
 * is how a checklist starts asking for something the guide no longer says.
 */
export function collectItems(steps = manifestSteps()) {
  const items = [];
  const seen = new Set();
  for (const step of steps) {
    if (!step.human_signoff) continue;
    const file = `${PROMPT_ROOT}/${step.file}`;
    if (!existsSync(file)) throw new Error(`${step.id}: prompt module ${file} is missing`);
    const block = ITEMS_BLOCK.exec(readFileSync(file, 'utf8'));
    if (!block) {
      throw new Error(`${step.id}: ${file} has no HUMAN_ITEMS_START/END block`);
    }
    for (const line of block[1].split('\n')) {
      if (!line.trim()) continue;
      const match = ITEM_LINE.exec(line);
      if (!match) {
        throw new Error(`${step.id}: unreadable owner-check line in ${file}: ${line.trim()}`);
      }
      const [, , id, text] = match;
      if (!ID.test(id)) throw new Error(`${step.id}: owner-check id "${id}" must look like HUM-1`);
      if (seen.has(id)) throw new Error(`duplicate owner-check id ${id}`);
      seen.add(id);
      items.push({ id, text, step_id: step.id, file });
    }
  }
  return items;
}

/** The sign-off record. One row per item id, deliberately not per branch or version. */
export function readSignoffs() {
  const parsed = readJson(SIGNOFF_PATH, { schema_version: 1, signoffs: {} });
  return {
    schema_version: 1,
    signoffs: parsed && typeof parsed.signoffs === 'object' ? parsed.signoffs : {},
  };
}

/** Step ids that this run recorded as `awaiting_human` for the state's branch and version. */
function queuedStepIds(state) {
  const ids = new Set();
  const branch = state?.active_branch;
  const version = state?.target_version;
  for (const entry of Array.isArray(state?.history) ? state.history : []) {
    if (
      entry &&
      entry.status === 'awaiting_human' &&
      entry.branch === branch &&
      entry.version === version
    ) {
      ids.add(entry.step_id);
    }
  }
  return ids;
}

/**
 * Items this branch and version have reached but the owner has not signed off.
 *
 * An item exists from the moment it is written, but it is only *waiting* once a run logged its
 * step — a checklist that shouts about the whole release on day one is noise, not a reminder.
 */
export function openItems(state, items = collectItems(), signoffs = readSignoffs()) {
  const queued = queuedStepIds(state);
  return items.filter((item) => queued.has(item.step_id) && !signoffs.signoffs[item.id]);
}

/** Render the committed checklist. Ticks come from the sign-off file, text from the modules. */
export function renderDoc(items = collectItems(), signoffs = readSignoffs()) {
  const signed = items.filter((item) => signoffs.signoffs[item.id]).length;
  const byStep = new Map();
  for (const item of items) {
    if (!byStep.has(item.step_id)) byStep.set(item.step_id, []);
    byStep.get(item.step_id).push(item);
  }
  const lines = [
    '# Owner Checks',
    '',
    '<!-- Generated by `prompts/preflight/uni/scripts/human-ack.mjs --render`. Do not edit this',
    'file by hand: the items come from the HUMAN_ITEMS blocks in the prompt modules, and the ticks',
    'come from `docs/human-ack-signoffs.json` via `npm run human-ack -- sign <id>`. -->',
    '',
    'Every row here needs a person: a real device, a printed PDF, a dashboard only you can sign',
    'into. These checks used to stop the preflight run. Now the run finishes and the rows wait —',
    'and `.github/workflows/release.yml` prints whatever is still open at the moment you press it,',
    'then stops unless you tick `allow_unacked` on the dispatch.',
    '',
    'Tick one:',
    '',
    '```',
    'npm run human-ack -- sign HUM-1 --note "checked on my phone"',
    '```',
    '',
    `**Signed off: ${signed} of ${items.length}.**`,
    '',
  ];
  for (const [stepId, stepItems] of byStep) {
    lines.push(`## \`${stepId}\` — \`${stepItems[0].file}\``, '');
    for (const item of stepItems) {
      const mark = signoffs.signoffs[item.id] ? 'x' : ' ';
      lines.push(`- [${mark}] **${item.id}** — ${item.text}`);
    }
    lines.push('');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

const REGISTER_PATH = 'src/domain/humanAttentionRegister.ts';
const REGION_START = '// HUMAN_OWNER_CHECKS_START';
const REGION_END = '// HUMAN_OWNER_CHECKS_END';

/**
 * The generated half of the domain register. `src/domain/humanAttentionRegister.ts` keeps the ids
 * and this region keeps their labels, so a wording edit happens in the prompt module a person reads
 * and nowhere else — the register is regenerated, never retyped, and a second copy cannot drift.
 */
export function renderOwnerChecksRegion(items = collectItems()) {
  const rows = items.map((item) => {
    const label = item.text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    return `  { id: '${item.id}', label: '${label}' },`;
  });
  return [
    REGION_START,
    '// Generated by `npm run human-ack -- --render` from the HUMAN_ITEMS blocks in the prompt',
    '// modules; the gate refuses a hand-edited region. Change a check in its prompt module instead.',
    'export const HUMAN_REGISTER_OWNER_CHECKS: readonly HumanOwnerCheck[] = Object.freeze([',
    ...rows,
    ']);',
    REGION_END,
  ].join('\n');
}

/** Rewrites the generated region in place, leaving every hand-written line around it untouched. */
export function writeOwnerChecksRegion(items = collectItems()) {
  const text = readFileSync(REGISTER_PATH, 'utf8');
  const start = text.indexOf(REGION_START);
  const end = text.indexOf(REGION_END);
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`${REGISTER_PATH} has no ${REGION_START} / ${REGION_END} region`);
  }
  const next = `${text.slice(0, start)}${renderOwnerChecksRegion(items)}${text.slice(end + REGION_END.length)}`;
  if (next !== text) writeFileSync(REGISTER_PATH, next, 'utf8');
  return next !== text;
}

function renderDocFile() {
  const doc = renderDoc();
  mkdirSync(dirname(DOC_PATH), { recursive: true });
  writeFileSync(DOC_PATH, doc, 'utf8');
  return doc;
}

/**
 * Sign every item of one step at once.
 *
 * `preflight-log.mjs --human-signoff` means the person did those checks on the spot, so the rows
 * must be ticked at the same moment. Otherwise a step could read `completed` while its own
 * checklist still showed open rows, and the two records would drift.
 */
export function signItemsOfStep(stepId, by, note) {
  const stepItems = collectItems().filter((item) => item.step_id === stepId);
  if (stepItems.length === 0) return 0;
  const record = readSignoffs();
  const signedAt = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  for (const item of stepItems) {
    record.signoffs[item.id] = {
      signed_off_by: by,
      signed_at: signedAt,
      ...(note ? { note } : {}),
    };
  }
  mkdirSync(dirname(SIGNOFF_PATH), { recursive: true });
  writeFileSync(SIGNOFF_PATH, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  renderDocFile();
  return stepItems.length;
}

const COMMANDS = new Set(['sign', '--list', '--check', '--render', '--verify']);

function main(argv) {
  const getArg = (flag) => {
    const i = argv.indexOf(flag);
    return i !== -1 && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')
      ? argv[i + 1]
      : null;
  };
  const flagValue = (flag) => {
    const value = getArg(flag);
    return value !== null && value !== '' && value !== 'false' && value !== '0';
  };

  const command = argv.find((arg) => COMMANDS.has(arg)) ?? '--list';
  const state = readJson(STATE_PATH, null);
  const items = collectItems();
  const signoffs = readSignoffs();

  if (command === '--render') {
    renderDocFile();
    const registerChanged = writeOwnerChecksRegion(items);
    console.log(`HUMAN_ACK_RENDERED [${DOC_PATH}]: ${items.length} item(s) from the prompt modules.`);
    console.log(
      `HUMAN_ACK_REGISTER [${REGISTER_PATH}]: ${registerChanged ? 'rewritten' : 'already current'}.`
    );
    process.exit(0);
  }

  if (command === '--verify') {
    const expected = renderDoc(items, signoffs);
    const actual = existsSync(DOC_PATH) ? readFileSync(DOC_PATH, 'utf8') : null;
    if (actual !== expected) {
      console.error(
        `HUMAN_ACK_STALE: ${DOC_PATH} does not match a fresh render. Run \`npm run human-ack -- --render\` and commit the result; never edit the file by hand.`
      );
      process.exit(1);
    }
    console.log(`HUMAN_ACK_OK [${items.length} item(s)]: the committed checklist matches its sources.`);
    process.exit(0);
  }

  if (command === 'sign') {
    const id = argv[argv.indexOf('sign') + 1];
    if (!id || !ID.test(id)) {
      console.error('Usage: human-ack.mjs sign <HUM-1> [--note "<what you checked>"] [--by "<who>"]');
      process.exit(1);
    }
    if (!items.some((item) => item.id === id)) {
      console.error(
        `HUMAN_ACK_UNKNOWN [${id}]: no such item. Known ids: ${items.map((item) => item.id).join(', ') || 'none'}.`
      );
      process.exit(1);
    }
    const note = getArg('--note');
    const by = getArg('--by') ?? 'owner';
    signoffs.signoffs[id] = {
      signed_off_by: by,
      signed_at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
      ...(note ? { note } : {}),
    };
    mkdirSync(dirname(SIGNOFF_PATH), { recursive: true });
    writeFileSync(SIGNOFF_PATH, `${JSON.stringify(signoffs, null, 2)}\n`, 'utf8');
    renderDocFile();
    const item = items.find((candidate) => candidate.id === id);
    console.log(`HUMAN_ACK_SIGNED [${id}]: ${item.step_id} — "${item.text}"`);
    console.log(`  Recorded in ${SIGNOFF_PATH}; ${DOC_PATH} re-rendered.`);
    process.exit(0);
  }

  if (command === '--check') {
    if (!state) {
      console.log(`HUMAN_ACK_OK [no state]: ${STATE_PATH} is absent, so nothing is queued.`);
      process.exit(0);
    }
    const open = openItems(state, items, signoffs);
    const where = `${state.active_branch} @ ${state.target_version}`;
    if (open.length === 0) {
      console.log(`HUMAN_ACK_OK [${where}]: no owner checks are open.`);
      process.exit(0);
    }
    const allow = flagValue('--allow-unacked');
    const heading = allow ? 'HUMAN_ACK_ALLOWED' : 'HUMAN_ACK_OPEN';
    console.log(
      `${heading} [${where}]: ${open.length} owner check(s) have not been signed off in ${DOC_PATH}.`
    );
    for (const item of open) console.log(`  ${item.id}  ${item.step_id}  ${item.text}`);
    console.log(`  Sign one: npm run human-ack -- sign ${open[0].id} --note "<what you checked>"`);

    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary) {
      const rows = open
        .map((item) => `| ${item.id} | \`${item.step_id}\` | ${item.text} |`)
        .join('\n');
      writeFileSync(
        summary,
        [
          `## Owner checks still open (${open.length})`,
          '',
          allow
            ? 'This dispatch ticked `allow_unacked`, so the release continues with these unsigned.'
            : 'This release stopped before building. Sign them off, or re-run the dispatch with `allow_unacked`.',
          '',
          '| Item | Step | Check |',
          '| --- | --- | --- |',
          rows,
          '',
          `Full list: \`${DOC_PATH}\`.`,
          '',
        ].join('\n'),
        { flag: 'a' }
      );
    }
    if (allow) {
      console.log('  Releasing anyway: `allow_unacked` was set on this dispatch.');
      process.exit(0);
    }
    console.error('  The release did not start. Tick the items, or re-run with `allow_unacked`.');
    process.exit(1);
  }

  if (command === '--list') {
    const open = state ? openItems(state, items, signoffs) : [];
    for (const item of items) {
      const signed = Boolean(signoffs.signoffs[item.id]);
      const waiting = open.some((candidate) => candidate.id === item.id);
      const status = signed ? 'signed' : waiting ? 'open' : 'not reached';
      console.log(`${item.id}\t${status}\t${item.step_id}\t${item.text}`);
    }
    const signed = items.filter((item) => signoffs.signoffs[item.id]).length;
    const where = state ? `${state.active_branch} @ ${state.target_version}` : 'no state';
    console.log(
      `\n${DOC_PATH}: ${signed} of ${items.length} signed, ${open.length} waiting (${where}).`
    );
    process.exit(0);
  }

  console.error(
    'Usage: human-ack.mjs [--list | --check [--allow-unacked <true|false>] | --render | --verify | sign <HUM-1> [--note "<text>"] [--by "<who>"]]'
  );
  process.exit(1);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main(process.argv.slice(2));
}
