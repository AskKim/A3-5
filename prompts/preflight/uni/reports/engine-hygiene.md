# Engine Hygiene — 2026-12-30 — freebuff — main @ be91a4c9d

## Verdict

FLAG (flagged=1 unresolved=1). Naming, module inventory sync and PII checks are clean; the prompt-owned `verify:inventory` gate does not exist in `package.json`.

## Inventory

| Check | Result |
| --- | --- |
| `npm run -s verify:naming` | exit 0 — brand spelling, cold-store glossary and engine-name checks pass (3,275 / 2,930 / 3,327 tracked files) |
| `npm run -s verify:modules` | exit 0 — 113 framework/non-content + 1,423 content-specific modules verified and synced |
| `npm run -s verify:inventory` | exit 1 — no such script in `package.json`; `scripts/verify-inventory.ts` is absent, though the prompt, `KNOWLEDGE_BASE.md` and `scripts/SCRIPT_GATE_MAP.md` still cite it |
| `npm run -s verify:versions` | exit 0 — 12 checks: 0.1.0-alpha.4, schema 6 (min direct 4), Android versionCode 3, desktop versions aligned (quoted; owned by ver-update) |
| PII / identity scan | No real PII outside declared author `AskKim <AskKim@users.noreply.github.com>` and synthetic test placeholders (`breeder@example.com`, `/Users/example`, `C:/Users/Example`); content-specific modules left untouched |

## Unresolved

| Finding | Why | Owner action |
| --- | --- | --- |
| `verify:inventory` gate missing | Prompt and gate map cite it, but no script/package entry exists on current main | Restore the script and package entry, or update the prompt and gate map to point at `verify:modules` |

## Files Changed

`prompts/preflight/uni/reports/engine-hygiene.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=1 low=0 info=0
