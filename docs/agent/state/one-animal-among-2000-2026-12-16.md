SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — idle job 22, one animal among 2,000, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `job-22-one-among-2000`
**Base:** fresh `origin/main` at `10664298f0367e1d92480b1fcd16d07f74de29af` (`10664298f`), fetched 2026-12-16
**Findings page:** `ONE_ANIMAL_AMONG_2000_2026-12-16.md` — retired 2026-12-18; see docs/agent/state/one-animal-among-2000-2026-12-16.md
**Screenshots:** [`./one-animal-among-2000-2026-12-16/`](./one-animal-among-2000-2026-12-16/)

## PART 1 — FOR HUMANS

This is the proof for idle job 22: *one animal among 2,000, by tag, by name and by tattoo.* Look
and record only — **no code, gate, ceiling, count or keeper-facing word changed.**

### What was proved

On a **2,000-animal Rabbit herd** at **390 × 844** and **1280 × 900**, on the keeper build of fresh
`origin/main` `10664298f`:

- **By tag, by name, by tattoo and by registration all found the right animal** (`Bulk Rabbit
  1500`, `R-1500`, `REG-B-1500`) at both widths. The right result was the **first row** every time
  and the footer read `Viewing 1–1 of 1`.
- **Taps from a cold open to the matching row: 2 taps plus typing** (tap `Herd`, tap the search
  box, type the term); **3 taps plus typing to the record**. Same at both widths. Typing is counted
  separately as keystrokes: **16** by name (`Bulk Rabbit 1500`), **6** by tag or tattoo
  (`R-1500` / `r-1500`), **10** by registration (`REG-B-1500`).
- **Tag and tattoo are one stored field** (`animal.tattoo`), so the app has two identifier routes
  here, not three. "By tag" and "by tattoo" are the same search; registration is the other
  keeper-visible identifier that finds the animal.
- **Finding it took 1.86–2.10 s by eye from browser launch to row on screen** (includes browser
  start and 0.55 s of scripted settle waits); from the first keystroke to the row on screen it was
  **95–162 ms**, and from the last keystroke **7–28 ms**.
- **No result:** the search shows the plain line `No rabbit records match this filter.` and one
  button, `Clear Search “zzz-no-such-rabbit”` (tested with `zzz-no-such-rabbit`, 18 keystrokes, at
  both widths).
- **No pause over half a second while the search runs.** 0 long tasks and 0 frame gaps over 500 ms
  across every search; worst frame gap 16.8 ms. Worst search measured: the 18-keystroke no-match
  term at 1280, **225.5 ms** (202.2 ms at 390); worst route term `Bulk Rabbit 1500` at 1280,
  **153.6 ms**. No spinner, loading line, blank list or dialog — the list redraws on each keystroke.

### Build walked

| Item | Value |
| --- | --- |
| Commit built | `10664298f0367e1d92480b1fcd16d07f74de29af` (`10664298f`, fresh `origin/main`) |
| Command | `npm run build` (keeper, base `/`, `dev: false`), exit 0 |
| `dist/build.json` | `entry: assets/index-B49vioCb.js`, `appVersion: 0.1.0-alpha.3`, `builtAt: 2026-12-16T07:09:12.602Z`, `commit: 10664298`, `dev: false` |
| Entry hash | `assets/index-B49vioCb.js`, sha256 prefix `5a1efdd386ad` (`node scripts/check-bundle-hash.mjs`) |
| Service worker | precache 128 entries, 4388.43 KiB |
| Server | `npx vite preview --port 3199 --strictPort --host 127.0.0.1` serving `dist/`; HTTP 200 |
| Browser | Playwright 1.65.2, headless Chromium `159.0.8154.6`, rootless libs under `~/.local/pw-libs` |
| Viewports | 390 × 844 (`isMobile`, `hasTouch`) and 1280 × 900; persistent seeded profiles `/tmp/bo-profile-390`, `/tmp/bo-profile-1280`; fresh browser launch per route and per extra run |
| Errors | 0 console errors and 0 page errors on every route and extra run |

### How the 2,000-animal herd was made

- Existing dev seed (`docs/agent/memory-map/seed.mjs` + `seed-backup.ts`) makes **427 animals
  (300 Active)**; Storage Stress presets are **300 / 1,500 / 5,000 / 20,000** and are hidden on the
  keeper build. None is exactly 2,000.
