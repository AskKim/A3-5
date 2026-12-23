/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: This module reads the claim files in `AskKim/staging` `claims/`. Each chat
 * writes its own file, named from its chat id (`freebuff-<chat id>.md`), and names the holder type
 * (`work-chat` or `buffy`), the plan it holds (always a whole plan), and its heartbeat. A work-chat
 * hold lasts 8 hours after the heartbeat and a Buffy hold lasts 1 hour; a hold past its own time is
 * stale and may be taken over. Two live files for the same plan are a conflict and the message names
 * both files. A row-only hold is rejected: rows are never claimed one at a time. Old
 * one-file-per-plan claims still on staging are read as whole-plan claims until their holder moves
 * them to a chat file.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Staging claims reader (`scripts/lib/stagingClaims.ts`, used by `scripts/verify-claims.ts`).
 *
 *   - A per-chat claim file is `claims/<chat slug>.md`, where the slug is the `chat` field with
 *     runs outside `[A-Za-z0-9]` changed to `-` (so `freebuff/abc` is `freebuff-abc.md`). It needs
 *     `who`, `chat`, `holder` (`work-chat` or `buffy`), `claimed`, `heartbeat`, and a non-empty
 *     `holds:` list. Each hold is `- plan: <plan file>` with `row: *`; any other `row` value is a
 *     problem (`hold N must use row: * — rows are not claimed one at a time`).
 *   - A legacy plan-named claim file (`*.yaml.md` or `*.yml.md`) is read from its `who`, `chat`,
 *     `claimed` and `heartbeat` lines; the plan is the file name without `.md`, the row is `*`, and
 *     the holder is `buffy` when `who` is `buffy`, else `work-chat`.
 *   - Times are UTC `YYYY-MM-DDTHH:MM:SSZ`. A hold is live while `now < heartbeat + hold`; at or
 *     after that instant it is takeable. The hold lengths are fixed: `WORK_CHAT_HOLD_HOURS = 8`
 *     and `BUFFY_HOLD_HOURS = 1`.
 *   - Two live holds in different files conflict when they name the same plan; a plan is always
 *     held whole. A stale hold never conflicts; it is listed as takeable.
 *   - `README.md` is skipped. The module never writes a file.
 */
import fs from 'node:fs';
import path from 'node:path';

/** How long a work-chat claim holds after its heartbeat. */
export const WORK_CHAT_HOLD_HOURS = 8;
/** How long a Buffy claim holds after its heartbeat. */
export const BUFFY_HOLD_HOURS = 1;
/** The only row value a hold may use; it covers the whole plan. */
export const WHOLE_PLAN_ROW = '*';

export type ClaimHolder = 'work-chat' | 'buffy';

const HOLD_MS: Readonly<Record<ClaimHolder, number>> = {
  'work-chat': WORK_CHAT_HOLD_HOURS * 60 * 60 * 1000,
  buffy: BUFFY_HOLD_HOURS * 60 * 60 * 1000,
};
export const HOLD_HOURS: Readonly<Record<ClaimHolder, number>> = {
  'work-chat': WORK_CHAT_HOLD_HOURS,
  buffy: BUFFY_HOLD_HOURS,
};

const UTC_STAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const KEY_VALUE = /^([A-Za-z_]+):\s*(.*)$/;
const LIST_ITEM = /^-\s*([A-Za-z_]+):\s*(.*)$/;

export interface ClaimHold {
  /** Claim file name inside `claims/`. */
  readonly file: string;
  readonly plan: string;
  readonly row: string;
  readonly holder: ClaimHolder;
  readonly who: string;
  readonly chat: string;
  readonly claimed: string;
  readonly heartbeat: string;
  readonly expiresMs: number;
  readonly live: boolean;
}

export interface StagingClaimsResult {
  readonly filesRead: number;
  readonly claimsRead: number;
  readonly holds: readonly ClaimHold[];
  readonly live: readonly ClaimHold[];
  readonly takeable: readonly ClaimHold[];
  readonly problems: readonly string[];
  readonly summary: string;
}

