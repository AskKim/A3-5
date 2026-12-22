SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Walk findings — every keeper and first-run walk, 2026-12-12 to 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

This page holds every walk of the app: what a stranger or a keeper met, what was still open after it, and what was fixed.

Six walks, on real builds at phone width (390) and desktop width (1280), from 2026-12-12 to 2026-12-14.

Read "Open findings first" below. It lists every finding that is still open and the part of this page that holds its evidence.

The parts are in date order: the first-run walk, then two walks on 2026-12-13, then the heavy-use walk and the edge-case sweep, then the walk with a herd to bring in.

A fixed finding keeps its row here, with the commit and the check that proved it, so the row is never lost.

Where two walks measured the same thing and disagree, both numbers stay and the newer one is named as newer.

## PART 2 — FOR AI / DEVELOPERS

This page merges six walk pages into one. The bodies are verbatim: each source page appears under its own part heading, with its headings demoted two levels, so every number, command, path, defect id and "not walked" line is the source's own. Only the two SPDX lines of a source are dropped, because this page carries the licence header. The six archived source pages live in `AskKim/buffy` under `archive/agent/`.

**Provenance**

| Part | Source page | What it holds | Dates it covers |
| --- | --- | --- | --- |
| [W1](#part-w1) | `FIRST_RUN_WALK.md` | The breeder's first-run walk: 2 fails, 1 checked and not a defect, 7 passes, 2 not walked. | 2026-12-12 |
| [W2](#part-w2) | `WALK_FIRST_TIME_KEEPER.md` | A stranger's first ten minutes: 16 findings, the earlier walk's row re-checked, 7 passes, 3 fixed afterwards with their commits. | 2026-12-13 |
| [W3](#part-w3) | `KEEPER_WALK_2026-12-13.md` | The full keeper walk: 26 findings, 13 passes, 6 things not walked. | 2026-12-13 |
| [W4](#part-w4) | `HEAVY_USE_EDGES.md` | The heavy-use walk: 5 breaks with their plan rows, 7 things that did not break, 4 things not tried. | 2026-12-13 |
| [W5](#part-w5) | `EDGE_CASE_SWEEP.md` | The edge-case sweep: deletes, double taps, offline, in three passes with the tests behind each fix, and what is left. | undated on the page; it quotes `pedigree-full-backup-2026-12-12-115401.json`, so its third pass is 2026-12-12 |
| [W6](#part-w6) | `FIRST_TEN_MINUTES_WALK.md` | A stranger with their own herd: 1 dead end, 4 confusing messages, 8 rough edges, 1 fixed afterwards, 9 things that worked, the round trip record by record, 5 named defects, 6 not checked. | 2026-12-14 |

**Contents**

- [W1 — the breeder's first-run walk, 2026-12-12](#part-w1)
- [W2 — a first-time keeper's walk, 2026-12-13](#part-w2)
- [W3 — a keeper's walk through the built app, 2026-12-13](#part-w3)
- [W4 — heavy-use edge walk, 2026-12-13](#part-w4)
- [W5 — edge-case sweep, deletes, double taps, offline](#part-w5)
- [W6 — the first ten minutes with a herd to bring in, 2026-12-14](#part-w6)

### Open findings first

Every row below is an open finding. A label such as `KEEPER 6` is the source page's own row number; the part link goes to the evidence. The few findings that were fixed are in the table after this one, with the commit that fixed each.

| Finding | What is open | Part |
| --- | --- | --- |
| `FIRST_RUN 1` | The Kits chip reads `Kits (0)` while three kits sit in the herd. Fix owned by another chat; plan row W1 of `docs/plans/workorder-first-run-walk-fixes.yaml`. | [W1](#part-w1) |
| `FIRST_RUN 2` | A hard cull comes back with one click: the archived page offers `Restore to Active Herd` and the editor still lists `Kit / Active / Junior`. Owner ruled a hard cull is final; plan row W2. | [W1](#part-w1) |
| `WALK_FIRST_TIME 2` | The sample herd is offered directly after the keeper chose "add your first animal", and is easier to reach than the keeper's own next step. | [W2](#part-w2) |
| `WALK_FIRST_TIME 3` | Two buttons do the same thing on an empty herd (`+ Add Rabbit`, `Register First Rabbit`). | [W2](#part-w2) |
| `WALK_FIRST_TIME 4` | Three sort selects and a breed-view select are shown before one animal exists. | [W2](#part-w2) |
| `WALK_FIRST_TIME 6` | Parent fields are hidden inside a collapsed "More details" section 1,048 px down the form; works once found. | [W2](#part-w2) |
| `WALK_FIRST_TIME 7` | `Juniper (No ID)` reads as an error about the animal, not as an empty ear-tattoo field. | [W2](#part-w2) |
| `WALK_FIRST_TIME 8` | `Direct Lineage` sits 1,303 px down a 1,902 px page at 390 (815 px of 1,198 px at 1280). | [W2](#part-w2) |
| `WALK_FIRST_TIME 9` | `Wright`, `Outcross` and `3-gen` are never explained, and the caveat is longer than the number. | [W2](#part-w2) |
| `WALK_FIRST_TIME 10` | `GC` is never expanded. | [W2](#part-w2) |
| `WALK_FIRST_TIME 12` | The pedigree opens at `Fit 31%`, so a keeper must zoom before one box can be read. | [W2](#part-w2) |
| `WALK_FIRST_TIME 13` | Opening `/pedigree/` selects the first animal in the herd, not the one just saved, and nothing says the picker changes it. | [W2](#part-w2) |
| `WALK_FIRST_TIME 14` | The backup banner names "Settings → Backups & Import", a section Settings does not have (also `KEEPER 16`). | [W2](#part-w2) |
| `WALK_FIRST_TIME 15` | The vault card reads `Unified Local Backup Vault (3)` and `3 snapshots` before the first export. | [W2](#part-w2) |
| `WALK_FIRST_TIME 16` | The first herd row starts at 848 px on a 844 px screen. | [W2](#part-w2) |
| `KEEPER 1` | The first herd row starts about 770 px down, under the banner and the toolbar. | [W3](#part-w3) |
| `KEEPER 2` | `Bucks` and `Does` include the kits, so a three-kit litter is counted twice in the chips. | [W3](#part-w3) |
| `KEEPER 3` | `Juniors (0)` wraps to a second line by itself. | [W3](#part-w3) |
| `KEEPER 4` | `Add Rabbit` and `Register First Rabbit` both open the same form, one above the other. | [W3](#part-w3) |
| `KEEPER 5` | `Register First Rabbit` on an empty Dashboard goes to `/herd/` and stops; the herd's own button must be pressed. | [W3](#part-w3) |
| `KEEPER 6` | The Sire and Dam pickers list the kits, so a kit can be recorded as a parent. | [W3](#part-w3) |
| `KEEPER 8` | `+21d`, `+42d`, `+56d` and `Custom` do not say they set the kindling date. | [W3](#part-w3) |
| `KEEPER 9` | The record's own facts start about 430 px down the animal page. | [W3](#part-w3) |
| `KEEPER 10` | `Wright` is unexplained and the animal page says `0% means the parents are unrelated`, which the missing parents do not support. | [W3](#part-w3) |
| `KEEPER 11` | `Wool / Fiber Harvests & IAGARB Scoring` is shown on a New Zealand Red with nothing tying it to a wool breed. | [W3](#part-w3) |
| `KEEPER 12` | `Earned Official Show Leg (+1 leg)` is a button inside the weight form with no sign whether it also saves the entry. | [W3](#part-w3) |
| `KEEPER 13` | The acquisition cost is stored two taps away and appears on no screen; the economics screen is not in this build. | [W3](#part-w3) |
| `KEEPER 14` | The pedigree tree is below the fold and starts at `Fit 31%`. | [W3](#part-w3) |
| `KEEPER 15` | The red `ARBA Registration Blockers Detected (15 3-gen nodes)` card appears on any young herd. | [W3](#part-w3) |
| `KEEPER 16` | The backup banner names a Settings section that does not hold the archive (also `WALK_FIRST_TIME 14`). | [W3](#part-w3) |
| `KEEPER 17` | `Developer` under Quick Launchers does nothing: no navigation, no dialog, address stays `/settings/`. | [W3](#part-w3) |
| `KEEPER 18` | `/tasks/`, `/shows/` and `/e-legs/` answer `This page is not here` although all three modules are `active`; E-Legs keeps `/herd/` so it cannot be bookmarked. | [W3](#part-w3) |
| `KEEPER 19` | The 404 page lays out at 980 px with no viewport meta, links at `/Pedigree/…` in a build at `/`, and explains only the switched-off screens. | [W3](#part-w3) |
| `KEEPER 20` | `Select Livestock Herd` opens over the setup card, leaving two headings and the step underneath. | [W3](#part-w3) |
| `KEEPER 21` | On a desktop the expanded device card fills the first screen with hardware jargon. | [W3](#part-w3) |
| `KEEPER 22` | The marketing paragraph, the pre-alpha warning and the stats strip come before `Your Livestock`. | [W3](#part-w3) |
| `KEEPER 23` | The memo's `Backups & Portability` paragraph is six lines, longer than the note. | [W3](#part-w3) |
| `KEEPER 24` | The Growth & Survival Lab filter chips carry no explanation of what each selects. | [W3](#part-w3) |
| `KEEPER 25` | Bench body condition offers `1`–`5` and `Custom (e.g. 1–9)`: two scales in one control. | [W3](#part-w3) |
| `KEEPER 26` | The top bar omits Bench, Growth, Memo and Import / Export; they are reachable only from cards or a Settings launcher. | [W3](#part-w3) |
| `HEAVY 1` | `7lb` or `-1` in the weight box saves a `Weight Check` row with no weight and no sentence; plan row in `docs/plans/workorder-heavy-use-edges.yaml`. | [W4](#part-w4) |
| `HEAVY 2` | A kindling of 0 live and 0 stillborn is saved as a real birth and moves 3 chores. | [W4](#part-w4) |
| `HEAVY 3` | The browser Back button discards a half-typed animal with no warning. | [W4](#part-w4) |
| `HEAVY 4` | A permanent delete finishes with no word that it worked. | [W4](#part-w4) |
| `HEAVY 5` | Half a backup is refused with a raw JSON parser sentence that names no file and no plain cause. | [W4](#part-w4) |
| `EDGE 1` | The hidden modules (Journal, Mileage, Economics, Feed, Judge) have no in-app walk until their flags flip. | [W5](#part-w5) |
| `EDGE 2` | The certificate gives a print sheet, not a downloaded `.PDF` file. | [W5](#part-w5) |
| `EDGE 3` | The export toasts still print `1 animals`; wording only, left out of the sweep's smallest fix. | [W5](#part-w5) |
| `TEN_MINUTES D1` | The import page points at an Evans `.HTM` importer this build hides; the only file filter is `.csv,.tsv,.txt,.json,.zip`. | [W6](#part-w6) |
| `TEN_MINUTES C2` | `Weight (lbs)` refuses `7 lb 4 oz`, the shape the herd row and the certificate print. | [W6](#part-w6) |
| `TEN_MINUTES C3` | A kindling date before the breeding date is refused with two dates and no line saying which to change. | [W6](#part-w6) |
| `TEN_MINUTES C4` | The kit checkbox and its caption can disagree, and no message says whether kit records were made. | [W6](#part-w6) |
| `TEN_MINUTES R1` | The Everbreed preview leaves `Rabbit ID` and `Date Acquired` unmapped and never says their values are dropped. | [W6](#part-w6) |
| `TEN_MINUTES R2` | Setup step 1 opens the `Device Setup Check` card expanded above the workspace name on a phone. | [W6](#part-w6) |
| `TEN_MINUTES R3` | Eleven dropdowns of about forty fields are offered after the page says all 11 columns matched. | [W6](#part-w6) |
| `TEN_MINUTES R5` | The restore inspector never says the workspace's name will change; "Second Barn" became "Pine Row Rabbitry". | [W6](#part-w6) |
| `TEN_MINUTES R6` | `/pedigree/` selects the first animal in the list, and exports draw at `34%` at phone width. | [W6](#part-w6) |
| `TEN_MINUTES R7` | `Download .HTM` and `Download .PDF` say nothing in the app; only the full backup reports itself. | [W6](#part-w6) |
| `TEN_MINUTES R8` | A row with one more cell than the header shifts every later value with no warning. | [W6](#part-w6) |

**Fixed, with the commit and the check that proves it**

| Finding | Fix | Proved by |
| --- | --- | --- |
| `WALK_FIRST_TIME 1` | An empty workspace opens with a "Register your first animal" card and button at 179 px (390) and 155 px (1280); commit `b0d9ea3dc`. | Seen in a browser at 390 and 1280 on the tree that commit makes. |
| `WALK_FIRST_TIME 5` | Sire and Dam sit on the open form under a heading that says **Parents**, label `Parents (Rabbit Only)`; commit `c822702f4`. | Seen at both widths: `Parents` visible with no details group opened and Flint selectable as the Sire. |
| `WALK_FIRST_TIME 11` | The red ARBA card became a neutral note, `ARBA registration readiness — 15 3-gen nodes not filled`; commit `a9994c64f`. | Seen at both widths: no `workspace-danger` class or child, no console error. |
| `TEN_MINUTES R4` | The `Turn on the Economics module…` sentence is gone; the fee controls stay behind the hidden module. Commit `5467b1eb8` (`fix(breeding): drop the Economics sentence a keeper cannot act on`). On fresh `AskKim/A3-5` `main` `a0c8166c2`, no `src/` file contains `Turn on the Economics module`, and the breeding form shows no such sentence at 390 or 1280. No test pins its absence. | Checked on fresh `main` `a0c8166c2` by the `NEW-KEEPER-COPY-WALK-1` walk at 390 and 1280 (`docs/agent/state/NEW-KEEPER-COPY-WALK-2026-12-22.md`) and a `src/` text search; no named test. |
| `TEN_MINUTES C1` | A finished external import now says `Import worked: 5 animals and 6 records added from <platform>.`, with the counts read from the workspace before and after the one write; a file whose rows are already here says so. The restore door's red refusal is cleared when the keeper picks a file for the spreadsheet importer and when the merge finishes, so it never sits beside a herd that did import. Defect IMP-619; the four raw error lines in the import tray became app sentences in IMP-620. | `clears a red restore refusal when the keeper picks a file for the spreadsheet importer` (it failed before the fix with the call removed — 1 failed, 10 skipped), `describeImportApplied` in `src/components/__tests__/importOutcomeMessages.test.tsx`, and the plain-sentence checks in `componentsBindingResiduals` / `externalImporterPanel.render`. |
| `EDGE` deletes, double taps, offline | Exact counts and plain sentences on every delete, a ref lock on five forms, an offline weigh-in and certificate. | The rendered-DOM tests named in [W5](#part-w5), and `scripts/edge-case-probe.ts` / `scripts/edge-case-probe-3.ts`. |

<a id="part-w1"></a>
## Part 1 — `FIRST_RUN_WALK.md`, the breeder's first-run walk (2026-12-12)

Source: `FIRST_RUN_WALK.md`. Body verbatim, headings demoted two levels.

### The breeder's first-run walk, 2026-12-12

#### PART 1 — FOR HUMANS

One pass through the first things a new breeder does, on a real build. **Two dead ends**, worst first:
the Kits chip says zero while the kits are in the herd, and an archived animal comes back to breeding
with one click even when it was hard-culled. Six steps passed, one was checked and cleared, and two
were not walked. The fixes are rows W1 and W2 of `docs/plans/workorder-first-run-walk-fixes.yaml`.
The owner's answer on the hard cull is in the plan: a hard cull is final, a sold animal comes back.

#### PART 2 — FOR AI / DEVELOPERS

One pass over the owner's own list, on a real build (`assets/index-DS2t3AN1.js`, served from a fresh
copy of `dist/`), at 1280x800 and 360x640, by the recipe in `docs/agent/rules/BROWSER_EVIDENCE.md`.
Each line is what was seen, with the steps to see it again. A failing line is a dead end she would
meet alone.

#### Fails

| # | What | Repeat |
| --- | --- | --- |
| 1 | **The Kits chip reads `Kits (0)` while three kits sit in the herd** — the herd lists `Copper Creek Crimson Clover Kit #1`, `#2`, `#3` under the dam, and the chip above it still says zero. Another chat owns this fix; recorded, not fixed here. | `/breeding/` → `Log Kindling / Counts` → status `Born`, date `2026-12-12`, `Live Born (kits)` 3 → `Save Outcome` → `/herd/` and read the chip. |
| 2 | **A hard cull comes back with one click.** An animal archived to the tab shows `Restore to Active Herd` on its own page, and its editor's status list still offers `Kit / Active / Junior`. The owner's answer: a hard cull (slated for butchering) is final and must not return to breeding; a soft cull means marked to be sold, and a sold animal can come back with its record intact. So the page must say which archive it is and offer the button only for the sold one. | `/herd/` → open an animal → `Edit` → status `Sold` → `Save Rabbit` → the archive prompt → `Keep in Archived Tab` → reopen the animal → press `Restore to Active Herd`. |

#### Checked and not a defect

- **The species sample counts differ.** `buildSampleDataForSpecies` gives **Rabbit 293 animals / 327
  records**, **Goat 293 / 326**, **Sheep 324 / 358**, so the step 2 rows are each species' own count;
  Rabbit and Goat share the animal total by construction, not by a copy. An earlier draft of this page
  called that a fail, and the builder proof says it was wrong.

#### Passes

- **Setup** — three steps, plain words (`Everything stays on this device. Nothing is uploaded, and no
  account is needed.`), name optional (`Leave this blank to keep My Workspace.`), `Finish setup` lands on
  `/` with `My Workspace — All Species` and the notice `Sample data: 327 records across 1 species`.
- **Add an animal, then edit it** — `Add Rabbit` on the sample herd first asks `Sample rabbit data is
  still here … Remove 327 sample records, then add` / `Keep both`; `Keep both` then `Save Rabbit` added
  `Willow Bend Juniper NZR-901`; `Edit` → cage `Hutch R-09` → `Save Rabbit` kept it.
- **Kindling adds the kits** — three kits appeared as real records (`NZR-20-K1..K3`, `Doe/Buck · New
  Zealand Red · Active · Hutch R-06`). Only the chip counts them wrongly (fail 1).
- **Sold and offload prompts** — saving `Sold` opens `Offload … to the cold store` with `Keep in Archived Tab` and
  `Offload to OPFS cold store`, so the offload is a choice, not a surprise.
- **Certificate** — `/breeding/` → `Breeding Cert` → `Download .HTM` gives
  `breeding-certificate-…-2026-11-13.htm` and it reads correctly, with the owner line handled as in B6b.
- **Search** — the herd box `Name, ID, breed…` finds by name (`Firestorm` → 1 row) and by tattoo
  (`NZR-201` → 1 row); a miss says `No rabbit records match this filter.`
- **360 wide** — `/`, `/herd/`, `/breeding/`, `/pedigree/`, `/settings/` all measure
  `scrollWidth 350` against `innerWidth 360`: no sideways scroll.

#### Not walked

- **Export then import the same file back** (step 6): not opened in this pass, so nothing is claimed
  about it.
- **The printed certificate as pixels** (step 5): the `.HTM` was downloaded and read as text; the page
  was not looked at in a print preview, so layout is unproven.

<a id="part-w2"></a>
## Part 2 — WALK_FIRST_TIME_KEEPER.md, a first-time keeper walk (2026-12-13)

Source: `WALK_FIRST_TIME_KEEPER.md`. Body verbatim, headings demoted two levels.


### A first-time keeper's walk, 2026-12-13 — findings only

**Last-Edited Timestamp:** 2026-12-13

#### PART 1 — FOR HUMANS

I walked the app as someone who has never seen it and does not know what a pedigree is: first open,
name a workspace, add one rabbit, add a second as its parent, look at the pedigree, try to back up.
A real build at `/`, at 390 px and at 1280 px. Nothing was fixed.

**16 findings.** The worst three:

1. **Nobody says what to do next after setup.** The screen says "Register your first animal when you
   are." with no button under it, and the species card that opens the herd is 1,304 px down on a
   phone; on a desktop the first 900 px are a device card with "~8 GB browser RAM · 4 CPU threads".
2. **The parent fields are hidden.** To record the second rabbit as the first one's parent you must
   open "More details (optional) — pedigree, registry numbers and notes", collapsed 1,048 px down the
   form, under a heading that never says "parent". It works once found.
3. **A herd of two animals is shown a red ARBA error card.** The pedigree prints "ARBA Registration
   Blockers Detected (15 3-gen nodes)" in red and "Fill the red boxes to clear it" before the keeper
   has ever heard of ARBA.

I also re-checked one finding from the earlier walk of the same day and agree with it (row 14).

#### PART 2 — FOR AI / DEVELOPERS

Build and method, then the rows.

**Build.** `npm run build` on `docs/walk-kit` (which holds `main` at `1b50857c9` plus the hidden-boot
work), served with `npm run preview` on `:3001` at base `/`, 109 chunks. Headless Chromium, one fresh
profile per width, storage cleared before the first screen so every run began at "Step 1 of 3".
Widths 390×844 (touch, `isMobile`) and 1280×900. Console was collected on every run: **no page error
and no console error at either width.**

**The preview address.** The chat's preview host answers `Sign-in required` in the agent browser
(`https://62jf6vsfia-3001.agent37.app/`), which is the same result the 09:51 wire entry recorded for
`-3000`. So the walk ran in headless Chromium against the same served build on `127.0.0.1:3001`,
one step behind the preview panel rather than inside it. A keeper's app is a static `dist/`, so this
is the app under test; it is not the panel.

**The data set, and where it lives.** I typed it into the app's own forms, as a keeper would: Juniper
(a Doe, New Zealand Red, born 2025-03-04) and Flint (a Buck). No generator was added to Admin: Admin
is not in a keeper build, and a walk-only generator would add a screen and boot weight for one walk,
which is the opposite of Kim's rule. This repo is public (`AskKim/A3-5` reports `private: false`), but
**`AskKim/registration-samples` is private**, so a data set worth keeping has somewhere to live; this
one is two animals typed in, so the set is written down here instead, which is enough to repeat the walk in
ten minutes: **one Doe named Juniper, one Buck named Flint, both New Zealand Red, both born
2025-03-04, then Flint chosen as Juniper's Sire.** Nothing in the build changed.

**How bad** is one of three words. *High* — a keeper is misled, or cannot find the one thing the
screen exists for. *Medium* — extra taps, or a sentence or a layout that reads wrong. *Low* —
cosmetic or wordy.

##### Findings

| # | Screen | Width | What I did | What I saw | How bad |
| --- | --- | --- | --- | --- | --- |
| 1 | Home | 390 and 1280 | Finished setup and read the first screen | "Workspace ready. Register your first animal when you are." is a sentence, not a link or a button. At 390 the species card that opens the herd sits 1,304 px down the page. At 1280 the expanded device card fills the whole first screen: "Desktop & Laptop Class · ~8 GB browser RAM · 4 CPU threads · 3586 MB JS heap limit", install steps and browser paths. Nothing on either width says what to do next. | High |
| 2 | Home | 390 and 1280 | Read the second card | "Trying things out? Load a sample herd to explore the screens — it is labelled and removable in one click." with 293 demo animals · 327 demo records. It is offered directly after the keeper chose "Add your first animal … Nothing is preloaded", and it is easier to reach than the keeper's own next step. | Medium |
| 3 | Herd, empty | 390 and 1280 | Opened `/herd/` | Two buttons do the same thing: `+ Add Rabbit` at 452 px and `Register First Rabbit` at 601 px (390); 169 px and 339 px (1280). | Low |
| 4 | Herd, empty | 390 | Read the toolbar | Three sort selects and a breed-view select are on screen before one animal exists: "Sort: Default Order", "Sort: Conflicts First", "Sort: Name (A–Z)", "Herd view: All breeds together". | Low |
| 5 | Add form | 390 | Tried to add the second rabbit as the parent of the first | The form shows no parent field. `Sire (Buck)` and `Dam (Doe)` are inside "More details (optional) — pedigree, registry numbers and notes", collapsed, 1,048 px down the dialog. The heading never says "parents"; the only clue is "Parent links restricted to Rabbit herd" in the header. | High |
| 6 | Add form | 390 and 1280 | Opened that section, chose Flint as Juniper's Sire, saved | It works once found: the toast reads "Juniper (No ID) saved." and the pedigree then reads "Known 3-Gen: 1/14 (7%)" with Flint in the tree. Until the section is opened, nothing on the form suggests a parent can be recorded. | Medium |
| 7 | Animal page | 390 and 1280 | Read the animal I had just saved | The toast answered "did that save", but the name reads "Juniper (No ID)" in the toast, in the herd and on the page, over "UNMARKED · Rabbit · Active". It reads as an error about the animal rather than as an empty ear-tattoo field. | Low |
| 8 | Animal page | 390 and 1280 | Looked for Juniper's parent | `Direct Lineage` is 1,303 px down a 1,902 px page at 390 (815 px of 1,198 px at 1280): after the backup banner, the species picker, `Back to Rabbit Herd`, two `Move` buttons, the name card, COI, registration and the photo panel. | Medium |
| 9 | Animal page | 390 and 1280 | Read the COI block | "Wright COI 0.00% (Outcross)" over "0/14 3-gen (0%) · incomplete pedigree", then a three-line caveat: "Inbreeding: 0% only means no shared ancestor was found in the generations this herd records. Parents are missing, so this is not proof they are unrelated." "Wright", "Outcross" and "3-gen" are never explained, and the excuse is longer than the number. | Medium |
| 10 | Animal page | 390 and 1280 | Read the registration block | "Registration / GC / Unregistered" and "Show Legs / GC / 0 · 0/3 legs". "GC" is never expanded. | Low |
| 11 | Pedigree | 390 | Opened `/pedigree/` with Juniper chosen | After the subject picker and eight generation chips, a red card reads "ARBA Registration Blockers Detected (15 3-gen nodes)" and "A blank or incomplete ancestor stops an ARBA-registered litter. Fill the red boxes to clear it." For a two-animal herd that is an error about a rule the keeper has not chosen and cannot yet meet. | High |
| 12 | Pedigree | 390 | Looked at the chart | The tree opens at "Fit 31%" with "Pinch to zoom or use +/- buttons (20%–200%) · Drag inside chart to pan". The first sight of a pedigree is a chart the keeper must zoom before one box can be read. | Medium |
| 13 | Pedigree | 390 and 1280 | Opened `/pedigree/` from the address bar | The subject is the first animal in the herd (Flint), not the one just saved (Juniper), and nothing says the picker above the chart is what changes it. I did not test the `Pedigree Tree` button on an animal page, so this row is about arriving by address only. | Medium |
| 14 | All screens, and the hub | 390 | Followed the backup banner | Every screen prints "Download a complete .ZIP backup (Settings → Backups & Import)". Settings holds "Backup, Sync, Install & Shortcuts" and a button "Open Backup Hub"; there is no "Backups & Import" section anywhere. The button the sentence means is "Complete Archive (.ZIP)" at 1,264 px on a 6,517 px hub (824 px at 1280). | Medium |
| 15 | Import / Export hub | 390 and 1280 | Read the vault card on a workspace made minutes earlier | "Unified Local Backup Vault (3)" and "3 snapshots · 1 OPFS · 2 IDB" before I had exported once, next to "Backup Recommended — Last: Never exported". | Medium |
| 16 | Herd | 390 | Added two rabbits and looked at the list | The first animal row starts at 848 px, just under the 844 px fold, so the herd the keeper just built is not on the screen: the backup banner, species picker, search box, five status chips, three sort selects and two buttons come first. | Medium |

##### The earlier walk's finding I re-checked

The earlier walk (`KEEPER_WALK_2026-12-13.md`, row 16) said the backup banner names a
Settings section that does not hold the archive. **I agree.** I read the sentence on Home, on the
herd, on the animal page, on Settings and on the hub itself: all five print "Settings → Backups &
Import", Settings offers "Backup, Sync, Install & Shortcuts" and "Open Backup Hub", and the `.ZIP`
button is section 1 of the Import / Export hub, directly under the same sentence on that page. The
cost is one search in the wrong place at the one moment a keeper is trying to protect new records.

One second row I measured and mostly agree with: the earlier walk put the first herd row at about
770 px with five animals; with two animals I measure 848 px, same cause (the banner and the toolbar
come first), different number.

##### Passes

- **First open** — three steps, plain words, name optional ("Leave this blank to keep My Workspace"),
  `Continue` and `Back` both work, and the species step shows exactly what each species' sample herd
  would add (293 animals · 327 records for Rabbit). Rabbit is checked already.
- **Setup end** — `Finish setup` landed on the workspace with "Workspace ready. Register your first
  animal when you are." No error, no blank screen.
- **Adding a rabbit** — `Animal Name`, Sex (Buck / Doe / Unknown), Herd Status, Breed, Variety,
  Cage / Pen and Birth Date all save. **"Did that save" is answered**: the toast reads
  "Juniper (No ID) saved." and the row appears in the herd in the same breath.
- **Parent link** — once the collapsed section is opened, Sire = Flint saved and the pedigree moved
  from "Known 3-Gen: 0/14 (0%)" to "1/14 (7%)" with Flint in the tree.
- **Backup out** — `Complete Archive (.ZIP)` downloaded `pedigree-archive-2026-12-13-172426.zip`
  (3,716 bytes) at 390 and `…-172601.zip` (3,715 bytes) at 1280, and the hub then read
  "Workspace data backed up externally".
- **No sideways scroll** — `scrollWidth` equalled `innerWidth` (390 and 1280) on every screen measured.
- **No console errors** — none at either width, in any run.

##### Fixed after this walk, one commit each

| Row | Was | Now | Commit |
| --- | --- | --- | --- |
| 1 | The first screen said "Register your first animal when you are" and offered no button | An empty workspace opens with a "Register your first animal" card and button at 179 px (390) and 155 px (1280), above the sample nudge and the device card. The button opens the herd, where the empty card's `Register First Rabbit` opens the form | `b0d9ea3dc` |
| 5 | Sire and Dam sat inside the collapsed "More details (optional) — pedigree, registry numbers and notes" | They sit on the open form under a heading that says **Parents**, with "Parents (Rabbit Only)" as the section label; that details group keeps genetics, registry numbers and notes folded | `c822702f4` |
| 11 | A red "ARBA Registration Blockers Detected (15 3-gen nodes)" card on any young herd | A neutral note: "ARBA registration readiness — 15 3-gen nodes not filled", "This is information about the tree, not an error: it fills as you record parents". No danger colour anywhere in it | `a9994c64f` |

Seen in a browser at 390 and 1280 on the tree those commits make: the button in the first screen at both
widths; `Parents` visible with no details group opened and Flint selectable as the Sire; the readiness
note carrying no `workspace-danger` class or child. No console error at either width.

##### Not walked

- The `Pedigree Tree` and `Birth Cert` buttons on an animal page (row 13 is about the address bar).
- A restore, a spreadsheet export, a photo, a breeding and a litter — this walk was the first ten
  minutes only.
- Offline, and the printed page as pixels.
- Any screen behind a collapsed section I did not open, and every species other than Rabbit.

<a id="part-w3"></a>
## Part 3 — KEEPER_WALK_2026-12-13.md, a keeper walk through the built app (2026-12-13)

Source: `KEEPER_WALK_2026-12-13.md`. Body verbatim, headings demoted two levels.


### A keeper's walk through the built app, 2026-12-13 — findings only

**Last-Edited Timestamp:** 2026-12-13

#### PART 1 — FOR HUMANS

One keeper walked the app on `main` as it stands: a real build, a fresh profile, a workspace named
Willow Bend Rabbitry, two rabbits, a photo, a weight, a breeding, a three-kit litter, a backup out, a
spreadsheet out and the certificate — at 390×844 and at 1280×900. Nothing was fixed in this pass.

**26 findings.** The worst three:

1. **A kit is offered as a breeding parent.** After a litter, the Sire and Dam pickers on the Breeding
   screen list the kits themselves, so a keeper can record a kit as a buck or a doe.
2. **Money goes in and never comes out.** The only cost field a keeper can reach is the acquisition
   cost in a collapsed section of the animal editor, and after saving it appears on no screen: the
   economics screen is not in this build.
3. **Two live screens answer with "This page is not here".** Tasks, Shows and E-Legs are switched on,
   but their addresses have no page, and two of the three have no door in the app at all.

The rest are counted in PART 2, worst first. Three of them want a decision only the owner can make,
and they are rows in `src/domain/humanAttentionRegister.ts`.

#### PART 2 — FOR AI / DEVELOPERS

Build and method, then the rows.

**Build.** `npm run build` on `main` at `1b50857c9`, served as a static copy of `dist/` (entry chunk
`assets/index-DYwO0eM5.js`, base `/`, 133 precached entries at 4,416 KiB). Headless Chromium, one
fresh profile per run, no service worker reload, workspace state carried between runs through the
browser's own storage so each step started from the herd the previous step left. Widths 390×844
(touch, mobile) and 1280×900. Console errors were collected on every run: **none** beyond the 404s a
deliberately wrong address produces (row 20).

**How bad** is one of three words. *High* — a keeper is misled about records, or a live screen is a
dead end. *Medium* — extra taps, or a sentence or a layout that reads wrong. *Low* — cosmetic or
wordy.

##### Findings

| # | Screen | Width | What I did | What I saw | How bad |
| --- | --- | --- | --- | --- | --- |
| 1 | Herd | 390 | Opened `/herd/` with five animals in the herd | The first animal row starts about 770 px down, under the backup banner, the species picker, the search box, five status chips, two sort selects and three buttons. At 844 px tall no animal is on screen at all — the screen's own content needs a scroll before it begins. | Medium |
| 2 | Herd | 390 | Read the status chips after a three-kit litter | `Bucks (2)` is Flint plus Kit #2; `Does (3)` is Juniper plus two doe kits; `Kits (3)` counts the same three. A keeper reading the chips sees the litter twice and cannot tell breeding stock from young stock. | Medium |
| 3 | Herd | 390 | Looked at the chip row | `Juniors (0)` drops to a second line by itself, left-aligned under the four chips above it, so the row reads as if the last chip belongs to something else. | Low |
| 4 | Herd | 390 | Empty herd | `Add Rabbit` and `Register First Rabbit` both open the same form, one above the other. | Low |
| 5 | Dashboard | 390 | Empty workspace, pressed `Register First Rabbit` | The app went to `/herd/` and stopped. The form did not open, and the herd screen's own `Register First Rabbit` had to be pressed before anything could be typed. | Medium |
| 6 | Breeding | 390 and 1280 | After a 3-kit kindling, opened `Sire (Buck)` and `Dam (Doe)` | Both pickers list the kits: `Copper Creek Juniper Kit #2 (NZR-10-K2)` is offered as a buck and the two doe kits as dams. Logging one records a kit as a parent. | High |
| 7 | Breeding | 390 | Read the form under `Initial Status` | `Turn on the Economics module to record a stud / service fee.` The only module switch is in Admin, which this build does not ship, and Settings has no equivalent, so the sentence names an action a keeper cannot take. | Medium |
| 8 | Breeding | 390 | Opened `Log Kindling / Counts` | Four buttons labelled `+21d`, `+42d`, `+56d` and `Custom` sit under the date field with nothing saying they set the kindling date. | Low |
| 9 | Animal page | 390 | Opened the doe | The record's own facts start about 430 px down, after the backup banner, the species picker, `Back to Rabbit Herd` and two `Move` buttons; `Weight` and the inbreeding block are cut by the bottom bar at 844. | Medium |
| 10 | Animal page and Pedigree | both | Read the inbreeding block | It is headed `Wright COI 0.00% (Outcross)` with no explanation of "Wright", and the animal page adds `Inbreeding: 0% means the parents are unrelated` beside `0/14 3-gen … incomplete pedigree`. That 0% comes from missing parents, not from unrelated ones; only the pedigree screen says so. | Medium |
| 11 | Animal page | both | Scrolled below the care log on a New Zealand Red | `Wool / Fiber Harvests & IAGARB Scoring` asks for prime and grade fleece weights, a 90-day shearing yield against a 325g benchmark and IAGARB 7-position scores. Nothing ties the panel to a wool breed. | Low |
| 12 | Animal page | 390 | Opened `Log Weight / Care` | `Earned Official Show Leg (+1 leg)` is a button inside the weight form, next to `Save Entry`, with no sign whether it saves the entry as well. | Low |
| 13 | Animal editor | both | Entered an acquisition cost under `More details (optional) — ownership, cost, sale and cull`, saved, and looked for it | The cost is stored — the field kept `85` on the next edit — but it appears nowhere else: not on the animal page, not on the herd row, and the economics screen is not in this build. The cost is also two taps away in a collapsed section. | High |
| 14 | Pedigree | 390 | Opened `/pedigree/` | The tree is below the fold: backup banner, species picker, subject picker, the COI line, six generation chips, two export buttons and the red ARBA card all come first. The chart itself is at `Fit 31%` when it finally starts. | Medium |
| 15 | Pedigree | both | Looked at any subject with no recorded parents | `ARBA Registration Blockers Detected (15 3-gen nodes)` is on, in red, saying `Fill the red boxes to clear it` — while the boxes are off-screen and any young herd produces the same card. It reads as an error rather than as information about a young herd. | Medium |
| 16 | Every screen with the nudge | 390 and 1280 | Read the backup banner | `Download a complete .ZIP backup (Settings → Backups & Import)` names a Settings section that does not hold the archive; the `.ZIP` button is section 1 of the Import / Export hub. The same line is printed on the hub itself, directly above that button. | Medium |
| 17 | Settings | 390 | Pressed `Developer` under Quick Launchers | Nothing happened: no navigation, no dialog, the address stayed `/settings/`. | Medium |
| 18 | Tasks, Shows, E-Legs | 390 and 1280 | Opened `/tasks/`, `/shows/` and `/e-legs/` directly | Each answered `This page is not here` although all three modules are `active`. Tasks and Shows have no door anywhere in the app; E-Legs opens inline over `/herd/` and keeps that address, so it cannot be bookmarked or reloaded. | High |
| 19 | 404 page | 390 | Opened `/tasks/` at phone width | The page lays out at 980 px because it carries no viewport meta, so the text renders tiny. Every `Screens:` link and `click here` points at `/Pedigree/…` while this build serves at `/`, and the sentence it prints explains only the three switched-off screens, never the three that are on. | High |
| 20 | Setup | 390 | Step 1, pressed the `Herd` chip in the bottom bar | `Select Livestock Herd` opened over the setup card, with `Name your workspace` and `Select Livestock Herd` stacked as two headings and the setup step still underneath. | Medium |
| 21 | Setup | 1280 | Step 1 on a desktop width | The device card is expanded and fills everything below the card: `Tier 5 · Desktop / Laptop · ~8 GB browser RAM · 4 CPU threads · 3586 MB JS heap limit`, vault caps and a browser line. The same card is collapsed to one line on a phone. A new keeper's first read is hardware jargon. | Medium |
| 22 | Home | 390 | Landed after setup | The marketing paragraph, the `Pre-alpha: Use at your own risk` warning and the stats strip all come before `Your Livestock` and the species card, so the first action needs a scroll. | Low |
| 23 | Memo | 390 | Typed a note and reloaded | The note survived. Above it sits a six-line `Backups & Portability` paragraph about which other apps will not show memo notes — longer than the note. | Low |
| 24 | Growth & Survival Lab | 390 | Opened the screen | The filter chips `Multi-Weighed`, `Active Juniors`, `Largest Litter Cohort` and `All Sexes` carry no explanation of what each selects. | Low |
| 25 | Bench | 390 | Opened the current animal | Body condition offers buttons `1` to `5` and, under them, `Custom (e.g. 1–9)` — two scales in one control. | Low |
| 26 | Top navigation | 1280 | Looked for Bench, Growth, Memo and Import / Export | The bar has All Species, Dashboard, Herd, Breeding, Pedigree and Settings only; the other four are reachable only through dashboard cards or a Settings launcher. | Low |

##### Passes

- **Setup** — three steps, plain words, name optional, `Finish setup` lands on the workspace with
  `Workspace ready. Register your first animal when you are.`
- **Adding an animal** — `Animal Name`, sex buttons, breed, cage, birth date and weight all save; a
  reload keeps them.
- **Photo** — one 214.9 KB PNG uploaded, stored at `720×1280 · 55.3 KB (-74%)` with the caption field
  and `Cover Photo` set, and the same footprint shown on the animal page.
- **Weight** — typing `7 oz` into `Weight (lbs)` showed `7 oz = 0.44 lbs` and saved as `0 lb 7 oz`;
  the herd row and the animal page both read `0 lb 7 oz`.
- **Breeding** — Flint × Juniper logged with `cascaded 6 chores`, and the six dated chores
  (palpation, nestbox, kindling check, nestbox out, rebreed, wean) appeared on the dashboard.
- **Kindling** — status `Kindled`, three live born, saved with `Litter updated & 3 kit records
  created (shifted 3 post-birth chores to 2026-12-13)`, and three kit records appeared in the herd.
- **Backup out** — `Complete Archive (.ZIP)` downloaded `pedigree-archive-2026-12-13-151224.zip`,
  66,056 bytes, and the hub then read `Workspace data backed up externally`.
- **Spreadsheet out** — `Herd Records Spreadsheet (.CSV)` downloaded
  `willow-bend-rabbitry-export-2026-12-13.csv`.
- **Restore** — `Restore / Replace (.JSON / .ZIP)` opened the `Pre-Restore Inspector`; the restore
  itself was not completed in this pass (see below).
- **Search** — `Name, ID, breed…` filters the herd and a miss says so.
- **Pedigree subject** — `Pedigree Tree` on an animal opens `/pedigree/` with that animal selected.
- **Certificate** — `Birth Cert` opens a preview with `Share .HTM`, `Download .HTM`, `Download .PDF`
  and `Print / Save PDF`.
- **No console errors** — no page error and no console error in any run except the 404 requests a
  deliberately wrong address produced.

##### Not walked

- **A restore that replaces the workspace** — the inspector was opened and read, but
  `Confirm & Replace Workspace Data` was not pressed in this pass.
- **A printed page as pixels** — the certificate and the pedigree were opened as previews and
  downloads, never looked at in a print preview.
- **Offline** — no airplane-mode reload; the app was served from a local copy with a working network.
- **One species only** — the whole walk used Rabbit. Goat, Sheep, Swine and the rest were not opened.
- **Screens switched off by choice** — Economics, Reports, Calendar, Journal, Genetics, Judge, CRM and
  Feed answered the 404 shell by design and are therefore not findings here.
- **The Admin toolkit and the audit build** — out of scope for a keeper.

<a id="part-w4"></a>
## Part 4 — HEAVY_USE_EDGES.md, heavy-use edge walk (2026-12-13)

Source: `HEAVY_USE_EDGES.md`. Body verbatim, headings demoted two levels.


### Heavy-use edge walk — 2026-12-13

#### PART 1 — FOR HUMANS

A busy keeper does things twice, types the wrong thing, and presses Back by mistake. This is one pass
through those accidents on the built app in a real browser. Five real breaks, worst first. Each has a
row in `docs/plans/workorder-heavy-use-edges.yaml`.

**1. A weigh-in typed the wrong way is saved as a blank entry.** Typing `7lb` or `-1` in the care
weight box saved a "Weight Check" row with no weight at all. No sentence said it was wrong, and the
rabbit's weight stayed at the old number. The keeper thinks the weigh-in is recorded; the row is empty.
`7 oz` worked and showed `7 oz = 0.44 lbs`, and `7` alone saved 7 lb as the label says.

**2. A kindling of 0 live and 0 stillborn is saved as a real birth.** The dialog starts at 0 and 0,
takes a date, and `Save Outcome` marked the pairing `Kindled` and moved 3 post-birth chores to that
day. Nothing asked "no kits at all?". One accidental tap leaves a birth event with no kits.

**3. The browser Back button throws away a half-typed animal with no warning.** A name typed in the
add form was gone after Back, and the app said nothing. It is only a name here; it is the whole form
for a keeper who filled ten fields.

**4. A permanent delete finishes with no word that it worked.** `Delete anyway` asks twice, which is
good, then the record is gone and no message appears. The keeper has only the shorter herd list to
tell them it happened.

**5. Half a backup shows a JSON parser sentence.** A file cut in half was refused, which is right, but
the message was `Expected double-quoted property name in JSON at position 1992 (line 78 column 7)`.
That names no file and no plain cause, and a keeper cannot tell whether the herd is safe.

##### What did not break

- Triple-pressing `Save Rabbit` added one animal. Triple-pressing `Log Rabbit Breeding` logged one
  pairing. The save locks hold.
- A reused ear tattoo was refused with `Ear number already used`, and the form stayed open.
- A 258-character name with an emoji saved whole. Leading spaces and a double space were trimmed.
- A cost typed `$120` or `1,200` was read as 120 and 1200. The number box strips the symbol.
- Merging the same backup twice gave `+1 added` then `+0 added … 1 kept the copy already here`.
- Reloading 80 ms after Save kept the new animal. Two tabs on one workspace both kept their animals.
- Deleting a dam asked with exact counts, asked a second time, and left the kits with an
  `(HX-001) [Archived]` dam line and no broken page.

##### Not tried, and why

- **Removing the sample herd.** `Remove Rabbit sample data` did nothing in two tries and the page
  stayed the same. I could not tell a dead button from a lost click in this browser, so it is not
  called a break here. It needs one clean repeat.
- **Switching species mid-form.** The test workspace held one species only.
- **Archiving an animal that is on an invoice.** The Economics / ledger module is hidden in this
  build, so no invoice exists to test.
- **Phone widths, offline, photos, printing.** These were covered by earlier pages; this pass did
  not repeat them.

#### PART 2 — FOR AI / DEVELOPERS

Build: `npm run build` on `main` at `ac4a2183`, served from `dist/` with `vite preview`. Browser:
Chromium via the chat's cloud browser, 1280 × 900. Workspace: onboarding finished, then
`01-empty-herd.json` restored, animals added through the UI.

- **Blank weight.** `src/components/herd/HerdCareJournal.tsx`: the weight box is a text input with
  `aria-label="Weight (lbs)"` and placeholder `Weight (lbs, e.g. 0.42 or 7 oz)`. `7 oz` → `0 lb 7 oz`;
  `7` → `7 lb`; `7lb` and `-1` each added a `Weight Check` row with no value and no visible message.
  Care Journal read `(3)` with two blank rows beside the one good row. No console error.
- **Zero-kit kindling.** `src/components/breeding/LitterOutcomeModal.tsx`: status `Born`, date filled,
  live 0, stillborn 0 → `Save Outcome` closed and the ledger read `Kindled`; the toast read
  `Litter outcome saved (shifted 3 post-birth chores to 2026-12-13).`
- **Back mid-form.** Opened `Add Rabbit`, typed a name, ran `history.back()`: URL stayed `/herd/`, the
  form closed, the name was gone, no warning and no draft.
- **Silent delete completion.** `Delete Animal` → counts → `Delete anyway` → second
  `Delete 🐰 … for good?` panel → final `Delete anyway`. Active 6 → 5, Archived 1, no toast.
- **Half backup.** `11-long-accented-names.json` cut to 2,000 bytes, set on the Restore / Replace
  input: no inspector, message `Expected double-quoted property name in JSON at position 1992
  (line 78 column 7)`. Herd unchanged. The same half file on the Merge input gave no message at all.
- Passes, with the check used: three same-frame `Save Rabbit` clicks → 1 animal; three
  `Log Rabbit Breeding` clicks → 1 pairing; tattoo `HX-001` reused → `Ear number already used` and the
  form stayed open; 258-character name saved; `$120`/`1,200` read as 120/1200 on a `type=number` cost
  box; merge of `02-one-animal.json` twice → `+1 added` then `+0 added, 1 kept the copy already here`;
  reload 80 ms after save → animal present; two tabs each added an animal and both reloaded with both;
  dam deleted → kit lineage showed the marker and the herd did not break.

<a id="part-w5"></a>
## Part 5 — EDGE_CASE_SWEEP.md, deletes, double taps, offline

Source: `EDGE_CASE_SWEEP.md`. Body verbatim, headings demoted two levels.

### Edge-case sweep — deletes, double taps, offline

#### PART 1 — FOR HUMANS

A first pass at three kinds of breakage nobody had walked yet. Each was tested in the built app in a
fresh browser profile, not only read in code.

**Deleting.** The worst finds were confirms that did not say what would go:

| Screen | Before | Now |
| --- | --- | --- |
| Add/Edit animal → Delete Animal | "Confirm delete?" | Exact use counts (breeding records, active pedigrees, archived pedigrees, plus any litters, shows, legs, care records and photos), then Keep it / Archive it (recommended) / Delete anyway small and last |
| Breeding Lab → delete a pairing | "Confirm" with a tooltip only | A visible line: "Delete the pairing of <dam> and <sire> bred <date>? Its linked post-birth chores are removed too. This cannot be undone." |
| Tasks → delete a chore | Deleted on one tap, no confirm | "Delete “<title>”? This cannot be undone." with Yes, delete / Keep |
| Animal page → care journal → delete an entry | Deleted on one tap, no confirm | "Delete this weight entry from <date>? This cannot be undone." with Yes, delete / Keep |
| Animal photos → delete | "Remove" | "Delete this photo? This cannot be undone." |
| Remove sample data | Counts named, undo not stated | Adds "You can load the sample herd again later if you want it back." |
| Species hub → clear or delete records | Counts named, undo not stated | Each variant now ends "This cannot be undone." |

Restore was already the best of the group and was left alone: it names the current and incoming animal
counts, how many local animals are not in the backup, and states that a safety backup is written first.
The Hub button is locked while the write runs.

**The same action twice.** The add-animal form saved one animal when Save was fired twice in the same
frame. The chore form could add the same chore twice, because only a React state flag guarded it; it now
uses the same ref lock as the animal form. The breeding logger already used that lock.

**Offline.** With the service worker active, the app reloaded offline, showed its "Offline Ready" badge,
read the herd, saved a new animal that survived a second offline reload, opened a certificate preview, and
downloaded a 58 ms `.ZIP` backup. A weigh-in and a `.PDF` certificate download were not reached in the
headless walk and are in the work order.

#### PART 2 — FOR AI / DEVELOPERS

- Files changed: `src/components/AnimalEditorModal.tsx`, `src/components/breeding/BreedingLedgerSection.tsx`,
  `src/components/TasksScreen.tsx` (ref lock + two-step delete), `src/components/herd/HerdCareJournal.tsx`
  (two-step delete, local state), `src/components/AnimalPhotoGallery.tsx`, `src/components/SampleDataNotice.tsx`,
  `src/components/speciesDashboard/SpeciesDashboardOverlays.tsx`.
- Tests: `src/components/__tests__/tasksScreen.render.test.tsx` asserts the confirm does not delete until
  "Yes, delete", and that two submits in one frame call `onSaveTask` once.
- Deleting an animal that is in use (DEF-DEL-INUSE, `src/hooks/workspaceStore/useAnimalsCrud.ts`):
  `saveSafetyRollingBackup` runs first and a failed copy stops the delete with "The safety copy
  failed; nothing was deleted."; the internal copy is never announced and never offered.
  Breeding rows keep their typed `sireName`/`damName` and their `sireId`/`damId`, which still point at
  the marker left in the `animals` row: name, sex, colour (`variety`), tattoo, birth date,
  registration number, GC number, breed, the parent links and `deletedAtIso`. No legs, no show title,
  no invented value. The marker is never flagged as incomplete: no missing-field warning, no ARBA
  blocker and no red slot on the pedigree, and the breeding certificate prints it with its name, its
  record id and a plain "Deleted" line, and never asks for a breeder name it no longer has. The marker
  survives a backup and a restore: `parseWorkspaceBackupAnimals` reads `deletedAtIso` back. Keep it is the default tap, Archive it is recommended, Delete
  anyway is small and last.
  **Archived pedigrees** counts the archived animals whose family tree still shows this animal, because
  an archived pedigree is a view, not a record of its own. **Expense records** counts only the money
  entries that name this animal, so a herd with none shows no row instead of a zero. `deleteBreedingAction`
  (`src/hooks/workspaceStore/useBreeding.ts`) deletes linked chores and keeps no backup — the confirm says so.
- Copy that names a consequence must match the action. Do not add "cannot be undone" to a path that writes
  a safety backup first.
- Offline evidence: service worker controlled the page before the first offline reload; no page errors;
  the added animal persisted through an offline reload. Backups do not touch the network.
- Probe: `scripts/edge-case-probe.ts` (`--discover`, `--walk`, `--vault` modes) drives the built app with the service worker on and the network cut.

#### Second pass, same day: every remaining confirm, every double tap, both offline gaps

**One confirm row, one rule.** Every remaining delete now renders `src/components/ConfirmDeletePrompt.tsx`: a
sentence, then `Yes, delete` / `Keep`. The sentence names the record, says what else goes with it, and says
whether it can be undone. The delete lock stays where it was, in the screen that owns the write.

| Screen | Sentence now shown |
| --- | --- |
| Journal | Delete the journal entry “<title>”? Only this entry is removed. This cannot be undone. |
| Mileage | Delete the trip to <destination> on <date>? Only this trip is removed. This cannot be undone. |
| Economics → ledger | Delete “<title>”? This cannot be undone. |
| Economics → processing | Delete this <kind> log from <date>? This cannot be undone. |
| Economics → 4-H / FFA projects | Delete the project book “<name>”? This cannot be undone. |
| Feed ledger → batch | Delete the feed batch “<brand · product>” (Lot <lot>)? This cannot be undone. |
| Feed ledger → allocation | Remove <qty> <unit> of feed from <target>? The stock goes back to the batch. This cannot be undone. |
| Judge notebook → show | Delete the show assignment “<show>”? Its contract and payment record go with it. This cannot be undone. |
| Judge notebook → club | Delete the club contact “<club>”? Its show assignments stay in the notebook. This cannot be undone. |
| Judge notebook → expense | Delete the expense “<description>”? It stays out of the judging totals. This cannot be undone. |
| Cold store → bundle | Delete the cold-store bundle of N animals from <date>? Its N photos and N care logs go with it. This cannot be undone. |
| Vault → OPFS backup | Delete the backup “<file>”? Your live workspace stays. This cannot be undone. |
| Vault → rolling backup | Delete the rolling backup from <date>? Your live workspace stays. This cannot be undone. |

Journal, Mileage, Economics, Feed and Judge are `hidden` in `MODULE_STATUS`
(`src/app/moduleHiderIds.ts`), so the shipped build has no route to them; their rows above are
proved by the rendered-DOM tests named below, not by a click in the browser. The Vault and Archived
Herds panels are reachable, and their rows are covered by the same tests plus the walk probe.

**The same action twice, five forms.** All five saves now use the ref lock (`useAsyncSubmitLock`), so a
second fire in the same frame is dropped before React re-renders. Each has a same-frame test:

| Form | Lock | Test |
| --- | --- | --- |
| Bench quick add | `submitLock` | `benchQuickAddModal.render.test.tsx` |
| Litter outcome kit counts | `outcomeSubmitLock` | `componentsBindingBacklogResiduals.test.tsx` |
| Feed batch | `batchSubmitLock` | `feedLedger.render.test.tsx` (save fired twice) |
| Photo upload | new `uploadLock` in `AnimalPhotoGallery` (was unguarded: two picker events added both batches) | `animalPhotoGalleryEdges.render.test.tsx` |
| Weigh-in save | `careLogSubmitLock` | `herdScreenResiduals.render.test.tsx` |

**Offline weigh-in and certificate.** With the service worker in control, the network was cut, the app
reloaded offline and showed "Offline Ready". The animal page opened from the herd card, `Log Weight / Care`
saved "Offline weigh-in probe", the form closed and the entry appeared in the care journal on the page.
`Birth Cert` then opened the certificate preview offline, the preview named the animal and showed its
heading, and `Print / Save PDF` ran `window.print()`. The `.PDF` is made by the browser print dialog over
that local preview, not by a file download, so the keeper sees the print sheet rather than a saved file.
No silent failure and no page errors.

Probe transcript (built `dist/`, Chromium, base `/`):

```
service worker controls the page: true
offline reload says "Offline Ready": true
weigh-in form opened offline: true
offline weigh-in visible on the page: true
form still open after save: false
certificate preview opened offline: true
preview names the animal: true
print/save-as-PDF clicked: Print / Save PDF | print() ran: true
page errors: []
```

What is left: the hidden modules have no in-app walk until their flags flip, and the certificate gives a
print sheet, not a downloaded PDF file. Neither loses work; both are written down here so the next pass
starts from evidence.

#### Third pass, same day: first day, restore honesty, the new `.PDF`, empty paths, count sentences

Five angles the first two passes did not take, on the build main carried after `dd952160`.

**1. The first day on a phone (390 × 844).** A fresh profile opened the app, took step 3 of onboarding
("Explore with a sample herd", 293 demo animals · 327 demo records across 1 species), finished setup,
read the hub, opened Herd → `Cinnamon Hollow Ember` (NZR-104), opened Pedigree, pressed
`Export .HTM / Print PDF`, then `Print / Save PDF`. `window.print()` ran once, the preview carried the
same 3-generation chart the screen showed, and the page logged no errors. Nothing said the wrong thing.
The only cut text is the preview title, which is truncated on purpose at phone width.

**2. Restore honesty, and the quieter cousin.** A vault snapshot of `21-one-photo.json` (1 animal,
1 photo) was saved, a different workspace (`11-long-accented-names.json`, 4 animals) was restored over
it, and then the vault snapshot was restored back. **The restore failed with "Restore checksum
verification failed" and rolled the 4-animal workspace back.** The cause was in
`snapshotStatedValuesSurvived`: it compared the file's `animalPhotos[].dataUrl` with the committed
read's `thumbnailDataUrl` (or with no payload at all), so **every vault restore that carried a photo
was rejected**. That is the quieter cousin of the old silent rollback: not silent, but wrong, and it
said no to a good backup. `snapshotChecksum.ts` now skips the same volatile payload keys that
`computeSnapshotChecksum` already skipped; the row counts and every other field still have to match.
After the fix the same walk restored 1 animal and its photo, showed `Active (1)` / `Does (1)`, put the
photo thumbnail back on the herd card, and left Breeding with no pairings — matching the file.
The failure banner also quoted only "Restore checksum verification failed", so a keeper could not tell
whether the herd was safe; the thrown message now ends "your previous workspace was put back" when a
safety snapshot exists.

**3. Birth Cert `Download .PDF` beside the print output.** Fixture `11-long-accented-names.json`,
subject `Bramblewood’s Étoile de la Nuit du Grand Chêne aux Trois Collines` (68 characters, curly
apostrophes, accented parents). The saved file was captured before the browser got it, and the same
preview HTML was printed to PDF with the browser's own engine. Every field matched: eyebrow, title,
"Official Companion Rabbit Birth Record", the name, the sentence, the six facts (Birth Date,
Breed & Coat Variety, Sex, Identification / Ear ID, Species, Recorded Weight), `Father (Buck)
Sébastien O’Cuivré du Clos (Red)`, `Mother (Doe) Élodie d’Orléans (Red)`, the keepsake note and the
issue line. Accents printed as themselves. Two differences remain and are left as they were: the file
sets its text in Helvetica where the preview uses Georgia, and it wraps the long name onto two lines
where the preview fits it on one. Neither loses a field; both follow from the base-14 font the PDF
writer uses and the measured wrap width.

**4. A brand new workspace, every top-level screen, one action each.** All Species, Dashboard, Herd,
Breeding, Pedigree, Settings and Import / Export Hub were opened and each showed a sentence that says
what to do next ("No rabbit in your herd yet. Add the first one to start.", "Add a rabbit in the Herd
tab to explore multi-generation pedigree charts.", "To preview the chores, pick a Buck and a Doe.").
The first action on each screen worked: `Register First Rabbit` opened the editor, `Print / Export Blank
Pedigree Template` rendered the blank chart, the empty breeding logger explained what to pick, and
`Timestamped Full Backup (.JSON)` wrote `pedigree-full-backup-2026-12-12-115401.json` for a 0-animal
workspace with no page errors. No broken empty state was found.

**5. Sentences that name a count.** Two were wrong, both from the newest import work:

| Sentence | What was counted | Now |
| --- | --- | --- |
| ", N breed spelling(s) folded" in the merge toast | animals that carried a folded spelling, so ten rabbits spelled one wrong way said 10 | distinct spellings folded (species + spelling, case-insensitive), so the same case says 1 |
| ", N kept your newer copy" in the restore toasts | rows whose stamp matched or was older than the barn's, so an equal-age copy was called newer | ", N kept the copy already here" |
| Vault rows and the vault save/restore toasts | `animalCount` and `photoCount` without a singular, so a one-photo backup read "1 animals · 1 photos" | "1 animal · 1 photo" |

The same plural pattern still appears in the export toasts (`1 animals` in a download message); that is
wording, not a wrong number, and it is left out of this sweep's smallest fix.

Probe: `scripts/edge-case-probe-3.ts` (`--first-day`, `--empty`, `--empty-actions`, `--cert`, `--vault`).
It drives the built `dist/` at 390 × 844 with a fresh profile per mode and writes to a private
`mkdtemp` folder, so two runs never share a scratch file.

<a id="part-w6"></a>
## Part 6 — FIRST_TEN_MINUTES_WALK.md, a stranger walk with a herd to bring in (2026-12-14)

Source: `FIRST_TEN_MINUTES_WALK.md`. Body verbatim, headings demoted two levels.


### The first ten minutes with a herd to bring in — a stranger's walk, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

#### PART 1 — FOR HUMANS

One stranger walked the built app with their own herd: a spreadsheet, an Evans chart and an Everbreed
export, then one animal added by hand, one breeding, one litter, one weight, a pedigree document, a
certificate, and a full backup taken out and put back into a second empty workspace. The phone-sized
screen was 390 × 844. Nothing was fixed in this pass.

**One dead end, four confusing messages, seven rough edges.** The dead end is step 1: **a keeper with
an Evans chart cannot bring it in at all.** The import page tells them to use the Evans importer, and
this build does not contain one; the file picker will not even show an `.HTM` file.

| Of the six steps | Could a stranger finish it? |
| --- | --- |
| 1. Import a CSV, an Evans file and an Everbreed file | **No** — the CSV and the Everbreed file both went in, the Evans file is a dead end |
| 2. Add one animal by hand | Yes |
| 3. One breeding, then a litter with born and alive counts | Yes, after one refusal |
| 4. Record one weight | Yes, after one refusal |
| 5. Pedigree document and a certificate | Yes, both exported |
| 6. Full backup out, and back into a second fresh workspace | Yes, nothing was lost |

##### The dead end

**D1 · Import / Export, section `2B · External Format Importers` · 390 px · a keeper with an Evans
`.HTM` pedigree chart.**

The section says, in its own words: `Evans .HTM pedigree charts belong in the Evans importer.` There
is no Evans importer. `Source Platform` offers one choice only, `Spreadsheet & JSON Pedigree Importer`.
Dropping the chart on the only file button answers:

> `Skipped "evans-copper-cp-1.htm": this importer reads spreadsheets and JSON, not Evans .HTM pedigrees.`

and the merge button stays at `Merge 0 Animals & 0 Records Into Workspace`. The file button's own
filter is `.csv,.tsv,.txt,.json,.zip`, so on a phone the chart cannot be picked in the file browser at
all. This build hides the Evans module by a switch (`'evans-importer': 'hidden'` in
`src/app/moduleHiderIds.ts`); the walk did not touch the switch, and the page should not point at a
format the build does not have.

##### The confusing messages

**C1 · Import / Export, section `2B` · after every successful import.** Nothing says the import
worked. The staged-file tray empties and the counter at the top changes from `5 animals` to `9
animals`; that is the only evidence. Worse, the one red message on the section is left over from an
earlier wrong drop and never clears through both imports:

> `"willow-lane-rabbits.csv" could not be read as a backup. Nothing in your workspace was changed. Try that file again, or pick another backup.`

A keeper who dropped their spreadsheet on `Merge (.JSON / .ZIP)` — the two pickers look the same —
reads that sentence while their herd is in fact imported.

**C2 · Animal page, `Log Weight / Care` · field labelled `Weight (lbs)`.** Typing a weight the way the
app prints it, `7 lb 4 oz`, gives:

> `Type pounds (0.42) or ounces (7 oz). Nothing saved.`

The herd list and the certificate both show `5 lb 6 oz`, so the app shows a keeper one shape and
refuses it. The message itself is clear; the label above the box is what misleads.

**C3 · Breeding, `Log Kindling / Counts` · a kindling date before the logged breeding date.** The
breeding is logged with today's date, then the keeper records the litter that already happened. The
dialog answers:

> `Kindling cannot come before the breeding date.`
> `Dec 12, 2026 is 33 days before the due date (Jan 14, 2027).`

Nothing says which of the two dates to change, and a keeper entering history in a hurry has to work
that out. Moving the kindling date to the breeding date let the save through.

**C4 · Breeding, `Log Kindling / Counts` · the kit checkbox and what the save reports.** The box reads
`Add these kits to the herd as animals`; one tap on its label turned the line under it to:

> `No animal records will be added. The counts are kept on the litter.`

The save then said only `Litter outcome saved (shifted 3 post-birth chores to 2026-12-14).` and the
herd still read `Active (10) · Kits (0)`. Opening the same dialog again showed the box ticked with `3
kit records will be added to your herd.`; saving once more gave `Litter updated & 3 kit records
created.` and the herd read `Active (13) · Kits (3)`. So the same box showed a ticked state beside a
sentence that said nothing would be added, and no message anywhere says whether kit records were made.

##### The rough edges

**R1 · Import / Export, `2B` · the Everbreed file.** The preview says `We matched 9 of 11 columns — map
the remaining 2`, and shows `Rabbit ID` and `Date Acquired` as `Unmapped` with a forty-item dropdown
each. Nothing says the two columns' values will be dropped, though the project's own import spec says
unmapped columns are kept.

**R2 · Setup, step 1 · 390 px.** The `Device Setup Check` card opens expanded and fills the screen
with `Tier 5 · Desktop / Laptop · ~16 GB browser RAM · 10 CPU threads · 4192 MB JS heap limit` and a
browser line, above the box for the workspace name. A keeper's first read is hardware they did not ask
about, on a phone, about a desktop.

**R3 · Import / Export, `2B` · the column step.** Eleven headers get eleven dropdowns of about forty
fields each (`-- Ignore / do not import --`, `Animal Name`, `Ear ID / Tattoo / Tag`, …), even though
the page has just said `We matched all 11 spreadsheet columns`. The work is offered whether or not it
is needed.

**R4 · Breeding · the pairing form.** Under the status picker: `Turn on the Economics module to record
a stud / service fee.` The only module switches live in the Admin screen, which this build does not
ship, so the sentence names an action a keeper cannot take.

*Fixed after this walk:* the sentence is gone. Economics is hidden in this build, so no copy names its
switch any more; the fee controls stay behind the hidden module.

**R5 · Import / Export, `Restore / Replace` · the inspector.** The panel shows the archive's own name,
`Pine Row Rabbitry`, and the impact `Current workspace (0 animals) → Incoming (13 animals, net +13).
A safety backup of your current workspace is saved first.` It never says the workspace's name will
change. After `Confirm & Replace Workspace Data`, the workspace called "Second Barn" was called "Pine
Row Rabbitry".

**R6 · Pedigree · opening `/pedigree/` directly.** The subject is the first animal in the list
(`Alder`), not the animal the keeper last looked at. The export dialog then draws the chart at `34%`
at phone width (`97%` at desktop width), so the five-generation tree is unreadable until it is zoomed.

**R7 · Pedigree and certificate exports.** `Download .HTM` and `Download .PDF` hand a file to the
browser and say nothing in the app. Only the full backup reports itself: `Downloaded
pedigree-full-backup-2026-12-14-012804.json (13 animals, 0 embedded photos).`

**R8 · Import / Export, `2B` · a row with one more cell than the header.** The first Everbreed sample
I staged had one extra comma in its two parentless rows. The import put the extra cell where the colour
belongs and shifted every later value one place, with no warning: colour was empty and `Notes` held
`2023-07-01` (the "Date Acquired" value) while `Bought at the spring show` was gone. A spreadsheet
whose row is one cell long is a normal spreadsheet mistake. The kept fixture is corrected.

##### What worked

- **CSV in** — `Animals & Ancestors 5`, `6 parent links`, `Isolated Species Detected: Rabbit`, `We
  matched all 11 spreadsheet columns`; the herd then held 5 animals.
- **Everbreed file in** — 4 animals, and its named sire and dam were linked to the animals already in
  the herd, not copied.
- **One animal by hand** — `Pine Row Thistle (THI-6) saved.`, `Active (10) · Does (6)`.
- **A breeding** — `Logged Juniper × Pine Row Thistle and cascaded 6 chores.`, ledger `Bred Dec 14,
  2026 · Due Jan 14, 2027`.
- **A litter** — `Litter updated & 3 kit records created.`, ledger `3 live / 1 stillborn / 0 weaned`.
- **A weight** — `Weight Check logged.`, journal `7 lb 4 oz · Dec 14, 2026`, page header `Weight 7 lb
  4 oz`.
- **A pedigree document** — `Pedigree - Clover (CLO-3)`, 14,839 bytes as `.HTM`, 13,481 bytes as a
  one-page `.PDF`, with both parents named on it.
- **A certificate** — `Pet Birth Certificate — Clover`, `Birth Certificate - Clover`, 5,222 bytes as
  `.HTM`, 4,068 bytes as a one-page `.PDF`.
- **A backup there and back** — `pedigree-full-backup-2026-12-14-012804.json`, 26,157 bytes; restored
  into a second, freshly made workspace with `Restored JSON backup "…"`. The counts before and after
  are in PART 2 and they match.

#### PART 2 — FOR AI / DEVELOPERS

##### Build and method

- **Build:** `npm run build` on `main` at `3b050cf83`, base `/`, entry chunk
  `assets/index-CTUCdv1h.js` (sha256 prefix `882ceece2ff6`), 129 precached entries at 4,323 KiB.
  Served as a static copy of `dist/` on port 3021; the app was opened through the chat's cloud browser
  at 390 × 844 (touch), no service-worker reload, one browser tab.
- **Width:** `page.setViewportSize({ width: 390, height: 844 })` had to be re-applied after every
  navigation, because the harness resets the viewport on `goto`. Setup, the import hub, the herd, the
  weight form, the kindling dialog and the pedigree screen were read at 390, and none of them scrolled
  sideways (`scrollWidth` 380–390 against `innerWidth` 390). The litter dialog's first save and the two
  certificate exports were driven at the harness default of 1024 before that reset was noticed; their
  quoted words are layout-independent, and the certificate is measured by its bytes, not its look.
- **Fresh start:** all four IndexedDB databases, two caches, four OPFS entries and 11 `localStorage`
  keys were deleted before setup, so the workspace started empty. Setup: name `Pine Row Rabbitry`,
  species `Rabbit`, `Import my records`, `Finish and open Import`.
- **Second workspace:** the same wipe was repeated before the restore, then setup again with the name
  `Second Barn` and `Add your first animal`.
- **Downloads:** `URL.createObjectURL` was wrapped on the page and the app's own `Blob` was read, so
  every size and page count below is the exact file the app handed the browser.
- **Round-trip comparison:** the exported JSON was written to disk through the browser's own download
  (`out/walk-pine-row-full-backup.json`, 26,157 bytes), restored, exported again
  (`out/walk-second-backup.json`, 26,129 bytes) and compared array by array on `id` plus every field.
  Neither file is committed; both can be regenerated from the fixtures.

##### Fixtures (kept)

`docs/fixtures/import-samples/` — three small files, all written here by hand for this walk, none of
them exported by Evans Software or Everbreed, and none in a format the app does not read. Each one is
labelled in [`README.md`](../../fixtures/import-samples/README.md).

| File | Shape | What the app makes of it |
| --- | --- | --- |
| `willow-lane-rabbits.csv` | 5 rabbits, 11 columns in the app's own header words (`Name,Tattoo,Sex,Breed,DOB,Sire,Dam,Weight,Weight Unit,Pen,Notes`), three of them with both parents named | 5 animals, 6 parent links, 11/11 columns matched, 0 warnings |
| `everbreed-rabbits.csv` | The headers Everbreed's pages describe, copied by us into a file we wrote (`Rabbit ID,Name,Ear #,Sex,Breed,Date of Birth,Sire,Dam,Color,Date Acquired,Notes`), 4 invented rabbits, sire and dam by name | 4 animals; 9/11 columns matched; `Rabbit ID` and `Date Acquired` unmapped; sire and dam linked to the existing animals |
| `evans-copper-cp-1.htm` | An Evans/ARBA style chart page we wrote, 7 invented animals, rowspan/colspan table, the same shape the Evans reader's own tests use | Nothing in this build: the Evans module is hidden, so the page answers `Skipped "evans-copper-cp-1.htm": this importer reads spreadsheets and JSON, not Evans .HTM pedigrees.` |

##### What each import asked for

- **CSV:** nothing but the confirmation that species `Rabbit` was inferred; it then offered a
  per-column dropdown for all 11 headers (R3) and the `Merge 5 Animals & 0 Records Into Workspace`
  button. It reported `Animals & Ancestors 5`, `6 parent links`, `Isolated Species Detected: Rabbit`,
  `We matched all 11 spreadsheet columns`.
- **Everbreed:** the same column step, with two dropdowns left at `Unmapped` (R1). It reported `4`
  animals, `4 parent links`, `We matched 9 of 11 columns — map the remaining 2`.
- **Evans:** nothing. No platform to select, no file to pick, `Merge 0 Animals…` disabled (D1).

##### The round trip, record by record

| Array | Before | After | Result |
| --- | --- | --- | --- |
| `animals` | 13 | 13 | identical, every field |
| `breedings` | 1 | 1 | identical (`liveCount` 3, `stillbornCount` 1, `status` Born) |
| `tasks` | 6 | 6 | identical |
| `careLogs` | 1 | 1 | identical (`Weight Check`, 3289 g, THI-6, 2026-12-14) |
| `animalPhotos`, `cages`, `shows`, and every other record array | 0 | 0 | identical |
| `speciesProfiles` | 1 | 1 | **one field differs: `juniorAgeMonths`** |
| `settings` | — | — | identical |
| `workspaceSummary.workspaceName` | `Pine Row Rabbitry` | `Pine Row Rabbitry` | kept over the second workspace's `Second Barn` (R5) |

Herd after the restore: `Active (13) · Bucks (5) · Does (8) · Kits (3)`, `Clover CLO-3 … 5 lb 2 oz`,
`Pine Row Thistle … 7 lb 4 oz`, the three kit rows `THI-6-K1..K3`; the ledger reads the same
`3 live / 1 stillborn / 0 weaned`. Nothing a keeper typed was lost or duplicated.

##### Named defects, not fixed here

Each of these wants its own chat and its own fix; this page only records them.

1. **The Evans pointer with no Evans importer (D1).** The build hides `evans-importer`, and section
   `2B` still says `Evans .HTM pedigree charts belong in the Evans importer`, while the only file
   button rejects `.htm`. Either the sentence goes, or the format ships.
2. **No success sentence after an external import, and a stale error that outlives it (C1).** The
   import feedback lives in `HubImportsPanel`'s `importFeedback`, and the section shows the
   restore-side `importError` next to it; a successful platform import writes neither.
3. **The kit checkbox state and its caption can disagree (C4).**
   `src/components/breeding/LitterOutcomeModal.tsx` lines ~715–730 render the caption from
   `outAddKitsToHerd` alone; the observed pair was a ticked box with the "no animal records" sentence,
   and a save that created nothing while the report said `Litter outcome saved`.
4. **The weight box asks for `Weight (lbs)` and refuses `7 lb 4 oz` (C2).** The herd row and the
   certificate print `5 lb 6 oz`; the parser behind
   `Type pounds (0.42) or ounces (7 oz). Nothing saved.` is right, the label is wrong.
5. **A short row shifts its later columns with no warning (R8).** Worth a fixture in the domain
   importer's own test set before it is changed.

##### What this walk did not check

- **Printing on paper.** `Print / Save PDF` was not pressed; the `.HTM` and `.PDF` files were exported
  and their bytes read.
- **The `.ZIP` backup.** `Complete Archive (.ZIP)` was not exported; the `.JSON` full backup was.
- **A second device.** The second workspace was the same browser with its storage wiped, not another
  phone or computer.
- **The Evans path with the module switched on.** The switch was not touched, so nothing here says the
  Evans reader itself is broken — only that this build cannot reach it.
- **Other species, photos, and more than one litter.** One rabbit species, no photos, one breeding.
- **Offline.** The app was served from a local copy with the network up.
