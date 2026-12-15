# The dev preview precache count is 132, not 134

## PART 1 — FOR HUMANS

The dev preview block in `scripts/chunk-budget.json` said `precacheEntries: 134`. The build no longer
makes 134 files. It makes **132**, and it made 132 on `main` too before this page was written.

So the record was two ahead, not one. There is no 133: that number is the reading from
2026-12-13 09:45 (bea's wire), one entry before the route-page exclusion landed. No entry is
missing. Nothing was raised.

Why the count fell:

1. `import-export/index.html` left the precache. It was the one prerendered route page that still
   slipped past `globIgnores` because the list named the route id and the build writes the published
   slug too. Commit `2a23169d9` (2026-12-13) excludes both addresses of all twelve routes. The
   keeper record was lowered 133 → 132 in that same commit; the dev preview record was left at 134.
2. One more entry, net, from the chunk set moving as modules were hidden and new lazy chunks
   arrived. Names out: the modal that listed herds a keeper had set aside, CalendarImportModal,
   CertificateLightbox, ELegsScreen, ShowsScreen, deviceCapability, pairingSimulation,
   pedigreePrintStyles, primitives. Names in:
   ColdStoreModal, FactoryResetPanel, SaveFailureNotice, backupSentences, calendarImportWrite,
   geneticsEngine, printPageBox. `deviceCapabilityDetector` now ships as two chunks and both are
   counted, which is why 134 − 10 + 7 + 1 = 132.

**Do not raise `devPreview.precacheEntries` back to 133 or 134.** The build does not produce those
files. If a future change really adds a precache entry, the gate will say so, and the re-record
carries its own reason.

## PART 2 — FOR AI / DEVELOPERS

Direction and base matter, so read the build, not the record:

| Direction | Base | Env | Command | Precache entries |
| --- | --- | --- | --- | --- |
| dev preview (the deploy's build) | `/A3-5/` | `GITHUB_REPOSITORY`, `DEV_PAGES_REPO` | `npm run verify:bundle-budget` | 132 / 4397 KiB |
| keeper | `/` | none | `npm run build && npm run verify:chunks` | 130 / 4391 KiB |

The keeper block already read `precacheEntries: 132` with a reason (`2a23169d9`); it measures 130, so
its 132 is the ceiling for the hidden-module-free tree, not a stale copy. This change touches only
`devPreview`.

What was checked:

- `npm run build` → `precache 130 entries (4388.99 KiB)`; `verify:chunks` reads 130 entries /
  4391 KiB on the keeper build.
- `npm run verify:bundle-budget` before the edit → dev preview measured 132 entries / 4397 KiB
  against the recorded 134 / 4439 KiB ceiling, PASS; keeper 130 / 4391 against 132 / 4488, PASS.
- `npm run verify:bundle-budget` after the edit → dev preview measured 132 against 132, PASS;
  keeper 130 against 132, PASS.
- Rebuilt `8bd4b97f5` (the commit that wrote 134) in a detached worktree with the same env and base:
  its `dist/sw.js` carries 134 entries, so the record was true when written.
- `origin/main` at `084655997`, rebuilt the same way: 132 entries. The count is not a regression on
  this branch.
- `npx tsc --noEmit`, `npm run verify:gates`, `npm run build`: all clean.

Files touched: `scripts/chunk-budget.json` (`devPreview.precacheEntries` 134 → 132 plus
`precacheEntriesReason`), `docs/agent/rules/MEASURING.md` (the example ceiling line and its date),
this page, and the wire entry. No gate, allowlist, budget raise, prompt, scorecard, deploy file or
keep-off entry was changed.
