SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Release walk — 2026-12-14

**Tip built and walked:** `e09c6fa8257ad861be108e208be059eeb00aee00` (`origin/main`, 2026-12-14 21:49 UTC, "chore(registry): auto-claim, renumber, and rebuild renders")
**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This is a walk, not a fix. I built the app from current `origin/main`, ran it, and walked seven keeper
paths in a browser at 390 px wide and at 1280 px wide. Nothing in the app was changed. Every step
passed. Two things are worth Kim's eye and are written under "Two things to know" below; neither is a
break.

The bar I walked against is [`V3_TAG.md`](./V3_TAG.md): CSV import works, and records read back out of
the Breeding page's month grid. Both hold. The Evans and Everbreed importers were not walked, because
the tag does not include them.

### The seven steps

| # | Step | 390 px | 1280 px | Evidence, one line |
| --- | --- | --- | --- | --- |
| 1 | Fresh workspace, then one animal through Add Animal | PASS | PASS | Setup's three steps ran; Home showed "Workspace ready. Register your first animal when you are."; Herd → Add Rabbit → Save Rabbit said "Walk Doe One (No ID) saved." and the list showed `Active (1)`, `Does (1)`. |
| 2 | CSV import of `willow-lane-rabbits.csv` | PASS | PASS | Toast: "import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries."; Herd then showed `Active (6)`, `Bucks (2)`, `Does (4)` — 2 + 4 = 6, and the counts agree. |
| 3 | A breeding read back out of the month grid | PASS | PASS | Logged Juniper × Maple on 2026-12-14 ("Logged Juniper × Maple and cascaded 6 chores."); December's grid drew "Bred: Maple × Juniper" on the 14th (`Bred: 1`), January 2027 drew "Due (Kindling): Maple × Juniper" on the 14th (`Due: 1`). |
| 4 | Delete an animal, herd counts, Archived list, Restore to Active | PASS | PASS | "Cedar is gone for good."; counts went `Active (5)`, `Archived (1)`, `Bucks (1)`, `Does (4)`; Archived listed Cedar with a `· Archived` marker; "Restore to Active Herd" was offered and said "Restored 1 animal back to Active herd.", counts back to `Active (6)`. |
| 5 | Backup export, then import into a second empty workspace | PASS | PASS | Export: "Saved pedigree-archive-2026-12-14-221840.zip (6 animals · 0 photo files · 4.7 KB)."; the second, empty workspace's inspector read "Animals 6 (6 active / 0 arch) · Breedings / Chores 1 / 6", then "Restored archive \"backup-export.zip\"." and its herd showed `Active (6)`. |
| 6 | Sample-data card: load one species, load a second, remove one | PASS | PASS | Rabbit loaded: "Sample data: 326 records across 1 species · 293 sample animals"; "Explore more" added Goat: "651 records across 2 species · 586 sample animals"; removing Goat's samples left "326 records across 1 species · 293 sample animals". |
| 7 | Manual App Offline Mode on, three ordinary screens | PASS | PASS | Switch read "Status: Manual App Offline Mode" and "Manual App Offline Mode — network actions held locally."; Home, Herd and Breeding all drew with that banner, and no request left for another host on any of the three. |

Screenshots for every step at both widths are in
[`docs/screenshots/release-walk-2026-12-14/`](../screenshots/release-walk-2026-12-14/), named
`step<number>-<what>-<width>.png`.

### What I pressed, step by step

1. **Fresh workspace.** Getting Started step 1 named the workspace "Walk Herd"; step 2 kept Rabbit;
   step 3 chose "Add your first animal" and "Finish setup". Home then offered "Register your first
   animal". That button opens the Herd screen, so the animal went in through Herd → **Add Rabbit**:
   name "Walk Doe One", sex Doe (already selected), breed New Zealand (pre-filled), **Save Rabbit**.
   The toast named the animal and the row appeared as `Doe · New Zealand · Active`.
2. **CSV import.** Import / Export Hub → "Spreadsheet & JSON Pedigree Importer" → the CSV file input →
   `willow-lane-rabbits.csv`. The preview said "Staged Files (1)", "5 rows · 11/11 mapped", "Isolated
   Species Detected: Rabbit", "6 parent links". Then **Merge 5 Animals & 0 Records Into Workspace**.
   The Herd list held the five imported animals plus mine, with their weights and pens.
