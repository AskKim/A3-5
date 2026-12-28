# Offline cold boot on the keeper build — 2026-12-28

Row: `release-offline-reload` (Owner Kim, pre-v4 open items in `docs/agent/state/REMAINING_WORK.md`).
Shape: 47, offline cold boot, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`.
Build: `origin/main` `7d257ed77`, code build stamp `76f3465d`, app version `0.1.0-alpha.4`, entry
`assets/index-DcNRbZ93.js`, precache 120 entries / 4686.66 KiB. Keeper build, hidden modules off, base `/`.
Viewport 390 x 844.

## What was done

1. Fresh browser context with the preview sign-in cookies. Online load. Getting Started step 1 opened,
   "Add your first animal" was chosen and setup finished with an empty workspace. Home showed "Start your herd".
   The service worker was `activated` and controlled the page. Precache held 120 entries; the manual offline
   cache held 0 entries.
2. The page was closed, the browser context set offline, and the same URL opened in a new page.
3. Home opened fully offline: "My Workspace — All Species", "Start your herd", normal navigation.
   The page made 37 service-worker responses and 0 ordinary HTTP responses.
4. Two background requests still tried the network and failed: `/version.json?_probe=…` and
   `/assets/workbox-window.prod.es5-DpWH9BwC.js`, `net::ERR_INTERNET_DISCONNECTED`. Neither stopped the screen.
   The app showed "Unreachable or captive Wi-Fi — saving locally."
5. Offline add: "Register your first animal", Animal Name "Offline Boot Test", "Save Rabbit". The Herd screen
   showed the row, the message "Offline Boot Test (No ID) saved on this device only. Not sent.", and
   Active (1) / Does (1). This passed offline.
6. Print: the row was opened and "Print or save PDF" pressed. The offline print preview opened as
   "Formal Pedigree (.HTM / PDF) — Offline Boot Test" with its Print button. Print was pressed; the preview
   stayed open and no blocked-print alert appeared after 1.6 seconds.

## What is proved

- The keeper build opens fully after a force-close with no network.
- A keeper can add a record offline and see it on the Herd screen with the on-device warning.
- The offline print preview opens and its Print button responds.

## What is not proved

- The system print dialog and the paper or PDF result. A headless browser cannot show the system print dialog,
  so this was not observed and was not faked. The row stays open for that one step.

## Need from Kim

Run the Print action once on a real phone or desktop browser and look at the dialog and the paper or PDF result.
Then close `release-offline-reload`.

## Check notes

`verify:live-docs` lists this page with 0 list problems, but the check exits 1 for 3 older unlisted docs that
are unrelated to this job.
