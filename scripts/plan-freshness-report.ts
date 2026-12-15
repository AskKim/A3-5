/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The part of the plan check that prints the commands a plan's open rows cite, and
 * names an open row that quotes a figure with no command beside it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Ledger row B2. The freshness gate already compares the budget numbers it can re-measure; what it did
 * not do was tell a reader how to re-run a number that moved, or notice a row that quotes a figure and
 * names no command at all. A plan is the first thing a chat reads, so a bare figure is an instruction
 * nobody can check.
 *
 * This module only extracts and formats: `scripts/verify-plan-freshness.ts` decides where the lines go.
 * Nothing here adds a hard failure. A figure the gate cannot re-measure is named in the report, never
 * failed, because a wall of red on numbers with no machine-written home is how a gate gets disabled.
 *
 * The command set is `npm` / `npx` / `node` / `tsx`, written in backticks — the way plans cite them.
 */

/** A command a row cites: a backticked `npm run …`, `npx …`, `node …` or `tsx …`. */
const CITED_COMMAND = /`((?:npm|npx|node|tsx)\s[^`]+)`/g;

/** A figure with a unit a reader would want re-measured. Longest units first, so `KiB` beats `B`. */
const FIGURE =
  /\b\d[\d,]*(?:\.\d+)?\s?(?:KiB|MiB|KB|MB|bytes|B|lines?|chunks?|edges?|entries|tests?)\b/;

/** One open plan and what its open rows cite. */
export interface PlanCommandSummary {
  /** Repo-relative plan path. */
  readonly file: string;
  /** How many rows are still `[TODO]` or `[WIP]`. */
  readonly openRows: number;
  /** The commands those rows cite, in the order they appear, each once. */
  readonly commands: readonly string[];
}

/**
 * The commands one row cites.
 *
 * @param body The row's text, without its `- [TODO]` label
 * @returns Each cited command once, in the order it appears
 */
export function citedCommands(body: string): string[] {
  const found: string[] = [];
  CITED_COMMAND.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CITED_COMMAND.exec(body)) !== null) {
    const command = match[1].trim().replace(/\s+/g, ' ');
    if (!found.includes(command)) found.push(command);
  }
  return found;
}

/**
 * The first figure a row quotes when the row cites no command, or `null`.
 *
 * A row that names the command beside its number is already checkable, so it is left alone even when it
 * quotes several figures.
 *
 * @param body The row's text, without its `- [TODO]` label
 * @returns The figure as written, e.g. `372 KiB`, or `null`
 */
export function bareFigure(body: string): string | null {
  if (citedCommands(body).length > 0) return null;
  return FIGURE.exec(body)?.[0].trim() ?? null;
}

/**
 * One report line per open plan: the commands its open rows cite, or that they cite none.
 *
 * @param plans Every plan that still has an open row
 * @returns Lines for `verify:plan-freshness` to print, in the order given
 */
export function planCommandLines(plans: readonly PlanCommandSummary[]): string[] {
  return plans.map((plan) => {
    const commands =
      plan.commands.length === 0 ? 'none cited by its open rows' : plan.commands.join('; ');
    return `[verify:plan-freshness] commands ${plan.file} (${plan.openRows} open row(s)): ${commands}`;
  });
}
