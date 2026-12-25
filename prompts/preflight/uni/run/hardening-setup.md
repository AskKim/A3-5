<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->
# One-Time Hardening Baseline

**Last-Edited Timestamp:** 2026-12-01
**Prompt Reusability:** Tuned to this repository (paths, live origins, sink budget); reuse elsewhere by
replacing §2's inventories with the target tree's own measurements
**Preflight Lifecycle:** `[FIRST-TIME-SINGLE-USE]` — Phase A of `prompts/preflight/uni/pf-launcher-uni.md`;
recorded once per branch and version in `docs/preflight-state.json` once `docs/THREAT_MODEL.md` exists and is accurate; the launcher never rewrites itself

- **Step ID:** hardening-setup
- **Phase & Lifecycle:** Phase A (ai-studio / freebuff) \[FIRST-TIME-SINGLE-USE\]; static inspection only, needs no shell, browser or dev server
- **Allowed Diff Scope:** `docs/THREAT_MODEL.md` only — never `src/`, `public/`, `index.html`, a workflow or a gate
- **Companion Readme:** `prompts/preflight/uni/run/read/hardening-setup-readme.md`
- **Log Entry:** `{ "step_id": "hardening-setup", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "ai-studio", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": ["docs/THREAT_MODEL.md"] }`
- **Purpose:** Write the baseline the rest of the hardening track compares against: what is worth stealing, who can reach it, which origins the app may contact, how many HTML sinks exist, and which parsers eat untrusted files.

> **Part 1 — For A Human (plain English):** Writes down, once, what the app has to protect and every door into it — the websites it is allowed to contact, the places it builds web pages from text, and the file importers that read other people's files. Later runs check against this list instead of arguing from scratch. *Repeats:* once, then it ticks itself off. *Runs in:* AI Studio or Freebuff (Phase A).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

# 0\. Check First (never assume a cold start)

- Read `docs/THREAT_MODEL.md`, including §9, before measuring anything.
- **Already done** — the file exists, §9 lists the properties `hardening-check` re-verifies, and every inventory in it is still true: verify, change nothing.
- **Not applicable** — this repository ships no web origin and no file parser (no `src/`, no `public/`): there is nothing to baseline.
- **Done** — a section was added or corrected, and the report names which.

# 1\. Handshake

- Confirm `prompts/master_system_prompt.md` returns `ALIGNED` and `prompts/preflight/uni/run/guardrails.md` returns `GUARDED`, including §6 (untrusted content, secrets, and never disabling a control).
- If `docs/THREAT_MODEL.md` already exists, **verify it first**: rewrite only a section that is missing or no longer true, and never regenerate the file from scratch or delete a section a previous run wrote.

# 2\. Measure, never invent

Every number and every entry in the baseline must come from a command you ran or a file you read in this run. Run these and keep the output:

```bash
grep -rhoE "https://[a-z0-9.-]+" --include=*.ts --include=*.tsx src/ | sort | uniq -c | sort -rn
grep -rn "innerHTML\|dangerouslySetInnerHTML\|document.write\|outerHTML" --include=*.ts --include=*.tsx src/ | grep -v __tests__
grep -rn "\beval(\|new Function(" --include=*.ts --include=*.tsx src/ | grep -v __tests__
grep -rln "unzipSync\|zipSync" --include=*.ts src/
ls src/domain/importers/
grep -rn "Content-Security-Policy" index.html public/ src/
```

- With no shell (a Phase A sandbox), use `code_search` / `glob` for the same six questions and mark the baseline `measured-by-search` rather than pretending a command ran.
- A **synthetic placeholder host** (`example.org`, `example.com`, `example.test`, `workspace.local`) is a test fixture, not egress. Name it in a fixture note; never add it to the allowlist.
- A reference link the user clicks (`fda.gov`, `rabbit.org`, a manufacturer) is egress of the *navigation* kind. List it, and say which kind it is, so a later run does not fail it as an unexpected origin.

# 3\. Write the baseline, section by section

`docs/THREAT_MODEL.md` must carry, each backed by the measurement above:

1. **Assets** — herd records, photos, exports, passphrases, the published site.
2. **Adversaries** — hostile file, hostile page, compromised dependency, curious third party, an agent in a hurry.
3. **Trust boundaries** — browser↔app, imported file↔store, app↔network, web↔native shell, repository↔agent.
4. **Egress allowlist** — one row per origin: origin, why, and *who initiates it* (the owner, or the app unprompted). "The app unprompted" is only acceptable for the app's own origin.
5. **HTML sink budget** — the measured count and the files that hold them; state that the budget may not grow without a recorded exception naming the escaping used.
6. **Untrusted parser inventory** — every importer, the backup JSON parser, the ZIP readers, the share-target POST body.
7. **Accepted advisories — a pointer, not a list.** Secrets, dependency advisories and licences belong to the security step in the manifest. Record the pointer and the rule ("never silenced by `audit fix`, a suppressed severity or a removed gate"); never copy the advisory list here.
8. **CSP posture** — present or absent, and why. Do not add a CSP: `index.html` is boot-locked and a CSP change needs an explicit owner request plus a checksum regeneration.
9. **Must-hold properties** — the numbered list `hardening-check` re-verifies.

# 4\. Single-copy discipline

- This file is the only copy of the inventories. `hardening-check` points at it; `audit.md`, `crawl-guide.md` and the security step keep their own **responsibilities**, not copies of these lists.
- `docs/THREAT_MODEL.md` is **not** a plan file: it is durable, it is not under `docs/plans/`, and the finished-plan deletion rule does not apply to it. Say so in the file's header.
- Never weaken a rule to make the baseline easy to satisfy. If a real origin or sink is uncomfortable, record it and let the owner decide.

# 5\. Findings Report (required every run)

- Write `prompts/preflight/uni/reports/hardening-setup.md` before the exit banner, including when you block; it is a completion record, not an audit, and it never restates the inventories `docs/THREAT_MODEL.md` owns — it points at them.
- Headings, present even when empty: `## Verdict` (first word `Done`, `Already done` or `Not applicable`, then `PASS`, or `FLAG (flagged=<n> unresolved=<n>)` when an origin, sink or parser could not be measured), `## Inventory` (origins, HTML sinks and parsers counted, how each was measured — command or search — and the section list written to the threat model), `## Unresolved` (`None.` or one row per unmeasurable item with the owner action), `## Files Changed` (exactly the log entry's `touched_files`).
- Close with `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>`, the same counts you pass to `preflight-log.mjs --severity`.

# 6\. Exit Contract

- Emit `OK [hardening-setup] verdict=<Done|Already done|Not applicable> files=1 origins=<n> sinks=<n> parsers=<n> report=prompts/preflight/uni/reports/hardening-setup.md` on pass, or `STEP_BLOCKED [hardening-setup]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` after reverting only this step's file.
