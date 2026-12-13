SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A keeper's walk through the built app, 2026-12-13 — findings only

**Last-Edited Timestamp:** 2026-12-13

## PART 1 — FOR HUMANS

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

## PART 2 — FOR AI / DEVELOPERS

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

### Findings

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

### Passes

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

### Not walked

- **A restore that replaces the workspace** — the inspector was opened and read, but
  `Confirm & Replace Workspace Data` was not pressed in this pass.
- **A printed page as pixels** — the certificate and the pedigree were opened as previews and
  downloads, never looked at in a print preview.
- **Offline** — no airplane-mode reload; the app was served from a local copy with a working network.
- **One species only** — the whole walk used Rabbit. Goat, Sheep, Swine and the rest were not opened.
- **Screens switched off by choice** — Economics, Reports, Calendar, Journal, Genetics, Judge, CRM and
  Feed answered the 404 shell by design and are therefore not findings here.
- **The Admin toolkit and the audit build** — out of scope for a keeper.
