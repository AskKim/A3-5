SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Pedigree keeper walk — 2026-12-19

**Last-Edited Timestamp:** 2026-12-20
**Job:** one keeper walk. Docs and this findings page only. No source, test, rule, gate, prompt, scorecard, deploy file, workflow or budget changed.
**Base:** fresh `origin/main` `7048020ad` fetched 2026-12-19 from `AskKim/A3-5`; `origin/main` moved during the walk and this branch merged `e7fb0f59c` (merge `87b5efcea`) and then the green tip `bf6382ed4` (merge `1337c6d69`) before landing.
**Build walked:** public preview `https://askkim.github.io/A3-5/`, build `A4-C-75_` (asset `assets/index-A4-C-75_.js`), built `2026-12-19 17:38` as shown in Settings. The last successful Deploy to GitHub Pages run when the walk started was run `50548791981` from `2ccd948dc` (2026-12-19T22:36:49Z). A later deploy from `a5fcd82a1` started at 22:49:29Z and failed at 22:54:29Z, so the public preview stayed on `A4-C-75_`; the public HTML still named `assets/index-A4-C-75_.js` at the end of the walk.

**State today (2026-12-20, triaged on `origin/main` `64518157d`):** 1 and 3 fixed; 2 and 4–10 still real; none phone-only (phone re-check steps are noted on 1, 3 and 5).

| # | Bucket | Where it stands |
| --- | --- | --- |
| 1 | Fixed | `156dad596`: `body.print-preview-open` (`src/components/PrintPreviewModal.tsx:264,988`) and print CSS hides the app shell (`src/index.css:831-891`). Phone step: Print from a phone to see the native dialog. |
| 2 | Still real | `8 Gen` header shows `8-Gen` and `15/511 cards rendered`; folds stay closed by default (`src/components/pedigree/PedigreeCanvas.tsx:479,493,505,607`; `usePedigreeScreenBindings.tsx:143`). Fix header and fold defaults. |
| 3 | Fixed | `4329b1817` stacks one generation per row below 640 px (`src/components/pedigree/pedigreeTypes.ts:88-91`, `PedigreeCanvas.tsx:666-703`); `8f67f912a` widens 8 Gen cards (`usePedigreeScreenBindings.tsx:969`). Phone step: re-look on a phone. |
| 4 | Still real | Phone tree now has generation headings and Sire/Dam marks (`PedigreeCanvas.tsx:183,196,672`); desktop canvas and printed certificate still have none (`src/domain/syncExportBuilders.ts:299,729`). Fix desktop canvas and export headers. |
| 5 | Still real | Doors still read `Share Web Page`, `Save Web Page`, `Save PDF`, `Print` (`src/components/print-preview/PreviewToolbar.tsx:169,193,213,287`); Share still shares the `.htm` (`:149-160`). Fix labels and share wording. Phone step: try the real share sheet. |
| 6 | Still real | Desktop toolbar is one non-wrapping scroll row (`PreviewToolbar.tsx:76-77`), so `Save PDF` and `Print` can sit off the right edge. Fix those wrappers. |
| 7 | Still real | `resolveDocumentPedigreeDepth` lets a chosen 3 through (`src/domain/pedigreeDepthRules.ts:75-88`; used by `syncExportBuilders.ts:145`, `src/domain/pdf/pedigreePdf.ts:113`). Raise the document floor or drop 3 Gen export. |
| 8 | Still real | Opens on the first live animal (`src/domain/models/helpers.ts:539-543`, `usePedigreeScreenBindings.tsx:211-216`); subject label stays `sr-only` (`src/components/pedigree/PedigreeControlsPanel.tsx:135-138`). Fix default pick and label. |
| 9 | Still real | Home has no Pedigree card or sentence, only `The Free Pedigree Project` (`src/components/HomeSpeciesScreen.tsx:554`). Add a Home line; nav is `src/App.tsx:513,715`. |
| 10 | Still real | Still leads with `Wright COI` (`PedigreeControlsPanel.tsx:164-173`), `Dim Unique (N conv.)` (`PedigreeCanvas.tsx:542`), `Blocks 3-gen ARBA reg` (`:384`); the ARBA note is now plain (`PedigreeControlsPanel.tsx:396-440`, from `c493b5015`). Fix these labels. |

## PART 1 — FOR HUMANS

I walked the Pedigree screen as a rabbit keeper in the first week, on a phone held upright (390 × 844 with touch emulation) and on a desktop (1280 × 900), on the public preview. I used the app's own screens only. I did not read source files to decide what the app does.

