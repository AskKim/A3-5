SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — F10-2, the share that never came back, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

The certificate dialog's `Share .HTM` button could turn into `Sharing...` and never come back. While it
held, both download buttons stayed grey, so a keeper could not make a certificate at all from that
dialog. One press cost them the whole dialog.

Now the share attempt ends on its own. If the share sheet answers, the button returns to `Share .HTM`
as before. If it does not answer within 20 seconds, the button returns anyway, both downloads come back
on, and one plain sentence says what happened and what to do:

> **Could Not Share .HTM File**
> Sharing "birth-certificate-cinnamon-hollow-ember.htm" failed (the share sheet did not answer within
> 20 seconds). Try Download .HTM or Print / Save PDF.

No raw browser error reaches the keeper, and no button stays stuck.

### What waits on whom

- **The owner (Kim), to land it.** This branch is pushed and **not landed**, by her instruction: she
  sequences landings. The next exact step is hers — see PART 2.
- Nothing else waits on anyone. No plan file was claimed, no other chat's files were touched, and
  neither `docs/agent/team/wire/` nor `docs/agent/team/ask/` was written.

## PART 2 — FOR AI / DEVELOPERS

### The chat, the branch and the job

- **Chat:** `71fde116d088e5696e4c8104`, workspace `/workspace/chats/71fde116d088e5696e4c8104`.
- **Branch:** `fix/f10-2-share-htm`, cut from `origin/main` at `df552592e`. Not `main`, not landed.
  The fix commit is `501a7eb4c`; the wording tweak, this page and its two index rows follow it.
- **`main` moved while this ran:** `origin/main` reached `e521ead8e` (the CSV import fixes and two
  other docs branches, both touching `docs/README.md` and `docs/agent/README.md`). It is merged in as
  `935430b4b`; the only conflict was those two index lists, resolved by keeping this page's row and
  the rows `main` added, and by taking `main`'s newer `V3_TAG.md` line. Gates were re-run on that
  merge and are green, so the branch is ready for the owner's landing.
