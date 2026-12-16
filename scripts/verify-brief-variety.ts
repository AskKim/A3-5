#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: This check reads the brief rules page, the reading map and the memory jogger.
 * It fails when the "vary what briefs ask for" rule is missing, moved below the reply shapes, or
 * loses its example, and when the early pointers in the reading map or the memory jogger go away.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Brief-variety gate (`scripts/verify-brief-variety.ts`, `npm run verify:brief-variety`).
 *
 * The lesson: briefs must not all ask for the same shape of work (for example, every brief asking
 * for a findings page), or chats stop reading them properly. Briefs are sent between chats and are
 * not stored in the repo, so the enforceable part is the rule block and the early places a chat
 * meets it:
 *   - `docs/agent/rules/ASSISTANT_ROUND.md` holds `### Vary what briefs ask for` in PART 2, before
 *     the `### \`AR:\`` and `### \`WO:\`` reply-shape sections, with at least three bullets, the
 *     "same shape" point, the "findings page" example and the "different shape" resolution;
 *   - `docs/agent/rules/AGENT_READING_MAP.md` carries one line in its reply-shape block before
 *     `## 1.` that names the rule and links `ASSISTANT_ROUND.md`;
 *   - `docs/agent/MEMORY_JOGGER.md` carries one line naming the rule and `ASSISTANT_ROUND.md`.
 *
 * `--rule <path>`, `--map <path>` and `--jogger <path>` read scratch copies for a deliberate-failure
 * proof without touching the real tree.
 */
import fs from 'node:fs';
import path from 'node:path';

/** The canonical brief rules page. */
export const RULE_PATH = 'docs/agent/rules/ASSISTANT_ROUND.md';
/** The read-first page whose reply-shape block sits before the reading order. */
export const MAP_PATH = 'docs/agent/rules/AGENT_READING_MAP.md';
/** The standing memory page read on every poll. */
export const JOGGER_PATH = 'docs/agent/MEMORY_JOGGER.md';

export interface BriefVarietyOptions {
  root: string;
  ruleFile: string;
  ruleLabel: string;
  mapFile: string;
  mapLabel: string;
  joggerFile: string;
  joggerLabel: string;
}

export interface BriefVarietyResult {
  problems: string[];
  summary: string;
}

function normalize(text: string): string {
  return text.replace(/\r\n/g, '\n');
}

function firstHeading(lines: string[], pattern: RegExp): number {
  return lines.findIndex((line) => pattern.test(line));
}