I started from a fresh visitor profile, named the farm `Willow Bend Rabbitry`, kept only Rabbit, and chose `Add your first animal` (empty start). I then added 15 New Zealand Red rabbits through `Add Rabbit` (2 clicks each after the first: open the form and `Save Rabbit`, plus typing; the form needed a breed or a second `Save Anyway` step). The family was built to test known ancestors, unknown parents, inbreeding and depth:

- `Juniper (WB-001)` — Doe, the target rabbit. Sire `Bramble (WB-003)`, dam `Clover (WB-002)`.
- `Bramble` and `Clover` are half-siblings: both have sire `Alder (WB-006)`, with dams `Hazel (WB-005)` and `Fern (WB-004)`. Juniper therefore shows `Wright COI: 12.50% (Close Linebreeding) · Known 3-Gen: 10/14 (71%)`.
- `Alder` has sire `Odin (WB-008)` and dam `Poppy (WB-007)`. One known chain continues `Odin → Rex (WB-010) → Chief (WB-011) → Titan (WB-012) → Goliath (WB-013) → Atlas (WB-015)`. `Sage (WB-009)` and `Daisy (WB-014)` are known parents; several branches stop at unknown parents.

### The walk at a glance

| Step | Screens | Clicks | What got in the way |
| --- | --- | --- | --- |
| 1. Find Pedigree from a cold Home | Home → Pedigree | **1** (`Pedigree` in the bottom bar at 390, top bar at 1280) | Home has no card or sentence saying Pedigree makes a family tree from the animals already in the herd. On the phone, the install and backup banners fill the top of the screen. Pedigree then opens on `Alder`, not on a chosen rabbit. |
| 2. Choose one animal and reach its pedigree | Pedigree → subject dropdown → Juniper's tree | **2 from Home total**: 1 for Pedigree, 1 for the dropdown choice (total 1 more after step 1) | The dropdown has no visible label; the visible label `Select Rabbit Subject` is screen-reader-only. On the phone the tree canvas is 1074 px wide inside a 364 px window and opens at 100%, so cards are cut off and text overlaps. The message says `Wright COI` without saying inbreeding in plain words. |
| 3. Choose depth and compare with the print | Pedigree depth buttons → Export dialog | **1** per depth button; **1** to open Export; **1** for each door | Default is `4 Gen`, but only 15 cards are drawn and the 4th-generation known ancestors are folded. `8 Gen` says `Juniper · 8-Gen` while only `15/511` cards are rendered and `496` are folded away. On desktop those 15 cards collapse to unreadable boxes. The 3 Gen document prints only 3 generations. |
| 4. Try the print and share doors | Export dialog (and `Blank Template`) | **1** to open Export; **1** per door | `Export .HTM / Print PDF` opens four doors: `Share Web Page`, `Save Web Page`, `Save PDF`, `Print`. Only `Save PDF` gave a clean printable certificate in this browser. `Share Web Page` tried to share an `.htm` file and fell back to saving it. `Print` called the browser print on the whole app page. On desktop, `Save PDF` is partly clipped and `Print` is fully off the right edge of the toolbar until it is scrolled sideways. |
| 5. Look for things a keeper would misread | Juniper's tree and export preview, both widths | 0 | Phone: clipped edges, overlapping card text, no generation or sire/dam labels on the drawn tree. Desktop: 8 Gen cards collapsed, names small, details cut to 2 px lines. Export preview starts at 36% on the phone, so text is tiny. |

### Findings, worst first

#### 1. **OPEN — high — `Print` prints the app screen, not the certificate; it stopped me from printing**

**Screen:** Pedigree → Juniper → `Export .HTM / Print PDF` → `Print`, at 390 and 1280.

**What I saw.** The dialog opened with the certificate in an embedded preview. Pressing `Print` called `window.print()` on the main Pedigree page, not on the certificate preview. When I emulated print media at 390 with the dialog open, the page still showed the dark app, the install and backup banners, the dialog buttons, and the certificate at 36% inside the modal (`13-print-media-4gen-390.png`). A Chromium print-to-PDF of that main page at 4 Gen was 2 pages (479,565 bytes). By contrast, `Save PDF` at 8 Gen gave a clean 4-page PDF file (92,310 bytes).

**What I expected in a keeper's words.** Tap `Print` and get only the pedigree certificate, full page, with no app menus, banners, buttons or grey app background.

**Did it stop me?** Yes for the print job. I used `Save PDF` instead. I could not see the native print dialog in this browser; the print-media view and the `window.print()` call show what the browser would print.

#### 2. **OPEN — high — Choosing `8 Gen` does not draw 8 generations; it draws 3 and says `8-Gen`**

