/**
 * PART 1 — FOR HUMANS: Gate for any script that rewrites a baseline file. A baseline may only be rewritten when the
 * PART 2 — FOR AI / DEVELOPERS: Gate for any script that rewrites a baseline file. A baseline may only be rewritten when the
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Gate for any script that rewrites a baseline file. A baseline may only be rewritten when the
 * operator sets `A35_BASELINE_WRITE=1` by hand in their shell. No package.json script sets it, so a
 * queue branch cannot make a gate rewrite its own baseline by adding a write flag to an npm script.
 */
export function baselineWriteAllowed(): boolean {
  return process.env.A35_BASELINE_WRITE === '1';
}

export function refuseBaselineWrite(scriptName: string, flag: string): never {
  console.error(
    `[${scriptName}] FAIL — baseline was not rewritten: ${flag} requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.`,
  );
  process.exit(1);
}
