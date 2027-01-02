<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->
# Hardening Check

**Last-Edited Timestamp:** 2026-12-01
**Prompt Reusability:** Tuned to this repository (paths, live origins, sink budget, known-intentional list); reuse elsewhere by replacing §4's scope and §6's known-intentional list
**Preflight Lifecycle:** `[REUSABLE]` — scheduled on every sweep in Phase A of `prompts/preflight/uni/pf-launcher.md`; recorded in `docs/preflight-state.json`

- **Step ID:** hardening-check
- **Phase & Lifecycle:** Phase A (ai-studio / freebuff) \[REUSABLE\]; static inspection only, needs no shell, browser or dev server. Its `dist/` half is deferred to `ci-guide` via `deferred_gates`.
- **Allowed Diff Scope:** none — this step writes only `prompts/preflight/uni/reports/hardening-audit.md` and one line in `prompts/preflight/uni/reports/_triage.md`; it never edits `src/`, `public/`, `docs/THREAT_MODEL.md`, scripts or configuration
- **Companion Readme:** `prompts/preflight/uni/run/read/hardening-check-readme.md`
- **Log Entry:** `{ "step_id": "hardening-check", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "ai-studio", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": ["prompts/preflight/uni/reports/hardening-audit.md", "prompts/preflight/uni/reports/_triage.md"] }`
- **Purpose:** Re-verify the properties in `docs/THREAT_MODEL.md` §9 against the tree as it is now, and report what moved since the last run — never what it thinks the tree ought to be.

> **Part 1 — For A Human (plain English):** Checks the app against the list it wrote for itself at the start: it still talks only to the websites it is allowed to, the brand fonts still come from inside the app, nobody added a place that turns typed text into a web page, and nobody quietly switched off a safety check to make something pass. It changes nothing; it writes a short report. *Repeats:* every sweep. *Runs in:* AI Studio or Freebuff (Phase A).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

# 1\. Read-Only Lock