**Screen:** Pedigree → Juniper → `4 Gen` / `8 Gen`, at 390 and 1280.

**What I saw.** The screen opened with `4 Gen` pressed. Its header read `Juniper · 4-Gen (15/31 cards rendered · 4 hidden known)` and the note said `16 cards are folded away in 8 branches (4 known ancestors)`. The 15 drawn cards are Juniper, her parents, grandparents and great-grandparents: three ancestor generations. The 4th-generation known ancestors sit behind `+2 known` buttons. After pressing `8 Gen`, the header became `Juniper · 8-Gen (15/511 cards rendered · 4 hidden known)` and the note said `496 cards are folded away in 8 branches`. Pressing `Expand Known Gen 4+ (2)` gave `139/511 cards rendered` and `372 cards are folded away in 6 branches`. The 8 Gen printed certificate did hold 8 generations over 4 pages, so the file promised more than the screen drew. At 1280 the 8 Gen canvas also collapsed the 15 drawn cards to unreadable boxes (finding 3).

**What I expected in a keeper's words.** If I choose 8 generations, the tree draws 8 generations, or the button plainly says `Target 8 — showing 3` and tells me how many generations are drawn right now. `8 Gen` should not be the title of a 3-generation drawing.

**Did it stop me?** It stopped me from trusting the depth label. I could still get 8 generations through `Save PDF`, but on screen I had to press `Expand Known Gen 4+` and still had 372 cards folded away. I did not test `Expand All Gen 4+`.

#### 3. **OPEN — high — On the phone the tree is clipped and the card text overlaps; on desktop the 8 Gen cards collapse**

**Screen:** Pedigree tree at 390 and 1280 (`08`, `14`, `15`, `16`).

**What I saw.** At 390 the tree window is 364 px wide and 473 px high. The tree inside it is 1074 px wide at 4 Gen (1108 at 3 Gen, 766 at 8 Gen before expanding, 1548 after `Expand Known Gen 4+`). At the default 100% the visible window showed Juniper and only cut-off slivers of Bramble and Clover at the right edge; Clover's card was cut off. Card detail lines were clipped: an 11 px line sat in a 10 px box and a 9.5 px line sat in a 7 px box, so the lines overlapped on the phone (`08`, `16`). At 1280, the 4 Gen cards were 198 × 88 px and readable, but the 8 Gen cards were 138 × 38 px with 10.5 px titles and detail lines only 2 px high; the text was unreadable (`15`). `Fit` exists, and zoom is shown as `100%`; the tree did not start fitted.

**What I expected in a keeper's words.** Open the pedigree and see whole cards that fit the phone, or a clear `Fit to screen` start. Names, ear numbers and `Parents not recorded` should not overlap or be cut off.

**Did it stop me?** Yes on the phone: I could not read the full tree without panning and zooming, and the overlap hid details even then. On desktop the 8 Gen tree was unreadable.

#### 4. **OPEN — medium-high — The drawn tree has no generation labels and does not say which side is sire and which is dam**

**Screen:** Pedigree → Juniper, 4 Gen desktop (`14`) and 390 (`07`, `08`); export preview (`11`, `12`).

**What I saw.** The drawn tree shows Juniper on the left and branches to the right, but there are no column headings for `Parents`, `Grandparents` or `Great-Grandparents`, and no `Sire (Buck)` / `Dam (Doe)` labels on the branches. A keeper has to know that one side is the sire and the other is the dam. The legend explains unknown ancestors and dimmed ancestors, not sides or generations. The 3 Gen and 4 Gen printed certificates label their columns `Parents (Gen 1)`, `Grandparents (Gen 2)` and so on, but those columns also do not say which side is sire or dam. The 8 Gen sheets do name `Paternal Grandsire Line (Buck's Buck)` and the other quadrants.

**What I expected in a keeper's words.** A simple heading over each generation and a `Sire` / `Dam` label on the two branches from each rabbit, on the screen and on the certificate.

**Did it stop me?** No, but it is easy to misread a pedigree if you do not already know the layout.

#### 5. **OPEN — medium-high — The export doors do not say which file to take, and `Share Web Page` shares or saves an `.htm` file, not a web page**

**Screen:** Pedigree → `Export .HTM / Print PDF`, both widths (`11`, `12`, `18`).

**What I saw.** The single button `Export .HTM / Print PDF` opens a dialog titled `8-Generation Pedigree — Juniper` (or `4-Generation` / `3-Generation`) with four doors plus `STYLE`:

