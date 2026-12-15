#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: This check reads the per-chat wake cards and the memory jogger. It fails a
 * card that carries a field outside the three (wire mark, next step, proof line), a required field
 * that is empty or split over more than one line, a card with no matching chat label, and a jogger
 * that grew per-chat state or lost its one pointer line.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wake-card gate (`scripts/verify-wake-cards.ts`, `npm run verify:wake-cards`).
 *
 * Bea's ruling of 2026-12-15 03:55 CST (docs/agent/team/ask/bea.md): `docs/agent/MEMORY_JOGGER.md`
 * stays the standing memory every chat reads and must not grow per-chat state; the per-chat wake
 * card lives in `docs/agent/team/wake/<chat-label>.md` and holds exactly three single-line fields:
 *   - `Wire mark:` the main tip last seen plus its Central time;
 *   - `Next step:` the one next step for that chat;
 *   - `Proof line:` the check that closes that step and what it gave.
 * No history, no logs, no per-chat prose. The card heading `# Wake card — <chat label>` must match
 * its file name; a label may not be a person's name. `TEMPLATE.md` is checked for the same three
 * fields with placeholders; `README.md` is the card home's own docs page.
 *
 * `--dir <path>` reads another card folder and `--jogger <path>` another jogger, so a deliberately
 * broken scratch copy can be shown failing without touching the real tree.
 */
import path from 'node:path';
import { checkWakeCards, JOGGER_PATH, WAKE_DIR } from './lib/teamWake';

/** The value after one flag, or `null` when the flag is absent or carries no value. */
function flagValue(name: string): string | null {
  const index = process.argv.indexOf(name);
  if (index === -1) return null;
  const value = process.argv[index + 1];
  return value === undefined || value.startsWith('--') ? null : value;
}

function main(): void {
  const root = process.cwd();
  const dirArgument = flagValue('--dir');
  const joggerArgument = flagValue('--jogger');
  const wakeDir =
    dirArgument === null ? path.resolve(root, WAKE_DIR) : path.resolve(root, dirArgument);
  const joggerFile =
    joggerArgument === null ? path.resolve(root, JOGGER_PATH) : path.resolve(root, joggerArgument);
  const wakeLabel = dirArgument === null ? WAKE_DIR : dirArgument;
  const joggerLabel = joggerArgument === null ? JOGGER_PATH : joggerArgument;

  const result = checkWakeCards({ root, wakeDir, wakeLabel, joggerFile, joggerLabel });
  if (result.problems.length > 0) {
    console.error(`[verify:wake-cards] FAIL — ${result.problems.length} problem(s):`);
    for (const problem of result.problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(result.summary);
}

main();
