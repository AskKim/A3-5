SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The deploy job's red: a fixture that was never in git

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The Deploy to GitHub Pages workflow went red on `main` and stayed red. Run **49439715549** on tip
`35b5afa0a` failed in its `build` job at the step **Run domain unit tests** (`bun run test`). Preflight
CI on the same commit was green, so the red was only visible in the deploy job.

The cause was a fixture that lived in the README but not in git. `src/domain/__tests__/verifyHiddenBoot.test.ts`
reads `scripts/fixtures/hidden-boot-eager/dist/assets`, and `.gitignore` ignores every `dist/`. The
fixture's README describes two chunks there, but only `README.md`, `boot-map.json` and
`hidden-boot-allowlist.json` were committed, so every clean checkout failed with:

```
Error: ENOENT: no such file or directory, scandir '…/scripts/fixtures/hidden-boot-eager/dist/assets'
```

The test came in with `16b939aff` (`fix(hidden-builds): judge the boot closure of every hidden build`).
It passed on the machine that wrote it, where the fixture's `dist` was on disk, and failed everywhere
else.

The fix keeps built output out of git. The test now writes the fixture's two chunks into a temp
directory in `beforeAll` and points the gate at that directory, then removes it in `afterAll`. The
chunk names, the eager side-effect import and the lazy rewrite are unchanged; only the place the bytes
live moved. No `.gitignore` exception was added, so no other build output can slip into the repo.

The same clean-checkout run found a **second red** in the deploy job:
`src/components/__tests__/importExportHubBackupRestore.render.test.tsx` still expected the old sentence
`"future-backup.json" could not be read as a backup.`, while the app now says
`"future-backup.json" was written by a newer version of the app (schema v99; this build reads up to v6).
Update the app, then open the file again. Nothing in your workspace was changed.` The app's sentence is
the one `docs/agent/state/fix-backup-directions-2026-12-14.md` records, so the test was stale, not the
app. That assertion now pins the app's sentence and its "update the app" next step.

## PART 2 — FOR AI / DEVELOPERS

### What changed

| File | Change |
| --- | --- |
| `src/domain/__tests__/verifyHiddenBoot.test.ts` | `ASSETS` is now a temp directory made in `beforeAll` (`fs.mkdtempSync(os.tmpdir() + 'hidden-boot-eager-')`), filled with `index-aaaa1111.js` (side-effect `import "./JudgeNotebookScreen-bbbb2222.js"`) and `JudgeNotebookScreen-bbbb2222.js`, and removed in `afterAll`. |
| `src/components/__tests__/importExportHubBackupRestore.render.test.tsx` | The newer-schema refusal assertion now matches the app's sentence, including `Update the app, then open the file again.` |
| `scripts/fixtures/hidden-boot-eager/README.md` | Says the two `.js` chunks are not in git, why, and that the test writes them at run time. |

No app code changed, so the bundle is unchanged: entry chunk 380,907 B, largest chunk 372 KiB
(`index`), boot 26 chunks / 1195 KiB, precache 130 entries / 4392 KiB. `verify:chunks` PASS.

### Proof

**Before, on a clean checkout of the landed tip.** `git clone /workspace/repo.git /tmp/clean-before`,
`git checkout 99fcc5999`, `bun install` (the deploy job's own branch: no `bun.lock`, so plain
`bun install`), then `bun run test`:

```
Test Files  2 failed | 730 passed | 1 skipped (733)
     Tests  5 failed | 7800 passed | 3 skipped (7808)
```

Four failures were `verifyHiddenBoot` with the ENOENT above; the fifth was the stale restore sentence.
`ls scripts/fixtures/hidden-boot-eager` showed only the three tracked files, and `ls dist` said
`no dist`, so the checkout was clean.

**After, on a clean checkout of the fix.** `git clone /workspace/repo.git /tmp/clean-after`,
`git checkout 50ebe565e`, `bun install`, `bun run test`:

```
Test Files  732 passed | 1 skipped (733)
     Tests  7805 passed | 3 skipped (7808)
```

Exit 0, no `FAIL` line in the log, 205.56 s. The fixture directory in that clone still held only the
three tracked files before the run, and the test wrote its chunks to `/tmp`, not to the tree.

**The deploy job's other steps, run locally on the same tree:** `bun run verify:versions` 0,
`bun run verify:decisions` 0, `bun run verify:layers` 0, `bun run verify:engine` 0,
`bun run verify:extraction` 0, `bun run lint` 0. Plus `npx tsc --noEmit` 0, `npm run build` 0,
`npm run verify:chunks` PASS, `npm run verify:gates` PASS.

### Result

Landed on `main` as merge `4bb795297` (code `50ebe565e`, docs `b612df7c4`). The next Deploy to
GitHub Pages run, **49444939116** on tip `2be73dd45` (which contains `4bb795297`), finished
**success** at 02:17:37Z. The red run 49439715549 is closed.

### Waits on Kim

Nothing. The deploy files were not touched, and no budget or keep-off entry changed.
