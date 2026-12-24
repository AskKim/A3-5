SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Memo Pad device-storage note removed (MEMO-NOTE-OUT-1), 2026-12-23

**Last-Edited Timestamp:** 2026-12-23
**Job:** `MEMO-NOTE-OUT-1`. By Kim's call, remove the whole device-storage note block under the Memo Pad and its inline `Open Import/Export` button, remove the now-unused prop/icon plumbing, close a11y INFO finding F5, land through the Merge Train, and record it.
**Base:** fresh `AskKim/A3-5` `origin/main` `ab34fb04a` (2026-12-23T23:59Z merge train); branch `dana-memo-note-out-2026-12-23`.
**Code commit:** `6d877dd9237dbdcd724920aea57f8946621add6d` (`6d877dd92`, 2026-12-24T00:12:05Z).
**Merge:** `72e199cf52357e3a600158b308a0e6a184142015` (`72e199cf5`, 2026-12-24T00:12:55Z, merge train `queue-1798071133508-6d877dd`).
**Wait:** 84 s from commit-ready (`6d877dd92`) to merged (`72e199cf5`); `npm run land` printed `LANDED 72e199cf5 on main (83s)`.

## PART 1 — FOR HUMANS

**What was removed:** the `<aside>` block at the end of `SpeciesMemoScreen`: the `Info` icon and the sentence `Memo Pad entries are saved on this device. Keep your own backup copy: Open Import/Export.` with its inline `Open Import/Export` button. Kim's call: all memory in the app lives on the device because there is no cloud, so the note does not belong on the Memo Pad. No replacement sentence was added. The screen gets no note there.

**Prop and icon plumbing removed:** the aside was the only user of the `Info` icon import in `SpeciesMemoScreen.tsx` and of the optional `onOpenBackupHub` prop. Both were removed. The prop's only caller was `src/components/routes/memo.tsx`; its wiring `onOpenBackupHub={openHubDoor ? () => openHubDoor('backup') : undefined}` and the now-unused `openHubDoor` destructure were removed there. `openHubDoor` stays for the other routes.

**Test:** removed the test `puts the one-line memo before the short backup note and offers the Import/Export door` from `speciesMemoScreenFlows.render.test.tsx`, plus the `onOpenBackupHub` mock and `within` import that only that test used.

**Nothing else changed:** the header subtitle (`Saved automatically on this device.`), footer `Stored locally on device` / last-saved line, character counter, layout, save behaviour, and every other screen stay as they were. No bundle, precache or boot ceiling was raised; the build got smaller.

**A11y finding F5 closed:** [`A11Y-PREFLIGHT-2026-12-23.md`](./A11Y-PREFLIGHT-2026-12-23.md) recorded F5 INFO for the inline `Open Import/Export` button (19.5 px tall). The F5 finding, the F5 row in the Unresolved table and the `FLAG` line now say the Memo Pad block and its button were removed by Kim's call in merge `72e199cf5`. No other finding changed.

## PART 2 — FOR AI / DEVELOPERS

### Files touched (code commit `6d877dd92`)

- `src/components/SpeciesMemoScreen.tsx` — removed the `Info` import, `onOpenBackupHub?: () => void` prop, its destructure, and the final `<aside>` block (lines 647-671 on `ab34fb04a`).
- `src/components/routes/memo.tsx` — removed the `onOpenBackupHub` prop pass and the `openHubDoor` destructure (only used by that prop).
- `src/components/__tests__/speciesMemoScreenFlows.render.test.tsx` — removed the note/button test, the `onOpenBackupHub` mock and the `within` import.
- `KNOWLEDGE_BASE.md` — regenerated with `npm run knowledge:write`: 702 source files, 252,030 lines (was 252,060); tests 254,172 lines (was 254,199); `src/components/` 113,103 lines (was 113,133); `memo` route 50 lines (was 51).
- Docs follow-up commit: `docs/agent/state/MEMO-NOTE-OUT-2026-12-23.md` (this page), `docs/agent/state/A11Y-PREFLIGHT-2026-12-23.md` (F5 finding, F5 unresolved row and `FLAG` line only), `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`.

### Checks

| Check | Result |
| --- | --- |
| `npx vitest run src/components/__tests__/speciesMemoScreenFlows.render.test.tsx src/components/__tests__/speciesPanels.render.test.tsx src/components/__tests__/routeTable.test.tsx` | PASS — 3 files / 63 tests (Memo Pad flows file included) |
| `npm run lint` (`tsc --noEmit`) | PASS |
| `npm run verify:bundle-budget` | PASS — both directions under every ceiling |
| `npm run build` | PASS — precache 124 entries / **4639.10 KiB before** (`ab34fb04a`) → 124 entries / **4638.12 KiB after** (0.98 KiB smaller) |
| `npm run knowledge:write` | PASS — `KNOWLEDGE_BASE.md` regenerated |
| `npm run verify:gates` | PASS |
| `npm run verify:landing-tree` | PASS |
| `git diff --check` | PASS (clean) |

Bundle budget figures (`scripts/chunk-budget.json` unchanged; no ceiling raised):

| Direction | Measure | Build result | Ceiling |
| --- | --- | --- | --- |
| Dev preview (base `/A3-5/`) | chunks / edges / largest chunk | 115 / 657 / 371 KiB | 115 / 657 / 371 KiB |
| Dev preview | precache | 132 entries / 4972 KiB | 132 entries / 4976 KiB |
| Dev preview | boot | 21 chunks / 1198 KiB | 29 chunks / 1217 KiB (keeper 1213 + 4 KiB allowance) |
| Keeper (base `/`) | chunks / edges / largest chunk | 107 / 610 / 370 KiB | 112 / 641 / 372 KiB |
| Keeper | precache | 124 entries / 4641 KiB | 133 entries / 4655 KiB |
| Keeper | boot | 21 chunks / 1195 KiB | 29 chunks / 1213 KiB |