- `Save Web Page` saved `pedigree-WB-001-8gen.htm`, a 70,864-byte `text/html` file titled `Pedigree - Juniper (WB-001)`, with 4 pages and the certificate text.
- `Save PDF` saved `pedigree-WB-001-8gen.pdf`, a 92,310-byte `application/pdf` (`%PDF-1.4`) file with 4 page objects.
- `Share Web Page` tried the system share with the `.htm` file. When the share did not happen, the toast said `"pedigree-WB-001-4gen.htm" was not shared, so it was saved instead.` It does not share a web address.
- `Print` called `window.print()` on the main app page (finding 1).
- `Blank Template` is a second door. It opens `Blank 3-Generation Pedigree Template — Rabbit`, with its own Share / Save / Save PDF / Print doors, 3G–6G choices, and the note `Three generations is what ARBA registration needs, and a fourth is hard to hand-write.` It is a blank form, not the keeper's rabbit.

**What I expected in a keeper's words.** `Print certificate`, `Save certificate as PDF`, `Save certificate as web page (HTML)`, and `Share HTML file`. Each button should name the thing it makes. `Blank Template` should say it is a blank form, not this rabbit's pedigree.

**Did it stop me?** Yes, in choosing. I had to try each door to learn that `Save PDF` makes the clean printable file and `Save Web Page` makes an `.htm`. A keeper who presses `Share Web Page` expecting a link gets a saved file.

#### 6. **OPEN — medium — On desktop, `Save PDF` is clipped and `Print` is hidden off the right edge of the export toolbar**

**Screen:** Pedigree → Export dialog at 1280 (`18`).

**What I saw.** At 1280 the export header container is 717 px wide but its contents are 910 px wide. Only `Share Web Page` and `Save Web Page` are fully visible; `Save PDF` starts at x=1095 and is cut by the right edge, and `Print` starts at x=1203 and is fully outside the visible area. A horizontal scrollbar sits under the buttons. At 390 the four buttons wrap into two rows and are all visible (`11`).

**What I expected in a keeper's words.** All four doors visible at once on a desktop, or wrapped into rows like the phone.

**Did it stop me?** It could stop a desktop keeper from finding `Print` or `Save PDF`. I found them by scrolling and by measuring the toolbar.

#### 7. **OPEN — medium — `3 Gen` prints a 3-generation certificate below the 4-generation document floor**

**Screen:** Pedigree → `3 Gen` → `Export .HTM / Print PDF` (`12`).

**What I saw.** The 3 Gen preview said `Official 3-Generation Rabbit Pedigree Certificate · This document holds 3 generations. Drawing stopped at generation 3: you chose 3 generations for this document.` Its columns were only `Parents (Gen 1)`, `Grandparents (Gen 2)` and `Great-Grandparents (Gen 3)`. The 4 Gen and 8 Gen previews said `This document holds 4 generations.` and `This document holds 8 generations.` The project rule given for this walk is a minimum of 3 generations drawn, 8 as the target, and 4 as the document floor.

**What I expected in a keeper's words.** A printed certificate should hold at least 4 generations. If 3 on screen is allowed, the print should either add the 4th generation or not offer a 3-generation certificate.

**Did it stop me?** No, because my target was 8 Gen and `Save PDF` gave 8 generations. It is a rule break for any keeper who chooses 3 Gen.

#### 8. **OPEN — medium — Pedigree opens on the first rabbit by name, not on the keeper's rabbit; the selector has no visible label**

**Screen:** Home → Pedigree, both widths (`06`; desktop walk too).

**What I saw.** Opening Pedigree from Home selected `Alder (WB-006) — Buck` by default and showed `Subject (Alder)` and Alder's tree. The only label for the dropdown is the screen-reader-only `Select Rabbit Subject`; beside the dropdown there is no visible `Choose a rabbit` text. Juniper was in the dropdown, and choosing her took one click. From Home it was 2 clicks total to reach Juniper's pedigree: `Pedigree`, then the animal.

**What I expected in a keeper's words.** A visible `Choose a rabbit` label, or an empty state that says `Pick the rabbit whose pedigree you want`. Do not open on a different rabbit as if it were mine.

**Did it stop me?** No. I used the dropdown and reached Juniper in 2 clicks from Home. A first-week keeper could think the app picked the wrong rabbit.

#### 9. **OPEN — medium — The home screen does not say that Pedigree makes a family tree from the animals already in the herd**

**Screen:** Home at 390 and 1280 (`05`, `17`).

**What I saw.** Home shows `Pedigree` in the bottom bar at 390 and as a top-bar link at 1280. There is no Home card or helper sentence for Pedigree. The only explanation is after landing, in the line `Set an animal's own parents in Herd → the animal → Edit → Parents → Sire (Buck) / Dam (Doe) → Save Rabbit ...` and in the dropdown.

