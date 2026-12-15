SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — row C3: a hidden module must not cost the first paint, re-tested by a fixture

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Chat:** Freebuff `f605b31a` (`cf605b3`). **Branch:** `freebuff/f605b31a7dbca16af0c44f17`.
**Ledger:** `docs/plans/workorder-agent-struggle-ledger.yaml`, row **C3**. **Commit:** `16b939aff`
(the gate, the fixture, the test and the code fix); the record commit after it carries this page.

C3 is the row that says a module can be hidden from the screen and still be fetched before the first
paint, because something imports it eagerly. `npm run verify:hidden-boot` already fails that. The
problem was that nothing re-tested it: the gate runs in CI and in the gates, on the all-active build,
and the all-active build hides what it hides at rest. The one hidden build that ever caught this was
the `all-content` scenario, and `npm run verify:hidden-builds` did not ask the boot gate at all.

### What is different now

- `npm run verify:hidden-builds` runs `verify:hidden-boot` on **every** hidden build it makes, beside
  the omission and chunk gates. Its report has a `boot` line, and a red boot gate fails the scenario.
- The rule itself now lives in `scripts/hidden-boot-closure.ts`, and a test drives it without a
  production build: `src/domain/__tests__/verifyHiddenBoot.test.ts` on the fixture
  `scripts/fixtures/hidden-boot-eager/`. That fixture is a made-up build whose entry chunk imports a
  hidden screen eagerly. The test expects the gate's own boot-closure line to name it, and expects
  the same screen behind a dynamic `import()` to read clean.
- No allowlist entry was added. `scripts/hidden-boot-allowlist.json` still does not exist on this
  tree, so the real builds prove the rule with no exemption.

## PART 2 — FOR AI / DEVELOPERS

### The gap C3 names

`verify-hidden-boot.ts` reads `dist/`, the chunk → source map and the module registry. On the keeper
build it does judge 31 hidden modules, so it is not vacuous there. What was missing is the hidden
direction: a flip in `src/app/moduleHiderIds.ts` produces a build in which a module the build stubbed
out can still sit in the entry chunk's static closure, and only `verify:hidden-builds` makes those
builds. Before this row its scenarios ran `verify:hidden-omission` and `verify:chunks` only.

### The defect the new line found on the first real run

The first full `npm run verify:hidden-builds` after the change turned **`stub-shapes`** red, and named
the defect this row is about:

```
- ics-calendar (no owner) puts pedigreeAppWiring (68 KiB) into boot: src/features/ics-calendar/icsBuilder.ts, src/features/ics-calendar/index.ts
```

A hidden calendar module was still in the boot closure because `src/app/pedigreeAppWiring.ts` imported
`buildGenericIcsCalendar` for its `buildPedigreeTasksIcsFeed` adapter. `MODULE_SHARED_CODE` had
recorded that as legitimate; the boot rule says it is not, because a hidden module's code must not be
fetched before the first paint. The adapter had no caller in the app (no screen calls it), so the fix
is the one the OCR module already got: the adapter moved to `src/app/pedigreeTasksIcsFeed.ts`, and the
boot wiring no longer imports `@features/ics-calendar` at all. Its `MODULE_SHARED_CODE` entry is gone
because the reason it recorded is no longer true.

### The change, file by file

