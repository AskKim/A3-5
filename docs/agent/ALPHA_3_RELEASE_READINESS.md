SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Alpha 3 release readiness

## PART 1 — FOR HUMANS

A tag would be refused today: the release workflow stops at its PreFlight gate with 9 high findings
open and 6 release steps never run. Nothing in the app is broken; the release checklist itself is not
finished.

## PART 2 — FOR AI / DEVELOPERS

Read-only audit of `main` at `4e5b1519`, 2026-12-12. The verdict above comes from
`node prompts/preflight/uni/scripts/preflight-final-report.mjs --gate`, which exits non-zero:
`WART_GATE: FAIL — critical or high findings are open`.

### What `main` says now (2026-12-12)

| Check | Value | Verdict |
| --- | --- | --- |
| `package.json` version | `0.1.0-alpha.3` | Ready to tag `v0.1.0-alpha.3` |
| `ROADMAP.md` | Alpha 3 **active**, Alpha 2 released | Agrees |
| `public/version.json` · `src/domain/upgradeGate.ts` · `android-wrapper/app/build.gradle.kts` | `0.1.0-alpha.3` · `0.1.0-alpha.3` · `0.1.0-alpha.3` | All four files agree — `verify:versions` passes |
| Precache | **4488 KiB** over 146 entries | Under the ceiling in `scripts/chunk-budget.json`; no raise needed |

So the numbers are not the problem. The gate is.

### What is genuinely left before a tag is honest

1. **Close or consciously accept the 9 high findings.** They are recorded in `docs/preflight-state.json`
   by the audit steps that ran; the biggest single source is `spaghetti-audit` with 3. Read the table
   with:

   ```bash
   node prompts/preflight/uni/scripts/preflight-final-report.mjs --gate
   ```

   The gate fails, and it fails on purpose: it treats "no entry for this version" as unknown, not as
   zero. Nothing here is waived by an agent.

2. **Run the 6 steps that never ran:** `release-check-p1`, `ver-update`, `release-check-p2`,
   `click-through`, `release-recovery`, `release-plan`. Each writes a report under `reports/` and a row
   in the state file. Until they run, the gate stays red even if every earlier row is clean.

3. **Your two hard rows** in the owner queue (`npm run owner:queue`): **press the release workflow**
   (`release-dispatch`) and **decide whether the live site moves** (`release-branch`). Those are the only
   two marked `hard`; the rest of the release rows are `soft` and never block.

4. **A green CI run is not a release.** On `main` the `verify` job and `schema-guard` must be green; the
   `coverage` job is reports-only by design and can be red without blocking. But CI does not cover:
   - the **live Pages site** — it serves from the `release` branch, and you press its workflow by hand;
   - **airplane-mode reload** and a **real Android device**;
   - the **APK signing** path and the wrapper build on a machine with the SDK;
   - the **40 module surfaces** a person has to open.

### The commands you would type

Only after items 1 and 2 are green:

1. **Dispatch the release** — Actions → **Release PWA & Android Bundle** → *Run workflow*, on `main`:
   - `release_version`: `v0.1.0-alpha.3`
   - `publish_github_release`: **true**
   - `mark_prerelease`: **true**
   - `allow_warts`: leave **false**. Turning it on is the logged way to ship over the gate, and it prints
     `WART_GATE: overridden` in the run.

   A tag push (`git tag -a v0.1.0-alpha.3 && git push origin v0.1.0-alpha.3`) is the other trigger and
   runs the same workflow, but the dispatch is the one you can read before it starts.

2. **Check after the run** — in this order:
   - the run summary shows `WART_GATE` passed, not overridden;
   - `Release version check` printed one version for all four files;
   - the **PWA release archive** artifact exists with its SHA-256;
   - the **GitHub Release** is marked *pre-release*;
   - the **Android APK** artifact exists (or the job says why not);
   - the live site: press **Deploy Pages** in `AskKim/Pedigree`, then open the site in a fresh window,
     reload once in airplane mode, and confirm the version text says `0.1.0-alpha.3`.

### What this doc did not change

Nothing: no version, no tag, no workflow, no setting. This is a read of `main`. If any line above turns
out false when you get there, stop and say which one — the gate will repeat it in its own words.