**What I expected in a keeper's words.** A small Home line or card: `Pedigree — make a family tree from the parents already in your herd.` That tells me it uses my typed-in rabbits, not a blank form.

**Did it stop me?** No. I found the word `Pedigree` and reached the screen in one click, but I could not tell from Home that it would draw my animals.

#### 10. **OPEN — low-medium — Jargon and ARBA registration warnings dominate the pedigree screen**

**Screen:** Pedigree → Juniper at 390 and 1280 (`07`, `08`, `14`, `15`).

**What I saw.** The screen leads with `Wright COI: 12.50% (Close Linebreeding) · Known 3-Gen: 10/14 (71%)`, then `Dim Unique (5 conv.)` and the legend `Dimmed unique ancestor: grey faded card, to spotlight repeated linebred ancestors.` Below that it shows `Not eligible for ARBA show registration yet — 10/14 Gen 1–3 ancestors named`, `15 things to fix in the 3-gen tree`, `15 still needed: 11 recorded animals missing ARBA fields · 4 empty Gen 1–3 ancestor slots in the tree`, and `Edit Subject Fields`. Unknown-parent cards at 4 Gen say `Unknown Buck` / `Unknown Doe`, then `Blocks 3-gen ARBA reg` and a `Link` button. At 8 Gen the cards shorten to `Unknown` and `Link`; the ARBA badge also shortened to `Reg!`. The legend does explain the dashed card: `Unknown ancestor: grey dashed card, no parent recorded yet.`

**What I expected in a keeper's words.** `Inbreeding: 12.5% — Bramble and Clover share the same sire, Alder.` On a blank parent card: `Parent not recorded` (and a plain `Add parent` action). Keep ARBA show-registration warnings out of the way unless I ask for them; a keeper who only wants a pedigree to show and print may think the pedigree is invalid.

**Did it stop me?** No, but it slowed me down and made a normal 15-rabbit family look broken. `Wright`, `COI`, `conv.` and `ARBA` are not explained in keeper words.

### What passes

- **Adding rabbits:** `Add Rabbit` worked for all 15 rabbits; `Juniper (WB-001) saved.` appeared. The Herd showed `Active (15)` and `Juniper` with `COI 12.5% · 10/14`.
- **Inbreeding is calculated:** Juniper showed `Wright COI: 12.50% (Close Linebreeding)` and the repeated ancestor Alder/Odin/Poppy cards showed `2×`. `Dim Unique` dims the unique lines.
- **Unknown parents are visibly blank:** At 4 Gen the dashed cards say `Unknown Buck` / `Unknown Doe`, and the legend says `no parent recorded yet`.
- **Save PDF works:** At 8 Gen it gave `pedigree-WB-001-8gen.pdf`, 92,310 bytes, `%PDF-1.4`, 4 page objects. The preview says `This pedigree is 4 pages. You need all 4 pages.` At 4 Gen and 3 Gen the certificate says `This document holds 4 generations.` / `3 generations.` and labels its columns by generation.
- **Save Web Page works:** It gave `pedigree-WB-001-8gen.htm`, 70,864 bytes of `text/html`, titled `Pedigree - Juniper (WB-001)`, with 4 page sections and sheet headings that name the four grandparent quadrants (`Paternal Grandsire Line (Buck's Buck)`, `Paternal Granddam Line`, `Maternal Grandsire Line`, `Maternal Granddam Line`).
- **Share fallback reports itself:** `Share Web Page` fell back with `"pedigree-WB-001-4gen.htm" was not shared, so it was saved instead.` The message is honest about what happened, even though the button name is not.
- **4 Gen desktop tree is readable once you know the layout:** At 1280 the 15 cards are 198 × 88 px, connectors are visible, and the repeated ancestors are marked `2×`. No sideways page scroll appeared (document scroll width 390 at 390 and 1270 at 1280).

### What this walk could not check

- **The native print dialog and real paper:** the browser is headless and has no print sheet. I observed `Print` calling `window.print()` on the main page, emulated print media (the dark app and modal remained), and made a Chromium PDF of the main page as a proxy. A real phone/desktop print preview was not seen.
- **The real system share sheet:** `navigator.share` was intercepted or fell back to saving the `.htm` file. I did not see a phone share sheet or send the file to another app.
- **A real touch screen:** 390 × 844 was Chromium with touch emulation, not a real phone; pinch zoom, touch scrolling and the on-screen keyboard were not exercised. No screen reader was used.
- **Opening the saved PDF outside the browser:** I read the generated PDF bytes in the page for size, header and page-object count, and read the generated HTML text from the same page. I did not open the PDF in a separate PDF reader or look at all four PDF pages as pictures.
- **`Expand All Gen 4+`:** I pressed `Expand Known Gen 4+` (139/511 cards) but did not load all 511 cards, so I do not know how the full 8-generation screen behaves on a phone or desktop.
- **Other animals, depths 5–7, other styles, other species, other module switches:** only Juniper's pedigree at 3, 4 and 8 Gen in the keeper build was walked.
- **A real 40-rabbit herd:** the walk used 15 rabbits and no photos. I did not test speed or memory with 40 typed rabbits.