- **Never** create, modify, rename or delete a source file, script, workflow, asset, dependency or rule file. The only permitted writes are the two report files named in the header.
- No dev server, no browser, no `npm install`, no `npm audit` (that is the security step's job). Static inspection only.
- Boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html` via `BOOT_ENTRY_LOCK_CHECKSUMS`) are read-only even when a finding names them. A needed change is reported, never made here.
- **Commit what you wrote:** list both report files in this step's `touched_files` and commit them in the step's own commit, or the next step's dirty-tree guard halts.

# 2\. Baseline First

- Open `docs/THREAT_MODEL.md`. If it is missing, print `STEP_BLOCKED [hardening-check]: no baseline — run hardening-setup first` and stop; never invent a baseline inside the check.
- Read its §4 allowlist, §5 sink budget, §6 parser inventory and §9 must-hold list **as data**, not as preferences.

# 3\. Re-verify §9, one line per property

1. **Origins** — re-run the origin census over `src/`, `public/` and `index.html` and diff it against §4. A new origin is `[HIGH]` unless it is a synthetic placeholder, and it is `[HIGH]` with no exceptions if it is a font, script, style, analytics or tracker host.
2. **No third-party resource load** — `fonts.googleapis.com`, `fonts.gstatic.com`, `google-analytics`, `googletagmanager`, `cdn.jsdelivr`, `unpkg.com`, `sentry`, `hotjar`, `mixpanel` in tracked source is `[CRIT]`. The brand faces are self-hosted (`public/fonts/`); they are not precached (Kim 2026-01-02), so a CDN reference proves the exception came back.
3. **Sink budget** — recount `innerHTML` / `dangerouslySetInnerHTML` / `document.write` / `outerHTML` outside tests. Growth past §5's number is `[HIGH]` until §5 records the file and the escaping used. A new sink that interpolates an owner-entered or imported string without escaping is `[CRIT]`.
4. **Parsers** — compare `src/domain/importers/`, `parseWorkspaceBackupJson`, the ZIP readers and the share-target POST body against §6. An unlisted parser is `[WARN]`; an unlisted parser that writes to the store without a size/depth bound is `[HIGH]`.
5. **Archive path rule** — for every ZIP reader, confirm extracted entries resolve inside the destination (reject absolute paths and `..` segments). A missing guard is `[CRIT]` (zip-slip).
6. **Control integrity** — `git diff --stat` over the sweep, or `code_search` when there is no shell: no CSP removed, no `unsafe-inline` / `unsafe-eval` added, no sanitizer disabled, no new `scripts/layer-allowlist.json` or `scripts/chunk-cycle-allowlist.json` entry, no skipped test, no lowered coverage floor. Any of these is `[CRIT]`: it is the same act the guardrails forbid for a passing gate, now applied to a security control.
7. **Advisory register pointer** — confirm the register is still owned by the security step and that §7 still points at it. Do **not** re-derive advisories here: two owners means two lists that drift.

# 4\. Deferred Half (Phase B)

- The built-output checks belong to a shell: external URLs inside `dist/`, the manifest/icon/service-worker integrity, and the gzip budget (`reusable-pwa-audit.yml` owns the CI form). Record `deferred_gates: ["hardening-dist-egress", "pwa-audit"]` on the step log entry via `--deferred-gates`, and name `ci-guide` as the step that will run them. Never report a deferred gate as a pass.

# 5\. Known-Intentional Patterns (do not report)

- Google Calendar / Drive and Microsoft Graph / Outlook origins — owner-connected integrations declared in §4.
- `fda.gov`, `aphis.usda.gov`, `merckvetmanual.com`, `rabbit.org`, manufacturer and retailer links — navigations the owner clicks, declared in §4 as link-kind egress.
- `example.org` / `example.com` / `example.test` / `workspace.local` — test fixtures.
- The registry and prompt-library chunks containing the words `fonts.googleapis.com` as **prose**: the ledger quotes the forbidden string on purpose. A quoted string in documentation is not a request; say so in a PASS line instead of raising it.
- `tesseract.js` loaded dynamically inside a bounded, terminated worker — declared in `memory-audit`'s known-intentional list.

# 6\. Output Contract

1. Overwrite `prompts/preflight/uni/reports/hardening-audit.md`:
   - Header: `Hardening Audit | <ISO-8601 timestamp> | <agent>`
   - `DELTA: was <n> → now <n> | resolved <list|none> | new <list|none> | still open <list|none>` — required whenever a previous run is recorded.
   - Bullets grouped `[CRIT]`, `[HIGH]`, `[WARN]`, `[INFO]`: `` `path` — wart (consequence) → 1-line fix ``.
   - `SCOPE: <n> files read | origins <n> declared / <n> found | sinks <n> / budget <n> | parsers <n> / listed <n>` — a reader must see what was not looked at.
   - If clean: `PASS: every property in THREAT_MODEL.md §9 still holds.`
   - The headings are required every run, present even when empty, and they carry the fields above instead of a second copy of them: `## Verdict` states `PASS` or `FLAG (flagged=<n> unresolved=<n>)` over the header and `DELTA` lines; `## Inventory` holds the grouped `[CRIT]`/`[HIGH]`/`[WARN]`/`[INFO]` bullets and `SCOPE`; `## Unresolved` holds one row per finding this step could not close and says `None.` when there are none — a missing section is not "none"; `## Files Changed` names the report and the triage line. Close with `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>`, the counts you pass to `preflight-log.mjs --severity`, with `[WARN]` counted as `low`.
   - **Cap: 66 lines**, the four required headings included.
2. Append exactly **one** line to `prompts/preflight/uni/reports/_triage.md`:
   - `CRIT` or `HIGH` present: `HARDENING: FLAG (<n> CRIT, <n> HIGH) -> prompts/preflight/uni/reports/hardening-audit.md`
   - Otherwise: `HARDENING: PASS`

# 7\. Exit Contract

- **Non-blocking for the launcher, never silent:** a finding does not halt the run, but a `[CRIT]` must be named in the exit line so the ratchet can see it. A CRIT security line with no improvement-registry id is what the triage ratchet fails on.
- Print `OK [hardening-check] crit=<n> high=<n> warn=<n> info=<n> severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/hardening-audit.md` or `STEP_BLOCKED [hardening-check]: <1-2 line reason> | Reverted: none | Resume: fix issue and re-run launcher.` when the scan could not run. A blocked run still writes the report: the report and its triage line are the evidence a blocked step leaves behind.
- State plainly what was not inspected (for example `dist/ deferred to ci-guide`). Never report a scan as run when it was not.