/** Pure check over the three docs at the paths given. */
export function checkBriefVariety(options: BriefVarietyOptions): BriefVarietyResult {
  const problems: string[] = [];
  const { ruleFile, ruleLabel, mapFile, mapLabel, joggerFile, joggerLabel } = options;

  if (!fs.existsSync(ruleFile)) {
    problems.push(`${ruleLabel} is missing — the brief rules live there`);
  } else {
    const lines = normalize(fs.readFileSync(ruleFile, 'utf8')).split('\n');
    const part2 = firstHeading(lines, /^## PART 2 — FOR AI \/ DEVELOPERS\b/);
    const ruleHeading = firstHeading(lines, /^### Vary what briefs ask for\s*$/i);
    const arHeading = firstHeading(lines, /^### `AR:`/);
    const woHeading = firstHeading(lines, /^### `WO:`/);

    if (part2 === -1) {
      problems.push(`${ruleLabel} has no "## PART 2 — FOR AI / DEVELOPERS" section — the rule belongs there`);
    }
    if (ruleHeading === -1) {
      problems.push(
        `${ruleLabel} is missing the "### Vary what briefs ask for" section — briefs must not all ask for the same shape of work`
      );
    } else {
      if (part2 !== -1 && ruleHeading < part2) {
        problems.push(`${ruleLabel}:${ruleHeading + 1} puts the vary-briefs rule above PART 2 — it belongs inside PART 2`);
      }
      const shapeHeads = [arHeading, woHeading].filter((index) => index >= 0);
      if (shapeHeads.length === 0) {
        problems.push(`${ruleLabel} has no \`### \`AR:\`\` or \`### \`WO:\`\` reply-shape section`);
      } else if (ruleHeading > Math.min(...shapeHeads)) {
        problems.push(
          `${ruleLabel}:${ruleHeading + 1} puts the vary-briefs rule after a reply-shape section — a chat must meet it before AR: and WO:`
        );
      }

      let end = lines.length;
      for (let index = ruleHeading + 1; index < lines.length; index += 1) {
        if (/^#{2,3}\s/.test(lines[index])) {
          end = index;
          break;
        }
      }
      const blockLines = lines.slice(ruleHeading + 1, end);
      const block = blockLines.join('\n');
      const bullets = blockLines.filter((line) => /^\s*-\s+/.test(line)).length;
      if (bullets < 3) {
        problems.push(
          `${ruleLabel}:${ruleHeading + 1} vary-briefs block has ${bullets} bullet(s) — it needs at least three single-line rules`
        );
      }
      const lower = block.toLowerCase();
      if (!lower.includes('same shape')) {
        problems.push(`${ruleLabel}:${ruleHeading + 1} vary-briefs block must say that briefs must not all ask for the same shape`);
      }
      if (!lower.includes('findings page')) {
        problems.push(
          `${ruleLabel}:${ruleHeading + 1} vary-briefs block must keep the "findings page" example of a repeated shape`
        );
      }
      if (!lower.includes('different shape')) {
        problems.push(
          `${ruleLabel}:${ruleHeading + 1} vary-briefs block must say the next brief asks for a different shape`
        );
      }

      const briefAfterHeading = (heading: RegExp): { present: boolean; lines?: string[] } => {
        const at = blockLines.findIndex((line) => heading.test(line));
        if (at === -1) return { present: false };
        const open = blockLines.findIndex((line, index) => index > at && /^```/.test(line));
        if (open === -1) return { present: true };
        const close = blockLines.findIndex((line, index) => index > open && /^```\s*$/.test(line));
        if (close === -1) return { present: true };
        return {
          present: true,
          lines: blockLines.slice(open + 1, close).filter((line) => line.trim() !== ''),
        };
      };
      const same = briefAfterHeading(/^####\s+Same shape\b/i);
      const different = briefAfterHeading(/^####\s+Different shape\b/i);
      for (const [label, result] of [
        ['Same shape', same],
        ['Different shape', different],
      ] as const) {
        if (!result.present) {
          problems.push(
            `${ruleLabel}:${ruleHeading + 1} vary-briefs block needs a "#### ${label}" worked brief — one bad or good brief a writer can copy`
          );
          continue;
        }
        if (result.lines === undefined || result.lines.length === 0) {
          problems.push(
            `${ruleLabel}:${ruleHeading + 1} "#### ${label}" has no worked brief in a fenced block`
          );
          continue;
        }
        if (result.lines.length >= 10) {
          problems.push(
            `${ruleLabel}:${ruleHeading + 1} "#### ${label}" worked brief is ${result.lines.length} lines — keep it under ten lines`
          );
        }
      }
      if (same.lines !== undefined && different.lines !== undefined) {
        const filesIn = (brief: string[]): Set<string> =>
          new Set(
            (brief.join('\n').match(/[A-Za-z0-9_./-]+\.(?:tsx?|json|md|css)/g) ?? []).map((file) => file.replace(/^`|`$/g, ''))
          );
        const sameFiles = filesIn(same.lines);
        const shared = [...filesIn(different.lines)].filter((file) => sameFiles.has(file));
        if (shared.length === 0) {
          problems.push(
            `${ruleLabel}:${ruleHeading + 1} worked brief pair shares no file path — the different-shape brief must ask a different question about the same files`
          );
        }
        if (/findings page/i.test(different.lines.join('\n'))) {
          problems.push(
            `${ruleLabel}:${ruleHeading + 1} "#### Different shape" worked brief still asks for a findings page — it must ask a different question`
          );
        }
      }
    }
  }

  if (!fs.existsSync(mapFile)) {
    problems.push(`${mapLabel} is missing — every session reads it before scanning the repo`);
  } else {
    const lines = normalize(fs.readFileSync(mapFile, 'utf8')).split('\n');
    const replyHeading = firstHeading(lines, /^## Reply shape\b/);
    const readingOrder = firstHeading(lines, /^## 1\./);
    if (replyHeading === -1) {
      problems.push(`${mapLabel} is missing its "## Reply shape — read the brief's first line" section`);
    } else {
      if (readingOrder !== -1 && replyHeading > readingOrder) {
        problems.push(
          `${mapLabel}:${replyHeading + 1} puts the reply-shape block after \`## 1.\` — a chat must meet the brief rules before the reading order`
        );
      }
      let end = lines.length;
      for (let index = replyHeading + 1; index < lines.length; index += 1) {
        if (/^##\s/.test(lines[index])) {
          end = index;
          break;
        }
      }
      const section = lines.slice(replyHeading + 1, end);
      const pointer = section.find(
        (line) =>
          /brief/i.test(line) &&
          /var(y|ies)/i.test(line) &&
          /shape/i.test(line) &&
          /findings page/i.test(line) &&
          /ASSISTANT_ROUND\.md/.test(line)
      );
      if (pointer === undefined) {
        problems.push(
          `${mapLabel} reply-shape block has no early pointer to the vary-briefs rule — add one line naming the shape, the findings-page example and ASSISTANT_ROUND.md`
        );
      }
    }
  }

  if (!fs.existsSync(joggerFile)) {
    problems.push(`${joggerLabel} is missing — every poll reads it first`);
  } else {
    const lines = normalize(fs.readFileSync(joggerFile, 'utf8')).split('\n');
    const matches = lines.filter(
      (line) => /brief/i.test(line) && /var(y|ies)|different shape/i.test(line) && /ASSISTANT_ROUND\.md/.test(line)
    );
    if (matches.length === 0) {
      problems.push(
        `${joggerLabel} has no line about varying briefs — add one line naming the rule and ASSISTANT_ROUND.md`
      );
    }
  }

  const summary =
    `[verify:brief-variety] PASS — ${ruleLabel} holds "Vary what briefs ask for" before the AR: and WO: reply shapes ` +
    `with a worked same-shape / different-shape brief pair under ten lines each, ` +
    `${mapLabel} points to it before §1, and ${joggerLabel} names it on the standing memory.`;
  return { problems, summary };
}

/** The value after one flag, or `null` when the flag is absent or carries no value. */
function flagValue(name: string): string | null {
  const index = process.argv.indexOf(name);
  if (index === -1) return null;
  const value = process.argv[index + 1];
  return value === undefined || value.startsWith('--') ? null : value;
}

function main(): void {
  const root = process.cwd();
  const ruleArgument = flagValue('--rule');
  const mapArgument = flagValue('--map');
  const joggerArgument = flagValue('--jogger');
  const ruleFile = ruleArgument === null ? path.resolve(root, RULE_PATH) : path.resolve(root, ruleArgument);
  const mapFile = mapArgument === null ? path.resolve(root, MAP_PATH) : path.resolve(root, mapArgument);
  const joggerFile =
    joggerArgument === null ? path.resolve(root, JOGGER_PATH) : path.resolve(root, joggerArgument);

  const result = checkBriefVariety({
    root,
    ruleFile,
    ruleLabel: ruleArgument === null ? RULE_PATH : ruleArgument,
    mapFile,
    mapLabel: mapArgument === null ? MAP_PATH : mapArgument,
    joggerFile,
    joggerLabel: joggerArgument === null ? JOGGER_PATH : joggerArgument,
  });
  if (result.problems.length > 0) {
    console.error(`[verify:brief-variety] FAIL — ${result.problems.length} problem(s):`);
    for (const problem of result.problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(result.summary);
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main();
}
