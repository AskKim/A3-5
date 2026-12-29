# Agent Optimization Audit | 2026-12-29T00:00:00Z | freebuff | prompt v7 | main @ 234b35186

## Verdict

SCORE 90/100 | FLAG (flagged=2 unresolved=2). No HIGH bypass of a gate; one named evidence command is missing from `package.json` and AGENTS.md budget headroom remains a WARN.

## Inventory

| Check | Result |
| --- | --- |
| `npm run rules:load` | 0 — loaded and receipt written |
| `npm run verify:agent-config` | Missing script in `package.json` (the prompt names this gate; only `regen:agent-config` exists) |
| `npm run regen:agent-config -- --check` | not run as a separate gate; `gen-preflight --check` passes |
| `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` | 0 — manifest valid (31 steps), generated files in sync |
| `npm run verify:decisions` | 0 — 147 decisions valid |
| `AGENTS.md` | 21,212 B against 24,000 B gate budget (88.4%) — remains above the 85% WARN line |
| Concurrency/opener protocol | `PLANS:` + wire claim protocol present across primers per prior audit; no new contradiction found |

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| `verify:agent-config` is named by the audit prompt but not present in `package.json` | Script surface changed since the prompt was written; no rule file edited by this read-only step | Restore the script or update the audit prompt citation |
| `AGENTS.md` at 88.4% of budget | Copy growth; read-only step cannot edit rules | Trim duplicated prose in a rule-file round |

## Files Changed

`prompts/preflight/uni/reports/agent-optimization-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=2 low=0 info=0