3. **Breeding calendar.** Breeding page → Sire Juniper, Dam Maple, Breeding Date 2026-12-14, Initial
   Status "Bred Today / Confirmed Fall-Offs" → **Log Rabbit Breeding**. The ledger row read
   "Maple × Juniper · Bred · COI 0.00% / Bred Dec 14, 2026 · Due Jan 14, 2027". The month grid is
   behind the **Breeding Calendar** button; December 2026 drew the bred pill on the 14th, and **Next
   month** drew the due pill on 14 January 2027. At 390 px the pills shorten to "Bred" and "Due"; the
   counts strip still reads `Bred: 1` and `Due: 1`.
4. **Delete.** Herd → Cedar → **Edit** → **Delete Animal** → **Delete anyway** (this only opens the
   warning) → **Delete anyway** again (this deletes). Then Herd status → Archived. The archived page
   offered **Restore to Active Herd**, and after the tap the animal was Active again.
5. **Backup.** Import / Export Hub → **Complete Archive (.ZIP)**; the file downloaded as
   `pedigree-archive-2026-12-14-221840.zip`. A second browser profile was set up as a new, empty
   workspace ("Second Walk", Rabbit, "Import my records"). Its hub → **Restore / Replace (.JSON /
   .ZIP)** → the same file → the Pre-Restore Inspector read the archive → **Confirm & Replace
   Workspace Data**.
6. **Sample data.** A third fresh workspace ("Sample Walk", Rabbit only) → Home → **Load a sample
   herd**. Then Settings → Species & Units → **Add Livestock** → Goat preset → **Add Livestock** →
   **Save Workspace Preferences** → Home → **Explore more**. Then the strip's **Remove sample data —
   choose a species or all** → **Remove Goat sample data** → **Remove Goat sample data**.
7. **Offline mode.** Settings → **Developer** → **Open All Sections** → **Enable Manual Offline
   Mode**. Then Home, Herd and Breeding, each at both widths.

### Two things to know (not breaks)

- **The month grid is one tap in.** `V3_TAG.md` calls the month grid on the Breeding page the bar. The
  Breeding page itself shows the pairing logger and the ledger; the grid opens from a **Breeding
  Calendar** button as a dialog. It works, and it drew both the bred day and the due date. Kim should
  know the grid is behind a tap, in case "on the Breeding page" was meant to be visible without one.
- **Delete needs two taps on the same word.** The first **Delete anyway** only swaps the ask row for
  the "Delete Cedar for good?" warning; the second one deletes. Nothing says the first tap was not the
  delete, so a keeper can stop there and think it is done. The wording is a team ruling, so this is a
  note, not a change.

### What this walk does not prove

- It is a desktop Chromium (headless, 159) on Linux, not a phone. The device bar in `V3_TAG.md` is
  untouched by this page.
- The sandbox had no font configuration at first, and the Breeding screen killed its tab until I gave
  Chromium a fontconfig file. That was this sandbox, not the app; the same screen drew normally after.
  The app's own Startup Recovery Guard then showed once on the Breeding route ("3 interrupted
  startups within 60 seconds") and cleared itself. Both are recorded here so nobody reads them as app
  findings.
- The Evans and Everbreed importers, the Calendar screen, and the ten keep-off modules were not
  walked. They are outside the tag.

## PART 2 — FOR AI / DEVELOPERS

### The job

| Item | Value |
| --- | --- |
| Chat | `freebuff/11aef1fac84f9b9372935c4b` |
| Branch | `release-walk-2026-12-14`, cut from `origin/main` at `e09c6fa8257ad861be108e208be059eeb00aee00` |
| Build | `npm ci`, then `npm run build` on that sha; served with `npx vite preview --port 3004 --host 0.0.0.0` |
| Browser | Playwright Chromium 159.0.8154.6 (headless shell), viewports 390×844 and 1280×900 |
| Rootless browser recipe | The project's own recipe in [`rules/BROWSER_EVIDENCE.md`](./rules/BROWSER_EVIDENCE.md): `npx playwright install chromium`, then the Ubuntu 24.04 `.deb` closure fetched with `apt-get download` into a local dir, `dpkg-deb -x` into a sysroot, `LD_LIBRARY_PATH` pointed at it, and a `FONTCONFIG_FILE` pointing at a one-dir `fonts.conf`. Without the fontconfig file, any screen that draws text through Skia (the Breeding calendar) aborts the renderer with `FATAL:...SkFontMgr_FontConfigInterface.cpp:163 Not implemented` — a sandbox gap, not an app defect. |
| Workspaces walked | Three persistent profiles: `A` (steps 1–5 export), `B` (step 5 restore, empty), `C` (steps 6–7) |
| Screenshots | `docs/screenshots/release-walk-2026-12-14/`, `step<n>-<what>-<width>.png` |
| App code, tests, gates, deploy files | Untouched. This branch carries docs and screenshots only. |