### Screenshots

All screenshots were taken in the Cloud browser on `https://askkim.github.io/A3-5/` (build `A4-C-75_`) and sit in `docs/agent/findings/pedigree-keeper-walk-2026-12-19/`.

| File | What it shows |
| --- | --- |
| `05-home-with-herd-390.png` | Home at 390 with the herd present: bottom bar has `Pedigree`, no family-tree helper on Home. |
| `06-pedigree-open-390.png` | First click on `Pedigree` from Home: opens on Alder, not Juniper. |
| `07-juniper-pedigree-top-390.png` | Juniper selected at 390: COI line, depth buttons, `Export .HTM / Print PDF`, `Blank Template`, ARBA warning card. |
| `08-juniper-pedigree-full-390.png` | Full 390 page at 4 Gen: tree clipped at the right edge and overlapping card text. |
| `09-juniper-8gen-top-390.png` | `8 Gen` selected at 390: `Juniper · 8-Gen (15/511 cards rendered · 8 hidden known)` and `496 cards are folded away`. |
| `10-juniper-8gen-expanded-known-390.png` | After `Expand Known Gen 4+`: `139/511 cards rendered`, `372 cards are folded away in 6 branches`. |
| `11-export-dialog-390.png` | Export dialog at 390: four doors visible, 36% preview, 8 Gen certificate. |
| `12-export-dialog-3gen-390.png` | Export dialog at 3 Gen: certificate preview says it holds 3 generations. |
| `13-print-media-4gen-390.png` | Print-media emulation at 390 with the export dialog open: dark app, banners and modal still present; certificate is only the 36% preview. |
| `14-juniper-4gen-desktop-1280.png` | 4 Gen desktop tree at 1280: readable cards, no generation or sire/dam labels on the branches. |
| `15-juniper-8gen-desktop-1280.png` | 8 Gen desktop tree at 1280: cards collapsed and detail text unreadable. |
| `16-juniper-4gen-tree-viewport-390.png` | 390 tree viewport at 4 Gen: Bramble card cut at the right edge with overlapping detail text. |
| `17-home-desktop-1280.png` | Home at 1280: `Pedigree` is a top-bar link; no Home card explains it. |
| `18-export-dialog-8gen-desktop-1280.png` | Export dialog at 1280: `Save PDF` clipped and `Print` hidden off the right of the toolbar; 8 Gen certificate preview. |

## PART 2 — FOR AI / DEVELOPERS

### Method and measurements

- **Base and build:** branch started on `origin/main` `7048020ad` (fetched 2026-12-19). Public preview Settings showed `v0.1.0-alpha.3 · build A4-C-75_ · built 2026-12-19 17:38`. Public HTML entry script `assets/index-A4-C-75_.js`. Deploy run `50548791981` (`2ccd948dc`, 22:36:49Z) was the last success; `50550008138` (`a5fcd82a1`, started 22:49:29Z) failed at 22:54:29Z, so the preview did not change during the walk.
- **Browser:** Cloud browser Playwright (Chromium 158, Linux). 390 × 844 via CDP `Emulation.setDeviceMetricsOverride` with `mobile:true` and touch emulation (5 points); 1280 × 900 with `mobile:false`, touch off. CDP override clears per call, so every screen report used the width set in that call.
- **Workspace:** App's own onboarding: farm `Willow Bend Rabbitry`, Rabbit only, `Add your first animal` empty start. 15 rabbits added through `Add Rabbit` (name, ear number, sex, breed `New Zealand Red`; parent select labels `Atlas (WB-015)` etc.). The form's no-breed prompt (`No breed or variety/color — save without a breed?`) appeared once and was cancelled with `Go Back`; all 15 were saved with a breed.
- **Test family:** `Juniper WB-001` (Doe) ← sire `Bramble WB-003`, dam `Clover WB-002`; both share sire `Alder WB-006` (dam `Hazel WB-005` / `Fern WB-004`); `Alder` ← `Odin WB-008` / `Poppy WB-007`; `Odin` ← `Rex WB-010` / `Sage WB-009`; `Rex` ← `Chief WB-011` / `Daisy WB-014`; `Chief` ← `Titan WB-012`; `Titan` ← `Goliath WB-013`; `Goliath` ← `Atlas WB-015`. Juniper showed `Wright COI: 12.50% (Close Linebreeding) · Known 3-Gen: 10/14 (71%)`.

