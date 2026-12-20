/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A wake card is the small per-chat file a polling assistant reads after the
 * memory jogger. It holds exactly three single-line fields — the wire mark it last saw, the one next
 * step, and the proof line that closes that step — and nothing else. This module reads the cards
 * and the jogger and reports every card that breaks that shape or every per-chat fact the jogger
 * picked up.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wake-card shape and gate helpers (`scripts/lib/teamWake.ts`).
 *
 * Bea's ruling of 2026-12-15 03:55 CST (docs/agent/team/ask/bea.md): MEMORY_JOGGER.md stays the
 * standing memory every chat reads and must not grow per-chat state; the three per-chat things go
 * in one wake card per chat under `docs/agent/team/wake/`; the jogger keeps one pointer line to it.
 *
 * A card is `docs/agent/team/wake/<chat-label>.md`, with:
 *   - heading `# Wake card — <chat label>`, where the label equals the file stem, is a lowercase
 *     slug (`[a-z0-9][a-z0-9-]*`) and is never one of the eight people's names;
 *   - `- Wire mark: main \`<tip>\` <YYYY-MM-DD HH:MM CST|CDT>` (one line, tip plus Central time);
 *   - `- Next step: <one line>`;
 *   - `- Proof line: <the check that closes the step and what it gave, one line>`.
 * Any other field, any extra prose, history or continuation line, an empty required field, a
 * missing heading or a mismatched label is a problem. `TEMPLATE.md` is checked for the same three
 * fields with placeholder values; `README.md` is the card home page and is a normal docs page.
 *
 * The jogger check fails when the pointer line is missing or repeated, when the jogger carries a
 * card field (`Wire mark:`, `Next step:`, `Proof line:`), a main tip mark, a branch or chat label,
 * or a card's chat label, so per-chat state cannot move back into the standing memory.
 *
 * This module reads with `node:fs` and takes every path as an argument; `scripts/verify-wake-cards.ts`
 * is the CLI that prints the problems and exits.
 */
import fs from 'node:fs';
import path from 'node:path';
import { plainTextProblems } from './teamAsk';
import { isCentralClock, PERSON_AUTHORS } from './teamWire';

/** The card home, repo-relative and posix. */
export const WAKE_DIR = 'docs/agent/team/wake';
/** The card home's own docs page; the one file in the folder that is not machine-shaped. */
export const WAKE_README = 'README.md';
/** The card template; same three fields with placeholder values. */
export const WAKE_TEMPLATE = 'TEMPLATE.md';
/** The standing memory page, repo-relative and posix. */
export const JOGGER_PATH = 'docs/agent/MEMORY_JOGGER.md';
/** The three fields a card may carry, in the one order the shape reads. */
export const CARD_FIELDS = ['Wire mark', 'Next step', 'Proof line'] as const;
type CardField = (typeof CARD_FIELDS)[number];

export interface WakeCard {
  file: string;
  label: string;
  wireMark: string;
  nextStep: string;
  proofLine: string;
}

export interface WakeCheckOptions {
  /** Repo root; unused by absolute paths, kept for a future relative caller. */
  root: string;
  /** Absolute path to the folder holding README.md, TEMPLATE.md and the cards. */
  wakeDir: string;
  /** Label printed for the folder in messages (the `--dir` argument or the repo-relative path). */
  wakeLabel: string;
  /** Absolute path to MEMORY_JOGGER.md (or the scratch copy). */
  joggerFile: string;
  /** Label printed for the jogger in messages. */
  joggerLabel: string;
}

export interface WakeCheckResult {
  problems: string[];
  cards: WakeCard[];
  summary: string;
}