### The exact strings, per step

1. Toast `Walk Doe One (No ID) saved.`; Herd `Active (1)`, `Does (1)`; row `Doe · New Zealand · Active`.
2. Toast `Spreadsheet & JSON Pedigree Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.` and `Import worked: 5 animals and 5 weights added from Spreadsheet & JSON Pedigree Importer.`; Herd `Active (6)`, `Bucks (2)`, `Does (4)`; `Viewing 1–6 of 6`.
3. Toast `Logged Juniper × Maple and cascaded 6 chores.`; ledger `Maple × Juniper · Bred · COI 0.00%` / `Bred Dec 14, 2026 · Due Jan 14, 2027`; December grid cell 14 `Bred: Maple × Juniper`, strip `Bred: 1`, `Due: 0`; January 2027 cell 14 `Due (Kindling): Maple × Juniper`, strip `Due: 1`; the cell's `aria-label` is `Thu, 14 January 2027, 1 event`.
4. `Cedar is gone for good. With it: none. Kits keep a marker. Backups: Hub → Backups.`; counts `Active (5)`, `Archived (1)`, `Bucks (1)`, `Does (4)`; archived row `Cedar / CED-4 / · Archived / Buck · New Zealand Red · Archived / Unweighed`; archived page `CED-4 · Rabbit · Archived · Archived (Pedigree Retained)` and `This animal is archived. Its record can be restored to the herd.`; restore toast `Restored 1 animal back to Active herd.`; counts `Active (6)`, `Archived (0)`.
5. Export toast `Saved pedigree-archive-2026-12-14-221840.zip (6 animals · 0 photo files · 4.7 KB).`; inspector `Walk Herd · Mode: Replace Current Workspace`, `Animals 6 (6 active / 0 arch)`, `Breedings / Chores 1 / 6`, `Replace Impact Summary: Current workspace (0 animals) → Incoming (6 animals, net +6)`; restore toast `Restored archive "backup-export.zip".`; hub counts `6 animals · 1 breeding`, `1 species · 6 chores`; herd `Active (6)`.
6. Strip after Rabbit `Sample data: 326 records across 1 species` / `293 sample animals`; menu `Remove Rabbit sample data 326`, `Remove Goat sample data 325`, `Remove all sample data 651`; after Explore more `651 records across 2 species` / `586 sample animals`; confirm `Remove 325 sample records in Goat? Only sample data is removed — your own and imported records are not touched.`; after removal `326 records across 1 species` / `293 sample animals`. No toast was captured for the removal; the strip and the menu counts are the evidence.
7. Toggle `aria-pressed=true`, label `Disable Manual Offline Mode`, `Status: Manual App Offline Mode`, `Manual App Offline Mode — network actions held locally.` on Home, Herd and Breeding. Herd showed `Active (11)`, `Archived (282)` (the Rabbit sample herd), `Viewing 1–11 of 11`. No request to a host other than `127.0.0.1:3004` was recorded on the three screens; that does not contradict the five paths `V3_TAG.md` names, which are not on these three screens.

### Notes for the next run

- The Breeding month grid is `BreedingCalendarPanel` behind `BreedingCalendarModal`, opened by the
  `Breeding Calendar` button on `src/components/BreedingScreen.tsx`. `V3_TAG.md` reads "the month grid
  on the Breeding page"; if the bar means "visible without a tap", that is a product call for Kim, not
  a defect.
- The delete ask is `src/components/animalEditor/DeleteAnimalDialog.tsx`: `Delete anyway` sets
  `confirming`, and the second `Delete anyway` calls `onDeleteAnyway`. Two taps on the same label is
  the shape; the wording is Bea's ruling, so it was not changed.
- Restoring a deleted animal keeps the archive marker and comes back `Unweighed`, which matches
  [`DELETE_RESTORE_COUNTS_2026-12-14.md`](./DELETE_RESTORE_COUNTS_2026-12-14.md). It is not a break.
- `docs/agent/START_AS_A_NEW_ASSISTANT.md` is at `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`; the
  path in the job brief is one folder short.