/** The claim file name one chat id must use. */
export function chatClaimFileName(chat: string): string {
  const slug = chat
    .trim()
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug}.md`;
}

function isLegacyPlanFile(fileName: string): boolean {
  return /\.ya?ml\.md$/i.test(fileName);
}

function parseUtcStamp(value: string): number | null {
  if (!UTC_STAMP.test(value)) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function isHolder(value: string): value is ClaimHolder {
  return value === 'work-chat' || value === 'buffy';
}

interface ParsedFile {
  readonly holds: ClaimHold[];
  readonly problems: string[];
  readonly isClaim: boolean;
}

/** Parse one claim file's text. Pure; exposed for tests and for the CLI. */
export function parseClaimFile(fileName: string, text: string, nowMs: number): ParsedFile {
  const problems: string[] = [];
  const legacy = isLegacyPlanFile(fileName);
  const label = `claims/${fileName}`;
  const fields: Record<string, string> = {};
  const rawHolds: Array<Record<string, string>> = [];
  let section: 'top' | 'holds' = 'top';
  let current: Record<string, string> | null = null;

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    if (!legacy && trimmed === 'holds:') {
      section = 'holds';
      continue;
    }
    if (section === 'holds') {
      const item = LIST_ITEM.exec(trimmed);
      if (item !== null) {
        if (current !== null) rawHolds.push(current);
        current = { [item[1]]: item[2].trim() };
        continue;
      }
      const field = KEY_VALUE.exec(trimmed);
      if (field !== null && current !== null) {
        current[field[1]] = field[2].trim();
        continue;
      }
      problems.push(`${label}: cannot read hold line "${trimmed}"`);
      continue;
    }
    const top = KEY_VALUE.exec(trimmed);
    if (top === null) {
      problems.push(`${label}: cannot read line "${trimmed}"`);
      continue;
    }
    fields[top[1]] = top[2].trim();
  }
  if (current !== null) rawHolds.push(current);

  const who = fields.who ?? '';
  const chat = fields.chat ?? '';
  const claimed = fields.claimed ?? '';
  const heartbeat = fields.heartbeat ?? '';
  if (who === '') problems.push(`${label}: missing who`);
  if (chat === '') problems.push(`${label}: missing chat`);
  if (claimed === '') problems.push(`${label}: missing claimed`);
  if (heartbeat === '') problems.push(`${label}: missing heartbeat`);
  const claimedMs = claimed === '' ? null : parseUtcStamp(claimed);
  if (claimed !== '' && claimedMs === null) problems.push(`${label}: claimed must be UTC like 2026-12-21T06:22:54Z`);
  const heartbeatMs = heartbeat === '' ? null : parseUtcStamp(heartbeat);
  if (heartbeat !== '' && heartbeatMs === null) {
    problems.push(`${label}: heartbeat must be UTC like 2026-12-21T06:22:54Z`);
  }

  let holderValue = fields.holder ?? '';
  if (legacy) {
    if (holderValue === '') holderValue = who.toLowerCase() === 'buffy' ? 'buffy' : 'work-chat';
  }
  if (holderValue === '') problems.push(`${label}: missing holder (work-chat or buffy)`);
  else if (!isHolder(holderValue)) problems.push(`${label}: holder must be work-chat or buffy, got "${holderValue}"`);

  if (!legacy && chat !== '' && chatClaimFileName(chat) !== fileName) {
    problems.push(`${label}: name must match chat ${chat}, so the file must be claims/${chatClaimFileName(chat)}`);
  }

  const holdSpecs: Array<{ plan: string; row: string }> = [];
  if (legacy) {
    holdSpecs.push({ plan: fileName.replace(/\.md$/i, ''), row: WHOLE_PLAN_ROW });
  } else if (rawHolds.length === 0) {
    problems.push(`${label}: needs at least one hold under holds:`);
  } else {
    rawHolds.forEach((raw, index) => {
      const plan = (raw.plan ?? '').trim();
      const row = (raw.row ?? '').trim();
      if (plan === '') problems.push(`${label}: hold ${index + 1} is missing plan`);
      if (row !== WHOLE_PLAN_ROW) {
        problems.push(`${label}: hold ${index + 1} must use row: * — rows are not claimed one at a time`);
      }
      if (plan !== '' && row === WHOLE_PLAN_ROW) holdSpecs.push({ plan, row });
    });
  }

  if (
    problems.length > 0 ||
    heartbeatMs === null ||
    !isHolder(holderValue) ||
    holdSpecs.length === 0 ||
    who === '' ||
    chat === ''
  ) {
    return { holds: [], problems, isClaim: true };
  }

  const expiresMs = heartbeatMs + HOLD_MS[holderValue];
  const holds = holdSpecs.map<ClaimHold>((spec) => ({
    file: fileName,
    plan: spec.plan,
    row: spec.row,
    holder: holderValue,
    who,
    chat,
    claimed,
    heartbeat,
    expiresMs,
    live: nowMs < expiresMs,
  }));
  return { holds, problems, isClaim: true };
}

function fileLabel(hold: ClaimHold): string {
  return `claims/${hold.file}`;
}

function holdTarget(hold: ClaimHold): string {
  return `${hold.plan} (whole plan)`;
}

/** A human line for one takeable hold, shared by the CLI and tests. */
export function takeableLine(hold: ClaimHold): string {
  return (
    `[verify:claims] TAKEABLE — ${fileLabel(hold)}: ${holdTarget(hold)} held by ${hold.chat} (${hold.holder}) ` +
    `passed its ${HOLD_HOURS[hold.holder]}-hour hold at ${new Date(hold.expiresMs).toISOString()}`
  );
}

/** Read the claims folder, already parsed and with conflicts checked at `nowMs`. */
export function checkStagingClaims(claimsDir: string, nowMs: number = Date.now()): StagingClaimsResult {
  const names = fs
    .readdirSync(claimsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.md') && entry.name.toLowerCase() !== 'readme.md')
    .map((entry) => entry.name)
    .sort();
  const problems: string[] = [];
  const holds: ClaimHold[] = [];
  for (const name of names) {
    const parsed = parseClaimFile(name, fs.readFileSync(path.join(claimsDir, name), 'utf8'), nowMs);
    problems.push(...parsed.problems);
    holds.push(...parsed.holds);
  }
  const live = holds.filter((hold) => hold.live);
  const takeable = holds.filter((hold) => !hold.live);

  for (let left = 0; left < live.length; left += 1) {
    for (let right = left + 1; right < live.length; right += 1) {
      const a = live[left];
      const b = live[right];
      if (a.file === b.file) continue;
      if (a.plan !== b.plan) continue;
      problems.push(
        `${fileLabel(a)} and ${fileLabel(b)} both hold ${holdTarget(a)} now — both files are live; ` +
          'one chat must take another plan and no one starts this plan until then'
      );
    }
  }

  const claimsRead = names.length;
  const summary =
    `[verify:claims] PASS — read ${claimsRead} claim file(s): ${live.length} live hold(s), ` +
    `${takeable.length} takeable; no two live files hold the same plan.`;
  return { filesRead: claimsRead, claimsRead, holds, live, takeable, problems, summary };
}