- **Job:** fix F10-2 in the row table of
  [`audits/FIRST_TEN_MINUTES_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/FIRST_TEN_MINUTES_2026-12-14.md) — `Share .HTM`
  leaves `Sharing...` for ever and disables both downloads. Written first as a failing test, then fixed,
  then proved.

### The defect, read from the code (not trusted from the walked line)

The walked line `PreviewToolbar.tsx:163-173` is the screen, not the cause. The real path:

1. `PreviewToolbar.tsx` and `PreviewNotices.tsx` both render `Sharing...` while
   `fileActionBusy === 'share'`, and both disable the downloads on `fileActionBusy !== null`.
2. `PrintPreviewModal.tsx` sets that flag in `executeFileAction` → `onBeforeStart`, and clears it only in
   `onFinish`, which `runPrintPreviewFileAction` calls in its `finally`.
3. `handleShareHtm` awaited `shareTextFileOrDownload(...)`, which awaits
   `navigator.share({ files: [file] })` in `src/utils/webFileActions.ts`.
4. A browser that offers a share sheet can leave that promise **pending for ever** — no sheet, no error,
   no event. The `finally` never ran, so `onFinish` never ran, so `fileActionBusy` stayed `'share'` and
   every other door in the dialog stayed shut for the rest of the session.

That is why the walk saw no sheet, no file and no sentence, and why the screen-reader-only line about
`navigator.share` being unavailable explained nothing to a sighted keeper.

### The check, written first and red on the old code

`src/components/__tests__/printPreviewModes.render.test.tsx` →
`PrintPreviewModal share sheet › gives the share button and both downloads back when the share never answers`.

- It stubs `shareTextFileOrDownload` to a promise that never settles (a `deferred` nobody resolves),
  presses `Share .HTM`, asserts `Sharing...` with both downloads disabled, advances 60 s of **faked
  setTimeout only**, then asserts `Share .HTM` is back, both downloads are enabled and the alert holds a
  plain sentence.
- **Red on the old code:** `npx vitest run src/components/__tests__/printPreviewModes.render.test.tsx -t "never answers"`
  → `1 failed` with `TestingLibraryElementError: Unable to find an accessible element with the role
  "button" and name "Share .HTM"` — the button was still `Sharing...`. This was re-run with the final
  test text against the fix stashed, so the red is the shipped test, not an earlier draft.
- `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })` on purpose: a bare `useFakeTimers()`
  also faked `requestAnimationFrame` and left the later pinch test in the same file red. Named in a
  comment beside the call.

### The fix

`src/components/PrintPreviewModal.tsx`:

- `SHARE_ANSWER_TIMEOUT_MS = 20_000` (exported) — how long a share may stay unanswered.
- `guardShareAttempt(attempt, timeoutMs)` (exported) — settles with the attempt, or rejects after the
  timeout with `the share sheet did not answer within 20 seconds`; a late answer is ignored, so the
  dialog is never told twice.
- `handleShareHtm` wraps `shareTextFileOrDownload(...)` in it. The existing path then does the rest:
  `runPrintPreviewFileAction` catches, `formatPrintPreviewFileError('share', …)` writes the sentence
  `Sharing "<file>" failed (<detail>). Try Download .HTM or Print / Save PDF.`, and `onFinish` clears
  `fileActionBusy` so both downloads come back.

Nothing else was touched: no change to `webFileActions.ts`, so the hub's share and every other caller
keep their behaviour; no change to the toolbar or notices markup; no new gate; no module switched on.

### What was seen in a browser (this build, dev server on 3002)

- Setup: fresh workspace, one species (Rabbit), `Explore with a sample herd` (293 animals / 327 records),
  then Herd → `Cinnamon Hollow Ember` → `Birth Cert`.
- The cloud browser's Chromium has no share sheet, so `navigator.share` and `navigator.canShare` were
  stubbed on the page to a promise that never settles — the walked condition, the one that caused the
  stuck state.
- **1280 × 900, before the press:** `Share .HTM`, `Download .HTM`, `Download .PDF` all enabled.
- **During:** share button reads `Sharing...`; both downloads disabled.
- **After ~21 s:** `Share .HTM` back, both downloads enabled, and in the notice row:
  `Could Not Share .HTM File` / `Sharing "birth-certificate-cinnamon-hollow-ember.htm" failed (the
  share sheet did not answer within 20 seconds). Try Download .HTM or Print / Save PDF.`
- **390 × 844:** the same sentence wraps to four lines under the toolbar, `document.documentElement
  .scrollWidth` 390 against `innerWidth` 390, and pressing `Download .HTM` after the sentence produced
  `birth-certificate-cinnamon-hollow-ember.htm` — the certificate a keeper could not make before.
- Screenshots: `/tmp/after-390.png`, `/tmp/after-1280.png` (not committed; they are the walk's own
  evidence and the repo's `docs/agent/proof/` folder is the owner's to add to).

### Files touched

- `src/components/PrintPreviewModal.tsx` — the timeout constant, `guardShareAttempt`, and `handleShareHtm`.
- `src/components/__tests__/printPreviewModes.render.test.tsx` — the failing-first render test.
- `docs/README.md`, `docs/agent/README.md` — one index row each for this page.
- `docs/agent/state/fix-f10-2-share-htm.md` — this page.

### Checks run on this branch

- `npx vitest run src/components/__tests__/printPreviewModes.render.test.tsx` — 40 passed.
- `npx tsc --noEmit` — clean.
- `npm run verify:gates` — **PASS**, every gate in the half green (after `npm run knowledge:write` and
  `npm run rules:load`, which the first run needed). `verify:coverage` is CI-owned and was not run here.
- `npm run audit:docs -- --check` — **0 findings** over 2,254 files and 158 documentation pages.

### The next exact step

Kim decides whether to land it. **The landing is hers, not this chat's**, by her instruction for this
run — so nothing here runs `npm run land`. If she says to land it, the branch is
`fix/f10-2-share-htm`; after the merge, this page gains the landed sha and the gate row on the landed
tip, and F10-2's row in `AskKim/buffy` `audits/FIRST_TEN_MINUTES_2026-12-14.md` gets the `FIXED 2026-12-14` marker the way
F10-1's row already carries one.