### Export door results (same run)

| Door clicked | Result | Exact file / message | Size / pages |
| --- | --- | --- | --- |
| `Export .HTM / Print PDF` | Opens preview dialog, not a direct export | Dialog title `8-Generation Pedigree — Juniper` (varies with depth); controls `Include Primary Photo (This Export)`, zoom, `Share Web Page`, `Save Web Page`, `Save PDF`, `Print`, `STYLE Formal Certificate · Landscape · Classic Full Tree` | 8 Gen preview iframe `scrollWidth 976`, title `Pedigree - Juniper (WB-001)` |
| `Save Web Page` | HTML blob download | `pedigree-WB-001-8gen.htm`; `<title>Pedigree - Juniper (WB-001)</title>`; 4 sheets: `Paternal Grandsire Line`, `Paternal Granddam Line`, `Maternal Grandsire Line`, `Maternal Granddam Line` | 70,864 bytes `text/html`; pages `Page 2 of 4` to `Page 4 of 4` plus sheet 1 |
| `Save PDF` | PDF blob download | `pedigree-WB-001-8gen.pdf`; `%PDF-1.4`; 4 `/Type /Page` objects | 92,310 bytes |
| `Share Web Page` | Systems share attempted with the HTML file; headless fallback saved it | Toast `"pedigree-WB-001-4gen.htm" was not shared, so it was saved instead.`; earlier intercepted `navigator.share({files:[File]})` with one file | HTML file, 4 Gen |
| `Print` | `window.print()` called on main Pedigree window (`__printedMain=1`; certificate iframe `0`) | Print-media emulation still showed dark app, banners, modal and 36% preview; Chromium PDF of main page at 4 Gen | 2 pages, 479,565 bytes |
| `Blank Template` | Separate blank form dialog | `Blank 3-Generation Pedigree Template — Rabbit`; same four doors; `3G` `4G` `5G` `6G`; note `Three generations is what ARBA registration needs, and a fourth is hard to hand-write.`; `Include farm / breeder header` | n/a |

### Certificate text observed

- **3 Gen:** `Official 3-Generation Rabbit Pedigree Certificate · This document holds 3 generations. Drawing stopped at generation 3: you chose 3 generations for this document.` Columns `Parents (Gen 1)`, `Grandparents (Gen 2)`, `Great-Grandparents (Gen 3)`; footer `I hereby certify that this pedigree is correct to the best of my knowledge and belief.` and `Breeder Signature: ___________________________   Date: _______________`.
- **4 Gen:** `Official 4-Generation Rabbit Pedigree Certificate · This document holds 4 generations.` Columns `Parents (Gen 1)`, `Grandparents (Gen 2)`, `Great-Grandparents (Gen 3)`, `4th Generation (Gen 4)`.
- **8 Gen:** `Official 8-Generation Rabbit Pedigree Certificate · This document holds 8 generations.` `This pedigree is 4 pages. You need all 4 pages.` Sheets 1–4 for the four grandparent quadrants, `(Gen 3-8)`; columns `Great-Grandparents (Gen 3)`, `4th Generation (Gen 4)`, `5th Generation (Gen 5)`, `6th Generation (Gen 6)`, `7th Generation (Gen 7)`, `8th Generation (Gen 8)`. Header has `Name: Juniper`, `ID: WB-001`, `Breed & Variety: New Zealand Red`, `Sex: Doe`, `DOB: Unset`, `Weight: Unweighed`, `Generated Dec 19, 2026 · Wright COI: 12.50% (Close Linebreeding)`.

### Measurements behind the open findings

