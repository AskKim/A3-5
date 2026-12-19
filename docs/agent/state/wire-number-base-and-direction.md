SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — row C1: a wire number names its base and its direction

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Chat:** Freebuff `f605b31a` (`cf605b3`). **Branch:** `freebuff/f605b31a7dbca16af0c44f17`.
**Ledger:** `docs/plans/workorder-agent-struggle-ledger.yaml`, row **C1**. **Commit:** `311947a3c`
(the rule, the gate and the test); the record commit after it carries this page.

A wire entry that says "the entry chunk is 372 KiB" tells a reader nothing they can act on. The keeper
build and the dev preview have different ceilings, so the same number passes one and fails the other.
C1 asked for the rule that a size carries its base and its direction in the same entry.

### What is different now

- `npm run verify:wire` fails an entry that quotes a size without both. The failure names the entry's
  heading, the size it found, and what is missing.
- An entry written before the rule (before `2026-12-15`) is printed as a `LEGACY` line. It is listed,
  never failed: nobody can edit history, and a wall of red on old entries is how a gate gets ignored.
  The first 20 legacy lines print; `--verbose` prints all of them.
- The rule is in `sizeClaimReport` in `scripts/lib/teamWire.ts`, and
  `src/domain/__tests__/verifyWireSizeClaims.test.ts` drives it.

## PART 2 — FOR AI / DEVELOPERS

### The rule

An entry that quotes a size — `382,028 B`, `372 KiB`, `4,439 KiB`, `12 MB` — must also name:

- **its base:** `base `/`` or `base `/A3-5/``;
- **its direction:** `keeper`, `dev preview`, `all modules` (or `audit build`).

Both are read from the entry's own three fields (`Did:`, `Ref:`, `Do not repeat:`), so the reader of one
line has everything. A unit needs a space before it: `1B` in prose is a label, not a measurement, and
the rule does not fire on it.

The date is the rule's own date, `SIZE_BASE_RULE_DATE = '2026-12-15'`, not a moving window, so the
legacy list can only shrink.

### Proof seen on this branch

- **Red first:** `npx vitest run src/domain/__tests__/verifyWireSizeClaims.test.ts` failed with
  `sizeClaimReport is not a function` before the rule existed; 6 cases now pass.
- **A deliberate bad entry, on a scratch copy of the wire** (`--dir /tmp/wire-scratch`, one entry dated
  `2026-12-15 09:00 CST` quoting `372 KiB` with neither):

  ```
  [verify:wire] FAIL — 1 problem(s) in ../../../tmp/wire-scratch/:
    - ../../../tmp/wire-scratch/bo.md:21 entry "2026-12-15 09:00 CST — bo" quotes "372 KiB" with no base and no direction — name the build (base `/` or `/A3-5/`) and the direction (keeper, dev preview, all modules)
  ```

  exit 1.
- **The real wire stays green:** `npm run verify:wire` → PASS, 7 author files, 107 entries, with 28
  legacy lines (20 printed, 8 more behind `--verbose`).
- `npx tsc --noEmit` clean; the neighbouring suites (`teamWirePerAuthor`, `agentWirePlainTextProof`)
  pass.

### What the next agent should know

- Do not add a baseline file for this rule. The cutoff date is the baseline, and it cannot grow.
- A new entry that quotes a size and fails this gate is not a gate bug: add the base and the direction,
  or drop the number and cite the command instead (`npm run measure -- <name>`).
- The plain-words rule is in `AskKim/buffy` `agent/team/WIRE.md`; the gate's own header lists it as item 6.