interface ParsedCard {
  problems: string[];
  card: WakeCard | null;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Check one card's text; `isTemplate` relaxes the label match and the real-tip rule only. */
export function cardProblems(file: string, text: string, isTemplate: boolean): ParsedCard {
  const problems: string[] = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const nonEmpty = lines
    .map((raw, index) => ({ raw, line: index + 1 }))
    .filter(({ raw }) => raw.trim() !== '');
  if (nonEmpty.length === 0) {
    return { problems: [`${file} is empty — a card is a heading and exactly three fields`], card: null };
  }

  const first = nonEmpty[0];
  const heading = /^# Wake card — (.+)$/.exec(first.raw.trim());
  let label = '';
  let cursor = 0;
  if (heading === null) {
    problems.push(
      `${file}:${first.line} must start with "# Wake card — <chat label>" so the card names its chat`
    );
  } else {
    label = heading[1].trim();
    cursor = 1;
  }

  if (heading !== null) {
    if (!isTemplate) {
      const stem = path.basename(file.replace(/\\/g, '/'), '.md');
      if (/[<>]/.test(label) || label === '') {
        problems.push(
          `${file}:${first.line} has no real chat label — write the chat's own label, not a placeholder`
        );
      } else if (label !== stem) {
        problems.push(
          `${file}:${first.line} names the chat "${label}" but the file stem is "${stem}" — the card's chat label and its file name must match`
        );
      }
      if (label !== '' && !/^[a-z0-9][a-z0-9-]*$/.test(label)) {
        problems.push(
          `${file}:${first.line} chat label "${label}" must be a lowercase slug ([a-z0-9][a-z0-9-]*) so it is a safe file name`
        );
      }
      if ((PERSON_AUTHORS as readonly string[]).includes(label.toLowerCase())) {
        problems.push(
          `${file}:${first.line} carries the chat label "${label}", which is a person's name — a chat label is a chat id or title, never a person`
        );
      }
    }
  }

  const values = new Map<CardField, { value: string; line: number }>();
  for (const entry of nonEmpty.slice(cursor)) {
    const raw = entry.raw.trim();
    const match = /^-\s*([^:]+):\s*(.*)$/.exec(raw);
    if (match === null) {
      problems.push(
        `${file}:${entry.line} carries extra content "${raw.slice(0, 60)}" — a card holds exactly three single-line fields and nothing else`
      );
      continue;
    }
    const written = match[1].trim();
    const canonical = CARD_FIELDS.find((field) => field.toLowerCase() === written.toLowerCase());
    if (canonical === undefined) {
      problems.push(
        `${file}:${entry.line} carries the field "${written}" outside the three — a card holds Wire mark, Next step and Proof line only`
      );
      continue;
    }
    if (values.has(canonical)) {
      problems.push(`${file}:${entry.line} repeats the field "${canonical}" — each field appears once`);
      continue;
    }
    const value = match[2].trim();
    if (value === '') {
      problems.push(`${file}:${entry.line} field "${canonical}" is empty — every card field is one non-empty line`);
    }
    values.set(canonical, { value, line: entry.line });
  }

  for (const field of CARD_FIELDS) {
    if (!values.has(field)) {
      problems.push(`${file} is missing the required field "${field}" — a card holds Wire mark, Next step and Proof line`);
    }
  }

  const wireMark = values.get('Wire mark')?.value ?? '';
  const nextStep = values.get('Next step')?.value ?? '';
  const proofLine = values.get('Proof line')?.value ?? '';

  if (!isTemplate && wireMark !== '') {
    const wireLine = values.get('Wire mark')?.line ?? 1;
    if (!/\bmain\b/i.test(wireMark)) {
      problems.push(`${file}:${wireLine} Wire mark must name the main tip it last saw`);
    }
    if (!/\b[0-9a-f]{7,40}\b/.test(wireMark)) {
      problems.push(`${file}:${wireLine} Wire mark has no commit tip — give the main tip plus the time`);
    }
    const stamp = /(\d{4}-\d{2}-\d{2} \d{2}:\d{2} (?:CST|CDT))/.exec(wireMark);
    if (stamp === null) {
      problems.push(
        `${file}:${wireLine} Wire mark has no Central time — write it like 2026-12-15 04:24 CST`
      );
    } else if (!isCentralClock(stamp[1])) {
      problems.push(
        `${file}:${wireLine} Wire mark time "${stamp[1]}" is not a time America/Chicago reads — check the date, the hour and CST versus CDT`
      );
    }
  }

  const card: WakeCard | null =
    heading !== null && wireMark !== '' && nextStep !== '' && proofLine !== ''
      ? { file, label, wireMark, nextStep, proofLine }
      : null;
  return { problems, card };
}

/** Check the whole card home and the jogger. Pure with respect to the paths it is given. */
export function checkWakeCards(options: WakeCheckOptions): WakeCheckResult {
  const problems: string[] = [];
  const cards: WakeCard[] = [];
  const { wakeDir, wakeLabel, joggerFile, joggerLabel } = options;

  if (!fs.existsSync(wakeDir) || !fs.statSync(wakeDir).isDirectory()) {
    problems.push(
      `${wakeLabel}/ is missing — the wake card home holds one card per chat, plus README.md and TEMPLATE.md`
    );
  } else {
    const names = fs.readdirSync(wakeDir, { withFileTypes: true }).filter((entry) => entry.isFile());
    const fileNames = new Set(names.map((entry) => entry.name));
    for (const entry of names) {
      if (!entry.name.endsWith('.md')) {
        problems.push(
          `${wakeLabel}/${entry.name} is not a Markdown card — the folder holds .md cards, README.md and TEMPLATE.md only`
        );
      }
    }
    for (const required of [WAKE_README, WAKE_TEMPLATE]) {
      if (!fileNames.has(required)) {
        problems.push(`${wakeLabel}/${required} is missing — the card home keeps its own README and template`);
      }
    }
    if (fileNames.has(WAKE_README)) {
      const readmeFile = `${wakeLabel}/${WAKE_README}`;
      const bytes = fs.readFileSync(path.join(wakeDir, WAKE_README));
      problems.push(...plainTextProblems(bytes, bytes.toString('utf8'), readmeFile));
    }
    if (fileNames.has(WAKE_TEMPLATE)) {
      const templateFile = `${wakeLabel}/${WAKE_TEMPLATE}`;
      const bytes = fs.readFileSync(path.join(wakeDir, WAKE_TEMPLATE));
      const text = bytes.toString('utf8');
      problems.push(...plainTextProblems(bytes, text, templateFile));
      problems.push(...cardProblems(templateFile, text, true).problems);
    }
    for (const entry of names.sort((left, right) => left.name.localeCompare(right.name))) {
      if (!entry.name.endsWith('.md')) continue;
      if (entry.name === WAKE_README || entry.name === WAKE_TEMPLATE) continue;
      const file = `${wakeLabel}/${entry.name}`;
      const bytes = fs.readFileSync(path.join(wakeDir, entry.name));
      const text = bytes.toString('utf8');
      problems.push(...plainTextProblems(bytes, text, file));
      const parsed = cardProblems(file, text, false);
      problems.push(...parsed.problems);
      if (parsed.card !== null) cards.push(parsed.card);
    }
    if (cards.length === 0) {
      problems.push(
        `${wakeLabel}/ holds no real wake card — add one per live chat from TEMPLATE.md, named by its chat label`
      );
    }
  }

  if (!fs.existsSync(joggerFile)) {
    problems.push(`${joggerLabel} is missing — every poll reads it before its own wake card`);
  } else {
    const bytes = fs.readFileSync(joggerFile);
    const text = bytes.toString('utf8');
    problems.push(...plainTextProblems(bytes, text, joggerLabel));
    const lines = text.replace(/\r\n/g, '\n').split('\n');
    const wakeLines = lines
      .map((line, index) => ({ line, number: index + 1 }))
      .filter(({ line }) => /\bwake\b/i.test(line));
    if (wakeLines.length === 0) {
      problems.push(
        `${joggerLabel} has no pointer line to the wake cards — add one line naming ${WAKE_DIR}/`
      );
    } else if (wakeLines.length > 1) {
      problems.push(
        `${joggerLabel} mentions the wake cards on ${wakeLines.length} lines (${wakeLines
          .map((entry) => entry.number)
          .join(', ')}) — it keeps one pointer line and no per-chat state`
      );
    } else if (!wakeLines[0].line.includes('team/wake/')) {
      problems.push(
        `${joggerLabel}:${wakeLines[0].number} is the wake pointer line and it must name docs/agent/team/wake/`
      );
    }

    const labels = cards.map((card) => card.label).filter((label) => label !== '');
    for (const { line, number } of lines.map((value, index) => ({ line: value, number: index + 1 }))) {
      const at = `${joggerLabel}:${number}`;
      if (/^\s*[-*]\s*(wire mark|next step|proof line)\s*:/i.test(line)) {
        problems.push(
          `${at} carries a per-chat wake-card field — that belongs in the chat's own card, not the standing jogger`
        );
      }
      if (/\bmain\b[^\n]*\b[0-9a-f]{7,40}\b/i.test(line)) {
        problems.push(
          `${at} carries a main tip mark — a wire mark is per-chat state and belongs in the chat's wake card`
        );
      }
      if (/\(\s*chat\s*:/i.test(line) || /\bfreebuff\//i.test(line)) {
        problems.push(
          `${at} names a chat or branch — per-chat state belongs in the chat's wake card, never in the standing jogger`
        );
      }
      for (const label of labels) {
        if (label.length < 4) continue;
        const token = new RegExp(`(^|[^a-zA-Z0-9-])${escapeRegExp(label)}([^a-zA-Z0-9-]|$)`, 'i');
        if (token.test(line)) {
          problems.push(
            `${at} names the chat "${label}" — per-chat state belongs in that chat's wake card, never in the standing jogger`
          );
        }
      }
    }
  }

  const summary =
    `[verify:wake-cards] PASS — ${cards.length} wake card(s) in ${wakeLabel}/, each exactly three single-line fields ` +
    `with a matching chat label; ${joggerLabel} keeps one pointer line and no per-chat state.`;
  return { problems, cards, summary };
}