| Finding | Measurement / observation |
| --- | --- |
| 1 Print | `Print` click produced `window.__printedMain = 1`, certificate iframe `0`. `page.emulateMedia({media:'print'})` at 390 still returned app text (`The Free Pedigree Project`, `Install app`, `No external backup saved yet`, modal title, `Print`, cards). `page.pdf({format:'Letter', landscape:true, preferCSSPageSize:true})` on the main page was 2 pages / 479,565 bytes. `Save PDF` blob at 8 Gen was 92,310 bytes / 4 page objects. |
| 2 Depth | `4 Gen` pressed: `Juniper · 4-Gen (15/31 cards rendered · 4 hidden known)`, `16 cards are folded away in 8 branches (4 known ancestors)`. `8 Gen` pressed: `Juniper · 8-Gen (15/511 cards rendered · 4 hidden known)` on desktop (8 hidden known on phone), `496 cards are folded away in 8 branches`. `Expand Known Gen 4+ (2)` → `139/511 cards rendered`, `372 cards are folded away in 6 branches`. `3 Gen` drawn 11 named buttons + 4 unknown dashed cards = 15 cards. |
| 3 Tree fit | At 390: viewport `364 × 473`, canvas width 1074 at 4 Gen, 1108 at 3 Gen, 766 at 8 Gen before expand, 1548 after `Expand Known Gen 4+`. Detail lines measured `scrollHeight 17 / clientHeight 10` at 11 px and `12 / 7` at 9.5 px. At 1280: 4 Gen card parent box `198 × 88`, no clipped leaf lines; 8 Gen card parent box `138 × 38`, leaf lines `clientHeight 2` for 9.5 px / 8.5 px text, title button 10.5 px. |
| 4 Labels | Tree text contains no column headings (`Parents` / `Grandparents` / `Great-Grandparents`) and no `Sire` / `Dam` strings inside the drawn tree. 3 Gen / 4 Gen certificate columns carry generation labels only; 8 Gen sheet headings name the four quadrants. |
| 5 Doors | Blob inspection via patched `URL.createObjectURL`: HTML `text/html` 70,864 B; PDF `application/pdf` 92,310 B, `%PDF-1.4`, 4 `/Type /Page` objects. `Share Web Page` intercepted `navigator.share({files:[File]})`; real headless attempt fell back to saving `pedigree-WB-001-4gen.htm`. |
| 6 Desktop toolbar | Export header container `clientWidth 717`, `scrollWidth 910`; `Save PDF` rect x=1095–1197, `Print` rect x=1203–1280; container right edge x=1131. At 390 all four buttons fit in two rows. |
| 7 3 Gen floor | 3 Gen preview and saved text say `holds 3 generations`; only three columns. 4 Gen says `holds 4 generations`, 8 Gen says `holds 8 generations`. |
| 8 Default subject | Cold `Pedigree` entry selected value `Alder (WB-006) — Buck`; `#pedigree-subject-select`; visible label absent. Choosing Juniper took one `selectOption` action. |
| 9 Home | At 390 Home `Pedigree` is a bottom-bar button; at 1280 it is an `<a href="/A3-5/pedigree/">`. No Home card/helper for Pedigree. |
| 10 Wording | Exact screen strings: `Wright COI: 12.50% (Close Linebreeding) · Known 3-Gen: 10/14 (71%)`; `Dim Unique (5 conv.)`; `Dimmed unique ancestor: grey faded card, to spotlight repeated linebred ancestors.`; `Not eligible for ARBA show registration yet — 10/14 Gen 1–3 ancestors named`; `15 things to fix in the 3-gen tree`; `15 still needed: 11 recorded animals missing ARBA fields · 4 empty Gen 1–3 ancestor slots in the tree`; `Unknown Buck` / `Blocks 3-gen ARBA reg` / `Link`; 8 Gen cards `Unknown` / `Link`; 8 Gen card badge `Reg!`. |

### Checks and landing

- Docs-only change: findings page and 14 screenshots, one README row in `docs/agent/README.md`, one row in `docs/README.md`, one `LIVE_DOCS.txt` line, and one `bo` wire entry. No source, test, rule, gate, prompt, scorecard, deploy file, workflow, release or budget file changed by this walk. The branch merged `origin/main` `e7fb0f59c` (merge `87b5efcea`), then `bf6382ed4` (merge `1337c6d69`), then `89f7dbb0b` (merge `fa04f0c9c`), which carry other chats' source and docs changes.
- Checks on the branch: `npm run verify:gates` PASS (includes `verify:live-docs`); `npm run verify:agent-index` PASS; `npm run verify:agent-doc-links` PASS; `npm run audit:docs -- --check` PASS; `npm run verify:wire` PASS; `npm run verify:wire-index` PASS. `verify:coverage` skipped (docs-only, CI-owned).
- **Landing state:** `origin/main` `e7fb0f59c` had a red CodeQL `Analyze java-kotlin` check at first, so the branch was held back. `main` then moved to `bf6382ed4` (CI, Preflight CI, Repo Guardrails, CodeQL and Deploy to GitHub Pages all success) and `8c6648e5a` (same five checks success); after the branch merged `89f7dbb0b` (merge `fa04f0c9c`), the Merge Train landed it on `main` as `8d40abdb5` at 2026-12-19T23:52:10Z (run `50555671825`; `merge-train` status success).
