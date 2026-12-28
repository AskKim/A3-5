# Offline cold boot on the keeper build — 2026-12-28

Row: `release-offline-reload` (Owner Kim, pre-v4 open items in `docs/agent/state/REMAINING_WORK.md`).
Shape: 47, offline cold boot, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`.

## PART 1 — FOR HUMANS

## Build and provenance

- Walked tree: code build stamp `76f3465d`, app version `0.1.0-alpha.4`, entry
  `assets/index-DcNRbZ93.js`. That tree is **10 commits behind** `origin/main` `7d257ed77`
  (16 changed files, 552 insertions, 28 deletions, including WO-72 photo compare,
  `vite.config.ts` and `scripts/chunk-budget.json`).
- So this page describes the `76f3465d` tree, not the tip of `main`. Re-check on the current tip
  before the row is closed.
- Build: keeper build, hidden modules off, base `/`, run as a **local preview keeper build**,
  not the deployed app. The row asks for the deployed app, so that part is still unproved.
- Viewport 390 x 844, fresh browser context with the preview sign-in cookies.
- Precache held 120 entries / 4686.66 KiB.

## What was done

1. Online load. Getting Started step 1 opened, "Add your first animal" was chosen and setup finished
   with an empty workspace. Home showed "Start your herd". The service worker was `activated` and
   controlled the page. Precache held 120 entries; the manual offline cache held 0 entries.
2. The page was closed, the browser context set offline, and the same URL opened in a new page.
3. Home opened fully offline: "My Workspace — All Species", "Start your herd", normal navigation.
   The page made 37 service-worker responses and 0 ordinary HTTP responses.
4. Two background requests still tried the network and failed: `/version.json?_probe=…` and
   `/assets/workbox-window.prod.es5-DpWH9BwC.js`, `net::ERR_INTERNET_DISCONNECTED`.
   Neither stopped the screen. The app showed "Unreachable or captive Wi-Fi — saving locally."
   `workbox-window` is the service-worker registration script. It is kept out of the precache and is
   meant to load only when the app is online (`vite.config.ts` line 825,
   `src/storage/pwaUpdateManager.ts` line 755). Playwright's offline mode left `navigator.onLine`
   as `true`, so the app tried online registration during an offline boot. The failure is harmless
   here, but the page records it as the reason the fetch happened.
5. Offline add: "Register your first animal", Animal Name "Offline Boot Test", "Save Rabbit".
   The Herd screen showed the row, the message "Offline Boot Test (No ID) saved on this device only.
   Not sent.", and Active (1) / Does (1). This passed offline.
6. Print: the row was opened and "Print or save PDF" pressed. The offline print preview opened as
   "Formal Pedigree (.HTM / PDF) — Offline Boot Test" with its Print button. Print was pressed; the
   preview stayed open and no blocked-print alert appeared after 1.6 seconds, which is longer than the
   450 ms blocked-print fallback timer. Title, buttons and the `window.print()` path match
   `HerdScreen.tsx` line 587 and `PrintPreviewModal.tsx` line 913.

## What is proved

- On the `76f3465d` tree, a local keeper preview build opens fully after a force-close with no network.
- A keeper can add a record offline and see it on the Herd screen with the on-device warning.
- The offline print preview opens and its Print button responds as the code intends.

## What is not proved

- The deployed app. The walk used a local preview keeper build.
- The build at the tip of `main`. The walk ran on a tree 10 commits behind.
- The system print dialog and the paper or PDF result. A headless browser cannot show the system print
  dialog, so this was not observed and was not faked.

## Row status

`release-offline-reload` asks that the deployed app open from cache with the network off. On the
evidence above it is likely to pass, but the deployed app was not tested, so the row stays open on that
point. The print dialog belongs to the shape 47 done rule, not to this row.

## Need from Kim

Load the deployed app online once, switch to airplane mode, reload, and confirm it opens. Then close
`release-offline-reload`.

## PART 2 — FOR AI / DEVELOPERS

## Check notes

`verify:live-docs` lists this page with 0 list problems, but the check exits 1 for 3 older unlisted docs
that are unrelated to this job.