| File | What changed |
| --- | --- |
| `scripts/hidden-boot-closure.ts` (new) | The pure rules, lifted out of the gate unchanged: `readBootClosure` walks static edges from `index-*.js` (a dynamic `import()` is not an edge), `belongsToModule` attributes a source file to a hidden id by its folder or the registry's declared files, `bootOffenders` collects what the closure holds, `bootExemptionReport` matches the allowlist and reports stale, reasonless and non-hidden entries, and `offenderLine` prints the exact line the gate prints. |
| `scripts/verify-hidden-boot.ts` | Now reads `dist/assets`, the boot map and the allowlist, then calls the four functions above. Its output, its exit codes and its allowlist rules are unchanged. |
| `scripts/verify-hidden-builds.ts` | Each scenario runs `verify:hidden-boot` after the omission gate; `boot` is part of the scenario verdict and its line is printed with the others. |
| `scripts/fixtures/hidden-boot-eager/` (new) | A made-up `dist/assets` (entry chunk statically importing `JudgeNotebookScreen-bbbb2222.js`), the `boot-map.json` that attributes that file to `src/components/JudgeNotebookScreen.tsx`, and an empty allowlist. `judge` is `hidden` at rest. |
| `src/domain/__tests__/verifyHiddenBoot.test.ts` (new) | Four cases: the eager import is reported with its chunk and size; an empty allowlist leaves it unexplained, which is the gate failing; a lazy import is not boot; and an exemption needs a sentence, not a label, while a stale or non-hidden entry is a problem. |
| `src/app/pedigreeTasksIcsFeed.ts` (new) | `buildPedigreeTasksIcsFeed`, moved out of the boot wiring so no boot module imports the hideable `@features/ics-calendar`. Deliberately absent from `src/app/index.ts`, which is on the boot path. |
| `src/app/pedigreeAppWiring.ts` | The import of `@features/ics-calendar` and the adapter are gone; a comment says why, beside the same note the OCR reader already carries. |
| `src/app/moduleSharedCode.ts` | The `ics-calendar` entry is removed: its reason was "the boot wiring imports the .ics builder", which is no longer true. |
| `src/domain/__tests__/alpha3ModularWiring.test.ts` | Imports the adapter from `@app/pedigreeTasksIcsFeed`, the way it already imports `@app/pedigreeOcrSummary`. |
| `src/app/README.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md` | The new file is named where the app folder is catalogued; the generated pages were rewritten by their own commands. |
| `docs/agent/rules/MEASURING.md` | A paragraph naming `verify:hidden-boot` as the owner of the boot-closure guard, saying it runs on every hidden build, and naming the fixture test. |
| `docs/agent/rules/HIDE_MODULE.md`, `scripts/README.md` | The same fact where the gates and the hide procedure are already described. |

### Proof seen on this branch

- `npx tsc --noEmit` → exit 0.
- `npx vitest run src/domain/__tests__/verifyHiddenBoot.test.ts` → 4 passed.
- `npm run build` → exit 0; then `npm run verify:hidden-boot` → base `/`, keeper build, `boot 26
  chunks / 1189 KiB, 31 hidden module(s)`, `PASS — no hidden module costs the first paint.`
- `npm run verify:hidden-builds` with the boot gate added, before the code fix → base `/`, hidden
  builds: `owner-cascade` PASS and `all-content` PASS, `stub-shapes` **FAIL** with the
  `ics-calendar … puts pedigreeAppWiring (68 KiB) into boot` line. That run is why the adapter moved.
- After the fix: `npm run verify:hidden-builds` → base `/`, all three hidden builds PASS, each with
  its own `boot  [verify:hidden-boot] PASS — no hidden module costs the first paint.` line, the
  audit-build size PASS, and `moduleHiderIds.ts is back to all-active`.
- `npx tsc --noEmit` → exit 0; `npx vitest run src/domain/__tests__/alpha3ModularWiring.test.ts` →
  9 passed; `npm run verify:module-hidability` PASS; `npm run verify:modules` PASS;
  `npm run verify:inventory` PASS.
- `npm run audit:docs -- --check` → 0 findings.

The fixture run names no production build on purpose: it is the made-up keeper build at base `/` in
`scripts/fixtures/hidden-boot-eager/`, and it exists so the rule is re-tested in milliseconds.

### What the next agent should know

- Do not add a fixture to `scripts/hidden-boot-allowlist.json` to make anything here pass. That file
  is for code that genuinely must boot, and it does not exist on this tree.
- A new hidden build scenario gets the boot gate for free: it is one call in the scenario loop, not
  per-scenario code.
- The fixture's two `.js` files sit under `dist/`, which `audit:docs` skips by folder name, so they
  need no dual-audience header.