- Used the tracked fixture `scratch/bulk-3000.csv` (3,000 Rabbit rows): took its **first 2,000
  data rows** into `/tmp/bo-one2000/herd-2000.csv`, read it through the app's own
  `UniversalPedigreeImporter.parse`, wrote it with `exportWorkspaceBackupJson`, and wrote that
  1,493,434-byte backup into the app's fallback record `pedigree_local_db → sqlite_files →
  pedigree_fallback_json` with scripts blocked, as `seed.mjs` does. The keeper build booted and
  built its own SQLite store. **No new fixture was added.**
- Workspace: single species Rabbit, name `One Among 2000`, **2,000 Active** animals
  (`Active (2000)` at both widths). Target: row 1500 of the slice — `Bulk Rabbit 1500`, `R-1500`,
  `REG-B-1500`, Doe, New Zealand Standard, Active, `8 lb 6 oz`, `Hutch A-21`, breeder
  `Bulk Importer`.

### What failed

**No route failed.** All three named routes (and the extra registration route) found the right
animal at both widths, as the first row, with no pause over half a second. The keeper-facing
observations left open, and not fixed here: (1) no separate ear-tag field — tag and tattoo are one
stored field (pair 5 in `ONE_THING_TWO_NAMES_2026-12-15.md`); (2) the search hint and accessible
name omit the registration number although the search matches it, and the box has no visible label
(register row `decision-herd-search-copy`); (3) the no-match sentence says "filter" and
`Clear Search` clears text only (same register row).

### Files changed

- Added `docs/agent/findings/ONE_ANIMAL_AMONG_2000_2026-12-16.md`.
- Added this state page and 46 fresh screenshots under
  `docs/agent/state/one-animal-among-2000-2026-12-16/`.
- Added two rows to `docs/README.md` (findings page and this state page).
- Appended one wire entry signed `bo` with `npm run wire:append -- --author bo ...` and ran
  `npm run wire:index`.
- Scratch scripts (`.scratch/`) and `/tmp/bo-*` raw JSON are not committed.
- No file under `src/`, no gate, ceiling, count, budget, deploy file or keeper-facing word changed.
  `prompts/master_system_prompt.md`, the scorecard, deploy files, budgets and AskKim/Pedigree were
  not touched.

## PART 2 — FOR AI / DEVELOPERS

- **Seed chain:** `scratch/bulk-3000.csv` (header + 2,000 rows) → `npx tsx .scratch/build-seed-2000.ts`
  (`UniversalPedigreeImporter.parse` on `emptyBase` from `buildFullPredefinedSampleSnapshot()` with
  only the `species-rabbit` profile; `settings.workspaceName = 'One Among 2000'`,
  `workspaceNameOnboarded = true`; `exportWorkspaceBackupJson`) → `node .scratch/seed-profile.mjs
  /tmp/bo-profile-<width> <width> <height>` (playwright `launchPersistentContext`, scripts blocked on
  first `/` load, IndexedDB `pedigree_local_db` / `sqlite_files` / `pedigree_fallback_json`, normal
  boot, 12 s wait, check `/herd/` shows `Active (2000)` and no `Select Livestock Herd`). Both seeds
  exited 0.
- **Driver:** `node .scratch/walk-one-animal.mjs <width> <height> routes|extra`; routes in order 01
  tag `R-1500`, 02 name `Bulk Rabbit 1500`, 03 tattoo `r-1500`, 04 registration `REG-B-1500`. Each
  route run: fresh persistent context on the seeded profile, goto `/`, wait `#page-title`, click the
  visible `a, button` whose trimmed text is `Herd`, wait `/Viewing 1–\d+ of 2000/`, click
  `input[aria-label^="Search Rabbit by"]`, type with `delay: 0`, wait for row button matching
  `/Bulk Rabbit 1500/` inside `[role="region"][aria-label$="herd list"]`, click it, wait for
  `/Registration \/ GC/` in `main`. Extra run: type `zzz-no-such-rabbit`, wait for the no-match
  sentence, then sweep `b`, `R-15`, `1500`, `Bulk Rabbit 15`, `Bulk Rabbit 1500`, `R-1500`,
  `REG-B-1500` clearing with `Control+A` and `Backspace`.
- **Probe:** `input` listener (per-event `performance.now()`), `MutationObserver` on `main`,
  `requestAnimationFrame` timestamp loop, `PerformanceObserver` for `longtask`. Waits 650 ms (routes
  and no-result) or 600 ms (sweep) after typing before stopping the probe.
- **Raw measurements:** `/tmp/bo-one2000/walk-{390,1280}-{routes,extra}.json` (not committed; the
  tables in the findings page carry every value used). Screenshots are 46 PNGs (~3.6 MB) in
  `docs/agent/state/one-animal-among-2000-2026-12-16/`, written by the driver.
- **Checks on the branch tip:** `npm run audit:docs -- --check` PASS (0 findings; 4144 files
  scanned, 69 READMEs); `npm run verify:gates` PASS (every gate in the static half is green; the
  coverage floor is not run by this command). No app source was touched, so no committed build
  change exists.
- **Landing:** **not landed — `origin/main` is red at `10664298f`.** Its `Test, Typecheck & Build`
  check failed at step 54, `Verify every screen reflows at 400% and 200% zoom` (run 49712005183,
  job 153138113496); the other main checks passed. Per the job rule the commits stay on branch
  `job-22-one-among-2000` based on `10664298f0367e1d92480b1fcd16d07f74de29af`: findings commit
  `b3692d3b2`, wire commit `9526b22f8`, plus this check-and-hold record. The wire entry records
  the same.
