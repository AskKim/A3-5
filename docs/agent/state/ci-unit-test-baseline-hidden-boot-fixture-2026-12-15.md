SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the red unit-test baseline: missing hidden-boot fixture assets

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Failing job and step:** GitHub CI `Test, Typecheck & Build` (`.github/workflows/ci.yml`), step
**Verify no unit test fails that is not on the known-red list**
(`npm run verify:test-baseline -- --results coverage/vitest-report.json`).

**Where it failed:**

- `main` at `35b29e4c6`: CI run `49438960185`, job `152183467746`, conclusion **failure**.
  Guardrails, Preflight and Build & Size Checks were green on that tip; CodeQL was cancelled.
- `main` at `35b5afa0a`: CI run `49439711093`, job `152185947696`, the same failure.
- `main` at `65e35b115`: CI run `49440700166`, job `152189091502`, the same failure (Build & Size
  Checks and schema-guard green).

**What failed:** four tests in `src/domain/__tests__/verifyHiddenBoot.test.ts`:

```
[verify:test-baseline] FAIL — 4 failing test(s) are not on docs/agent/known-red-tests.json:
  x src/domain/__tests__/verifyHiddenBoot.test.ts > verify:hidden-boot accepts a sentence as an exemption and fails a label, a stale entry or a non-hidden id
  x src/domain/__tests__/verifyHiddenBoot.test.ts > verify:hidden-boot fails the gate when no allowlist entry explains that module
  x src/domain/__tests__/verifyHiddenBoot.test.ts > verify:hidden-boot names a hidden module the entry chunk imports eagerly, with its chunk and size
  x src/domain/__tests__/verifyHiddenBoot.test.ts > verify:hidden-boot reads a lazy import as no cost: the same screen at the click is not boot
```

**Cause — real defect, not a flake and not a stale baseline record.** Commit `16b939aff` added the
fixture `scripts/fixtures/hidden-boot-eager/`, which is a made-up `dist/assets` build. The root
`.gitignore` line `dist/` ignores every directory named `dist` at any depth, so the two fixture
chunks were never committed. `README.md`, `boot-map.json` and `hidden-boot-allowlist.json` landed;
`dist/assets/index-aaaa1111.js` and `dist/assets/JudgeNotebookScreen-bbbb2222.js` stayed untracked
in the author's working tree. The author's local suite passed on those files, while every CI
checkout had no `dist/assets/` directory and all four tests failed with:

```
Error: ENOENT: no such file or directory, scandir '.../scripts/fixtures/hidden-boot-eager/dist/assets'
```

**Fix:** commit `46ae75784` adds a narrow `.gitignore` exception for
`scripts/fixtures/hidden-boot-eager/dist/` and its `assets/` folder, and commits both fixture chunks.
`docs/agent/known-red-tests.json` stays empty: the tests are green once the fixture is present.

## PART 2 — FOR AI / DEVELOPERS

- Reproduced on `65e35b115` before the fix:
  `npx vitest run src/domain/__tests__/verifyHiddenBoot.test.ts` → 4 failed / 4, all `ENOENT` on
  `scripts/fixtures/hidden-boot-eager/dist/assets`.
- After `46ae75784`: the same file passed **20/20 runs**. Neighbouring suites
  `alpha3ModularWiring`, `hiddenOmissionPlan`, `hiddenOmissionPages` and `hiddenAuditBuild` ran
  together with it: 56/56 tests passed.
- Full suite and baseline on this tree: `npm run verify:coverage` PASS, then
  `npm run verify:test-baseline -- --results coverage/vitest-report.json` PASS — **7,787 tests ran,
  none failed**.
- `npx tsc --noEmit` exit 0 · `npm run verify:gates` PASS · `npm run build` exit 0 ·
  `npm run verify:bundle-budget` PASS in both directions (dev preview base `/A3-5/`, keeper base `/`).
- The fixture is intentionally under a `dist/` path because it mirrors a build; the `.gitignore`
  exception is deliberately limited to that one fixture folder.
