# `prompts/preflight/uni/scripts/` — Preflight Tooling

Zero-dependency Node scripts behind the preflight launcher. The launcher steps themselves are generated
from `../manifest/preflight.manifest.json`; these scripts read that manifest, run or record a step, and
keep the state file (`docs/preflight-state.json`) honest.

They write only through the state writer, and every write is atomic (temp file, then rename).

`Preflight CI` (`.github/workflows/preflight.yml`) runs the lint, manifest and context checks below. It is not a full-sweep release preflight: only an agent running `pf-launcher.md` end to end records the steps.

## Scripts

| File | Owns |
| --- | --- |
| `gen-preflight.mjs` | Generates the launcher steps from the preflight manifest, so the checklist has one source of truth. |
| `preflight-lint.mjs` | Checks the preflight prompts and manifest for broken links, naming drift and missing pieces. |
| `preflight-final-report.mjs` | Builds the final report and its wart table: the unresolved crit/high/med/low/info counts each step logged, so the owner can see what is left before tagging. |
| `preflight-log.mjs` | Writes the preflight state file safely, with a lock so two runs cannot corrupt it. |
| `preflight-reset.mjs` | Resets the whole preflight to a never-run state (state and reports cleared, no backup), or re-arms one step, instead of editing files by hand. |
| `preflight-rollback.mjs` | Captures and restores per-step rollback references so a failed step can be undone. |
| `preflight-run-context.mjs` | Reports which preflight phases and steps are ready, open or blocked for this branch and version. |
| `preflight-state.mjs` | Reads and hashes the preflight state so the launcher can tell what is stale. |
| `sweep-status.mjs` | Answers one question in one place: is the full sweep finished? |

## Commands

```bash
npm run preflight:lint
npm run preflight:gen -- --write        # regenerate launcher steps after editing the manifest
npm run preflight:report -- --write     # final report + wart table (reports/final-report.md)
npm run preflight:report -- --gate      # sweep gate: exit 1 on crit/high, 2 when a sweep step has no counts or never ran
npm run preflight:report -- --gate --release  # release gate: also exit 2 when a release-track step never ran
node prompts/preflight/uni/scripts/preflight-run-context.mjs --dry-run
```

Resetting or re-arming a phase goes through `../pf-launcher-readme.md` § *Resetting The Launcher
(Agent Runbook)* — never by hand.

## Rules

- **The manifest is the only list.** A step's prompt file, phase and track come from
  `preflight.manifest.json`; `preflight-lint.mjs` fails when the manifest, the prompt files and the
  generated launcher disagree.
- **State is written, never patched by hand.** `preflight-log.mjs` owns the schema-v2 file and its
  lock; the runbook says when to reset.
- **No dependencies.** These run before `npm install` is trusted, so they use only Node built-ins.
