# Per-Release Attribution And Licensing Audit

**Last Updated:** December 2, 2026 **Execution & Standalone Mode:** sweep track (AI Studio) \[REUSABLE\] in `pf-launcher-uni.md`; runnable standalone.

- **Step ID:** attribution-audit
- **Track & Lifecycle:** sweep track (ai-studio / freebuff) \[REUSABLE\] (never retired by AGENT\_SKIP\_LINE); reads `package-lock.json` and the notices files only
- **Allowed Diff Scope:** `THIRD_PARTY_NOTICES.md`, `public/THIRD_PARTY_NOTICES.txt`, `LICENSE` (only to restore missing text), `README.md` source-disclosure link, `prompts/preflight/uni/reports/attribution-audit.md`, `prompts/preflight/uni/reports/_triage.md` (one appended line)
- **Companion Readme:** `prompts/preflight/uni/run/read/audit-readme.md`
- **Log Entry:** `{ "step_id": "attribution-audit", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "ai-studio", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": ["<every file this run edited>"] }` — list the files actually written; `[]` only when the tree already matched and nothing was rewritten.
- **Purpose:** Discharge the AGPL-3.0 network-use obligation every time a new build is published, not just at the first release — repair the notices in place, and name every item it could not repair instead of passing it.

> **Part 1 — For A Human (plain English):** Audits third-party licences and attribution, then writes the notices file, so the project stays legally clean as dependencies change. When it cannot decide something itself it says so — a `FLAG` banner and a row in the report — rather than quietly passing. *Repeats:* every release. *Runs in:* AI Studio or Freebuff; it needs no shell.
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.


# 1\. Project License

- `LICENSE` contains the full AGPL-3.0-or-later text and `package.json` `license` stays `AGPL-3.0-or-later`.
- The app's About/footer links to the public source repository, because AGPL-3.0 requires offering source to network users. Missing link is a blocker, not a nice-to-have.

# 2\. Third-Party Inventory

- Regenerate the dependency list from `package-lock.json` (production dependencies at minimum, full tree preferred) and diff it against `THIRD_PARTY_NOTICES.md`. Parse the lockfile directly; use `npm ls --json` only when a shell exists, and never require one.
- Every new or removed package must appear or disappear in the notices file. Flag anything whose license is not MIT/BSD/ISC/Apache-2.0/CC0/CC-BY/AFL/BlueOak/0BSD/Unlicense/AGPL for human review - do not guess a compatible license.
- **Missing or stale rows are repaired, not reported.** Rewrite the table so every production package in `package-lock.json` appears once with the version and licence the lockfile states, and delete rows the lockfile no longer carries. A stale row is as wrong as a missing one, and "the notices file already existed" is not evidence it was current.
- **Unreadable input is a blocker, never a guess.** A lockfile that cannot be read or parsed is `STEP_BLOCKED`; a package whose licence field is empty is a flagged row, not an assumed MIT.
- Note the bundled runtime assets that are not npm packages: the sql.js WASM build, Tesseract worker assets, the bundled icon set, and the three self-hosted brand faces in `public/fonts/` (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`; SIL OFL 1.1, **redistributed** — `public/fonts/OFL.txt` must ship beside them and each family must be named in the notices above). No font is loaded from a CDN: a `fonts.googleapis.com` or `fonts.gstatic.com` reference anywhere in the tracked tree is a blocker, not a note.
- If `public/THIRD_PARTY_NOTICES.txt` exists, keep it byte-identical to the tracked Markdown copy's content minus Markdown syntax.

# 3\. Hygiene And Provenance

- **Hygiene rules are not restated here.** Apply `prompts/preflight/uni/run/engine-hygiene.md` Track B to tracked files, release notes and the notices file: it holds the identity exemption and the name, real-address, local-path and machine-name rules, plus the synthetic placeholders that are safe. This step names no rule of its own — a second copy is exactly how the lists drifted apart.
- New source files carry an SPDX header matching the repo convention; workflows keep `SPDX-FileCopyrightText` / `SPDX-License-Identifier` headers.
- No vendored code of unknown origin, no minified blob checked in without a source pointer, no dependency added "just for the build" inside `src/`.

# 4\. Self-Repair Boundary

- **Repaired in place:** add, refresh or delete rows in `THIRD_PARTY_NOTICES.md`; rebuild `public/THIRD_PARTY_NOTICES.txt` when it exists; restore missing `LICENSE` text from its canonical copy; repair the public-source link in `README.md`. After writing, re-read the file, recompute the list and confirm the diff is empty — a repair this step cannot verify is not a repair.
- **Never repaired here:** a licence outside the compatible list (a person decides), a package the lockfile cannot classify, an asset whose licence text is missing, `package-lock.json` itself, any dependency add, remove or upgrade, an existing `## Flagged For Review` entry (it may be resolved with evidence, never deleted or reworded), and anything under `dist/`.
- **Anything outside that boundary is recorded and escalated, never waved through.** Silence is the failure mode this section exists to prevent.

# 5\. Findings Report (required every run)

- Write `prompts/preflight/uni/reports/attribution-audit.md` before the exit banner — including when you block. The report is not reverted.
- Required headings, each present even when empty: `## Verdict`, `## Inventory`, `## Unresolved`, `## Files Changed`.
  - `## Verdict` states `PASS` or `FLAG (flagged=<n> unresolved=<n>)`. This step measures no score, so it states none.
  - `## Inventory` states the production package count, the rows added, refreshed and removed, and the runtime assets checked.
  - `## Unresolved` holds one row per item you could not self-solve: what it is, why this step could not fix it, and the owner action that closes it. When nothing is outstanding it says `None.` — a missing section is not "none".
  - `## Files Changed` lists exactly the files edited, matching the log entry's `touched_files`.
  - `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>` repeats the counts you pass to `preflight-log.mjs --severity`, so the report and the final report's wart table reconcile without opening the state file.
- The report and the notices file must agree: every entry under `## Unresolved` also appears under `## Flagged For Review` in `THIRD_PARTY_NOTICES.md`, and a `## Flagged For Review` entry is never on disk without its row here.
- Append exactly one line to `prompts/preflight/uni/reports/_triage.md`, dated with the run:
  `ATTRIBUTION: PASS|FLAG (unresolved=<n>) — YYYY-MM-DD -> prompts/preflight/uni/reports/attribution-audit.md`

# 6\. Exit Contract

- `OK [attribution-audit] files=<count> flagged=0 unresolved=0 severity=crit0/high0/med0/low0/info0 report=prompts/preflight/uni/reports/attribution-audit.md` — only when the notices match the lockfile, every licence is on the compatible list, and `## Unresolved` says `None.`
- `FLAG [attribution-audit] files=<count> flagged=<n> unresolved=<n> severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/attribution-audit.md` — a legal finding this step cannot decide on its own (a non-standard licence, a missing asset licence text). The tree is repaired and consistent, but the item is named here, in `## Unresolved` and in the triage line. **`FLAG` is not a pass and is not a release sign-off**; only a person clears it.
- `STEP_BLOCKED [attribution-audit]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` — the lockfile cannot be read, the notices cannot be made to match it, licence text cannot be restored, a CDN reference or unknown-origin vendor breaks the rule, or the report cannot be written. Revert the notices/LICENSE/README edits, keep the report and the triage line, and record the blocker under `## Unresolved`.
- No fourth outcome. Never emit `OK` while `## Unresolved` holds anything, and never end a run without both the report and its triage line — the banner scrolls away, those two files do not.
