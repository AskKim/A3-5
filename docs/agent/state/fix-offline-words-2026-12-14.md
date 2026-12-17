SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fix: the offline notice says one thing twice — 2026-12-14

**Branch:** `fix/offline-notice-words`, cut from `origin/main` at `b411c953e` (fetched 2026-12-15)
**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

Tag-walk finding 2 said that Manual Offline is one condition described two ways. On a phone the bar
read `Manual App Offline Mode — network actions held locally.` On a wide screen the pill read `App
Offline`, with the meaning hidden in a hover line. A keeper who moves between a phone and a desktop
had to work out whether those were the same thing. They were.

Now both shapes say the same thing in the keeper's own words:

- Phone and tablet, under 1024 px — the bar: **Manual Offline — network held, work saved here.**
- 1024 px and wider — the pill: **Manual Offline — work saved here**, with the hover line
  **Manual Offline — manage in Development**.

The bar is still the teacher: it adds that the app holds its network work. The pill says the same
condition and the one thing a keeper most needs to trust — the work is saved on this device.

The pill's start moved from 640 px to 1024 px. It did not fit the header at 768 px: the Settings
button went off the right edge and could not be pressed (measured, below), and Settings is the way to
turn the mode off. Between 640 and 1023 the bar now shows instead, so the state is still named at
every width.

## PART 2 — FOR AI / DEVELOPERS

### What the code said (read on `b411c953e`)

| Shape | Words before | Where |
| --- | --- | --- |
| Sentence bar | `Manual App Offline Mode — network actions held locally.` | `src/App.tsx:905` |
| Pill label | `App Offline` | `src/App.tsx:787` |
| Pill hover line | `Manual App Offline Mode enabled — click to manage in Development` | `src/App.tsx:776` |

Both shapes sit behind one guard, `!isOnline`, and both pick their manual word with one test,
`connectivity.reason === "manual_offline"` (`src/storage/storageProtection.ts:663`, folded from
`setManualOfflineMode`). So they name the same state, exactly. They could never show together: the
bar was `sm:hidden` and the pill `hidden sm:inline-flex`.

What differed was the account. The bar named the mode and its effect. The pill named only "offline" —
the same word a dead zone produces — so on the desktop a keeper could not tell a choice from a
failure. The bar was the truer account; the pill took it.

### The words now

| Shape | Words now |
| --- | --- |
| Sentence bar, under 1024 px | `Manual Offline — network held, work saved here.` |
| Pill, 1024 px and wider | `Manual Offline — work saved here` |
| Pill hover line | `Manual Offline — manage in Development` |

`Manual Offline` is the name the keeper already meets: the switch is **Enable Manual Offline Mode** and
its status line reads `Status: Manual App Offline Mode`. No new noun was added. The claim is the
careful one the bar already made — the app holds its network work — not "nothing leaves the device",
which `AskKim/buffy` `audits/OFFLINE_READINESS_2026-12-14.md` shows is false while the switch is on (five paths
still leave).

### The layout and the measurement that moved it

The pill at `sm` was measured in Chromium 159 at four widths, with Manual Offline on, on the branch
build and on a build of `origin/main`:

| Width | Before: pill | After, at `sm` (rejected) | After, at `lg` (shipped) |
| --- | --- | --- | --- |
| 640 | pill 108 px, header fits | fits | bar shows, header fits |
| 768 | pill 108 px, header 776 px wide, Settings partly clipped but pressable | pill 232 px, **Settings right edge 900 px, not pressable** | bar shows, header fits, Settings pressable |
| 1024 | fits | fits | pill 232 px, header fits, Settings pressable |
| 1280 | fits | fits | fits: pill right edge 1097 px of 1280, Settings at 1157–1256 |

So the swap sits at `lg`, and `src/App.tsx` carries a shorter `sm`-free class pair: bar `lg:hidden`,
pill `hidden lg:inline-flex`. The two classes are asserted equal in the test, so no later edit can
draw both or neither.

The bar got shorter for a measured reason too: the old 53-character bar was already truncated at
390 px (scrollWidth 323 px in a 312 px box). The new 47-character bar measures 275 px of 275 px — no
truncation, so the keeper reads the whole sentence on a phone.

### Bytes: the keeper entry chunk did not grow

| Build | Entry chunk | Command |
| --- | --- | --- |
| `origin/main` `b411c953e` | 380,923 B | `npm run build` in a worktree of `origin/main`, then `stat -c %s dist/assets/index-*.js` |
| This branch | 380,912 B | same command on the branch |
| Ceiling | 380,928 B (372 KiB, `scripts/chunk-budget.json`) | `npm run verify:chunks` |

The change is 11 B smaller than the tip it is cut from, and `npm run verify:chunks` prints PASS. No
budget, ceiling or gate file was touched. One correction to the brief: the keeper entry chunk did not
have 151 B of room on this tip — measured against the 372 KiB ceiling it had **5 B** (380,923 B of
380,928 B). The new words were chosen to fit that, which is why the pill is short and the hover line
lost `enabled` and `click to`.

### The test

`src/app/__tests__/offlineNoticeWords.test.ts` — red first on the old words, green on the new ones. It
reads the three manual-offline literals out of `src/App.tsx` in source order (hover line, pill label,
bar) and asserts:

- all three contain `Manual Offline` — the old pill `App Offline` failed here;
- the pill and the bar both say the work is `saved here` / `stays here` — the old pill failed here;
- the bar alone carries the network half (`network` and `held`) and the pill is shorter than the bar;
- the two shapes swap at the same breakpoint, and that breakpoint is `lg`.

### What was seen on screen

Built app served with `npx vite preview --port 3005`, driven with Playwright Chromium 159 at
390×844, 640, 768, 1024 and 1280×900, Manual Offline switched on through Settings → Developer →
Enable Manual Offline Mode (`Status: Manual App Offline Mode`). Screenshots:
`docs/screenshots/fix-offline-words-2026-12-14/` — `offline-bar-390.png`, `offline-pill-1280.png`,
and the `before-*` pair from the `origin/main` build.

- 390 px: the bar reads `Manual Offline — network held, work saved here.` whole, no ellipsis.
- 1280 px: the header pill reads `Manual Offline — work saved here`, and the page draws normally
  around it.

### Files touched

- `src/App.tsx` — three manual-offline words, and the shape pair moved from `sm` to `lg`.
- `src/domain/bootEntryLocks.ts` and `EXTRACTION_INVENTORY.md` §0.2 — the re-pinned `src/App.tsx`
  hash, written by `npm run relock:boot -- --write`, the tool the lock names for a sanctioned boot
  edit. The lock still guards the same three files.
- `src/app/__tests__/offlineNoticeWords.test.ts` — new test.
- `docs/agent/state/fix-offline-words-2026-12-14.md` — this page.
- `docs/README.md` — its row.
- `docs/screenshots/fix-offline-words-2026-12-14/` — four screenshots.

### Checks run

`npx vitest run src/app/__tests__/offlineNoticeWords.test.ts src/domain/__tests__/modularLayerArchitecture.test.ts`
— 20 passed. `npx tsc --noEmit` — clean. `npm run build` — clean. `npm run verify:chunks` — PASS
(every bundle budget held). `npm run relock:boot` — PASS, three locked files match.
`npm run verify:dual-audience` — OK. `npm run audit:docs -- --check` — this page's README row added;
the audit's other four findings are on the tip and not from this change.

Not run, and why: `verify:coverage` (CI owns the floor; the Merge Train runs it on the landing),
`verify:reflow-browser` and `verify:hidden-omission` (no import, route or module changed).
