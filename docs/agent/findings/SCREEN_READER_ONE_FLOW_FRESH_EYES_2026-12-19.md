SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Screen reader one flow — add, find, open and edit a rabbit (shape 20 fresh eyes)

**Last-Edited Timestamp:** 2026-12-19

**Build walked:** `npm run build:audit` on fresh `origin/main` `afb2dfabf`; entry
`assets/index-D5_FL47-.js`, bundle sha256 prefix `217e71919039`, built
`2026-12-19T11:58:03.601Z`, `dev: false`; `dist/hidden-omitted.json` is
`{"omitted":[],"auditBuild":true,"devPreview":false,"stubs":[]}`. A fresh copy in `/tmp/serve-sr20`
was served on the chat's preview hostname on port 3000 and opened in the full cloud browser
(Chromium 158.0.8127.88) at 1024 × 693, DPR 1, in a fresh empty Rabbit workspace.
**Base:** the walk started on `afb2dfabf`; main moved to `de880ad3e` during the walk (help-documentation
files only), and this page lands from fresh `origin/main`.

## PART 1 — FOR HUMANS

**The short answer: 0 breaks.** I walked one core keeper flow end to end on the audit build in a
real browser: created an empty Rabbit workspace, opened Herd, added `Screen Reader One Flow` (ID
`SR20-001`), saved it, found it with Herd search, opened its record, changed the name to
`Screen Reader One Flow Edited`, and saved the edit. Every control in the browser's accessibility
tree has a real spoken name. None reads as a bare number, a single letter, an icon or punctuation
glyph only, or nothing at all.

### Bad spoken names found

| Short-name category | Controls | Exact words a screen reader gives |
| --- | --- | --- |
| Bare number only | 0 | none |
| Single letter only | 0 | none |
| Icon or punctuation only | 0 | none |
| Nothing / empty name | 0 | none |

The in-app save notice has visible text `Dismiss`, but its spoken name is `Dismiss save notice`.
The Herd row shows a visible avatar initial `S`, but the initial is hidden from the accessibility
tree and the row button reads `Open Screen Reader One Flow`.

### The flow walked

1. **Getting Started, empty Rabbit workspace:** step 1 `Continue` with the default workspace name;
   step 2 `Continue` with Rabbit selected; step 3 chose the radio `Add your first animal Your chosen
   species and nothing else. Add the animals you keep, one at a time. Nothing is preloaded.` and
   pressed `Finish setup`.
2. **All Species dashboard → Herd:** dismissed `Close device capability notice`; opened `Herd`;
   empty Herd read `No rabbit in your herd yet. Add the first one to start.` and
   `Register First Rabbit`.
3. **Add the animal:** pressed `Register First Rabbit`; dialog `Add Rabbit` opened; typed
   `Screen Reader One Flow` in `Animal Name *` and `SR20-001` in `ID`; opened both
   `More details (optional)` panels; opened Breed options (57 named options); opened the
   Variety / Color toggle (`Open Variety / Color options` became `Close Variety / Color
   options`); pressed `Save Rabbit`. The
   blank-breed alert asked `No breed or variety/color — save without a breed?` with buttons
   `Go Back` and `Save Anyway`; pressed `Save Anyway`. Herd then showed `Active (1)`, the toast
   `Screen Reader One Flow (SR20-001) saved.`, and the row button `Open Screen Reader One Flow`.
4. **Find it:** typed `SR20-001` in the textbox
   `Search Rabbit by name, ID, breed, variety`; the icon button `Clear herd search` appeared; the
   one row still read `Open Screen Reader One Flow`.
5. **Open it:** pressed `Open Screen Reader One Flow`; the record showed `SR20-001 · Rabbit ·
   Active`, heading `Screen Reader One Flow`, and buttons `Back`, `Move to Archived`,
   `Move Species`, `Pedigree Tree`, `.HTM / PDF`, `Birth Cert`, `Edit`, `+ Add Photos`,
   `Start a breeding`, and `Log Weight / Care`.
6. **Save an edit:** pressed `Edit`; dialog `Edit Screen Reader One Flow` opened; replaced
   `Animal Name *` with `Screen Reader One Flow Edited`; pressed `Save Rabbit`; pressed
   `Save Anyway` on the same blank-breed alert. The record then showed
   `Screen Reader One Flow Edited`, and the toast read
   `Screen Reader One Flow Edited (SR20-001) saved.` with `Dismiss save notice`.

### Short or ambiguous-name risks checked, all named

Exact accessible names from CDP `Accessibility.getFullAXTree`. Landmarks, containers and focusable
headings are not counted as controls.

| Screen | Control | Exact words a screen reader gives | Source |
| --- | --- | --- | --- |
| Add Rabbit / Edit dialog | Weight unit select and its 5 options | combobox `Weight unit`; options `Pounds & Oz`, `Pounds # Oz (7#6)`, `Decimal Pounds`, `Kilograms (Metric)`, `Grams (Metric)` (visible short labels include `kg` and `g`, but the spoken option names are the full labels) | `src/domain/models/primitives.ts:140-146`, `src/components/AnimalEditorModal.tsx:1504-1507` |
| Add Rabbit / Edit dialog | Birth Date group | textboxes `Birth month`, `Birth day`, `Birth year`; button `Choose a birth date` | `src/components/AnimalEditorModal.tsx:1396-1451` |
| Add Rabbit / Edit dialog | Dialog name, save button and blank-breed alert | dialog `Add Rabbit` or `Edit Screen Reader One Flow`; button `Save Rabbit`; alert buttons `Go Back`, `Save Anyway` | `src/components/AnimalEditorModal.tsx:1152-1154`, `:1872-1885`, `:1981` |
| Herd after save and search | Select-all, row checkbox, row button | checkbox `Select All Shown (1)`; checkbox `Select Screen Reader One Flow`; button `Open Screen Reader One Flow` (visible avatar `S` is `aria-hidden`) | `src/components/herd/HerdListCard.tsx:139`, `:212`, `:220`, `:237-239` |
| Herd search | Search box and clear icon button | textbox `Search Rabbit by name, ID, breed, variety`; button `Clear herd search` | `src/components/HerdScreen.tsx:1333`, `:1343` |
| Save notice toast | Dismiss button (visible text `Dismiss`) | button `Dismiss save notice` | `src/App.tsx:1394-1399` |
| Animal record | Header and action buttons | buttons `Back`, `Move to Archived`, `Move Species`, `Pedigree Tree`, `.HTM / PDF`, `Birth Cert`, `Edit`, `+ Add Photos`, `Start a breeding`, `Log Weight / Care` | `src/components/herd/AnimalProfileView.tsx:305`, `:328`, `:727`, `:736` |
| Add Rabbit / Edit dialog | Sex toggles, Herd Status options, ownership buttons, optional-panel checkboxes | buttons `Buck`, `Doe`, `Unknown`; options `Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`, `Deceased`; buttons `Owned`, `Reference`, `Outside`; checkboxes `Archived (storage box for records) …`, `Needs Attention (Review / Complete Record) …`, `Cull flag — remove from breeding …` | `src/components/AnimalEditorSections.tsx:435`, `:666`, `:692`, `:852`; `src/components/AnimalEditorModal.tsx:1296`, `:1586` |
| Shared chrome | Header and navigation | link `Skip to main content`; link `The Free Pedigree Project`; button `Keyboard shortcuts help`; button `Settings`; links `All Species`, `Dashboard`, `Herd`, `Breeding Record`, `Pedigree`; button `Shortcuts (?)` | `src/App.tsx` shell and navigation |

`.HTM / PDF` is a punctuation-led format label, not a bare letter, number, icon or empty name; a
screen reader has the full visible label to speak.

### How this was checked and what was not proved

- **Browser and tree:** full cloud browser Chromium 158.0.8127.88 driven through Playwright at
  1024 × 693, DPR 1. Names came from CDP `Accessibility.enable` and
  `Accessibility.getFullAXTree` on every unignored control node in 13 captured states. The build
  server's service worker was unregistered and its caches deleted before the walk.
- **Not a live screen-reader run:** no VoiceOver, NVDA, JAWS or TalkBack session was made. The
  Chromium accessibility tree is the browser's exposed name and description, not a full spoken
  utterance or touch-exploration session.
- **Scope:** one Rabbit keeper flow in an empty workspace at 1024 × 693. The sample herd, Tasks,
  care-journal entry, photos and conditional Cull fields were not opened. The phone layout was not
  separately walked.
- **Read only:** no app code, copy, test, plan or workflow was changed. This page, one row in each
  README and one `chats` wire entry (with rebuilt wire index) are the only changes.

## PART 2 — FOR AI / DEVELOPERS

- **Build stamp:** `/build.json` in the browser read
  `{"entry":"assets/index-D5_FL47-.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-19T11:58:03.601Z","commit":"afb2dfab","dev":false}`.
  `node scripts/check-bundle-hash.mjs /tmp/serve-sr20` printed
  `entry assets/index-D5_FL47-.js sha256 217e71919039`; the page's only entry script matched.
- **Server and workspace:** fresh copy of `dist/` in `/tmp/serve-sr20`, served with
  `python3 -m http.server 3000 --directory /tmp/serve-sr20 --bind 0.0.0.0` and opened through the
  chat preview hostname. The first-run workspace was empty; Getting Started loaded after
  unregistering service workers and deleting caches. No sample data was loaded.
- **AX method:** `const cdp = await context.newCDPSession(page); await cdp.send('Accessibility.enable'); const { nodes } = await cdp.send('Accessibility.getFullAXTree');`.
  Control nodes included roles `button`, `link`, `textbox`, `combobox`, `checkbox`, `radio`,
  `menuitem`, `tab`, `option`, `switch`, `slider`, `spinbutton`, `searchbox`, `row`, `gridcell`,
  `columnheader`, `treeitem`, `menuitemcheckbox`, `menuitemradio`, `DisclosureTriangle`, `Date`,
  `DateTime`, plus focusable non-container nodes. `RootWebArea`, `main`, `region`, `dialog`,
  `alertdialog`, `listbox`, `group`, `generic` and focusable headings were excluded from control
  counts. Names were read from `node.name.value`, descriptions from `node.description.value`.
  Short-name checks were:
  - empty: `/^\s*$/`
  - bare number only: `/^\d+(?:[.,]\d+)?$/`
  - single letter only: `/^[A-Za-z]$/`
  - icon or punctuation only: `/^[\p{P}\p{S}\p{Emoji_Presentation}\s]+$/u`

  All four matched **0** control occurrences across the 484 controls in the table below.
- **Control counts by captured state (control occurrences, headings and containers excluded):**

  | State | Controls | Bad short names |
  | --- | ---: | ---: |
  | Getting Started step 1 (Farm) | 12 | 0 |
  | Getting Started step 2 (Species) | 21 | 0 |
  | Getting Started step 3 (Start) | 13 | 0 |
  | All Species dashboard, empty Rabbit workspace | 25 | 0 |
  | Herd, empty | 38 | 0 |
  | Add Rabbit dialog, default | 38 | 0 |
  | Add Rabbit dialog, both optional panels open | 48 | 0 |
  | Add Rabbit dialog, Breed options open (57 breed options) | 105 | 0 |
  | Herd after rabbit saved | 45 | 0 |
  | Herd with search `SR20-001` (Clear button visible) | 45 | 0 |
  | Animal record open | 27 | 0 |
  | Edit dialog open | 39 | 0 |
  | Animal record after edit saved | 28 | 0 |
  | **Total** | **484** | **0** |

  The blank-breed alert was captured in the Add dialog: `Go Back` and `Save Anyway` are both
  named; the Edit save showed the same alert and buttons. Opening `Open Variety / Color options`
  swapped the toggle to `Close Variety / Color options`; it did not open a listbox without a
  breed selected.
- **Short-name risks confirmed in source (read-only):**
  - `WEIGHT_UNIT_OPTIONS` labels at `src/domain/models/primitives.ts:140-146`; the animal editor
    maps `aria-label={option.label}` at `src/components/AnimalEditorModal.tsx:1504-1507`, so the
    visible `kg`/`g` short labels speak as `Kilograms (Metric)`/`Grams (Metric)`.
  - Birth Date group `aria-labelledby` and field/button labels at
    `src/components/AnimalEditorModal.tsx:1396-1451` (`Birth month` line 1411, `Birth day` line
    1426, `Birth year` line 1441, `Choose a birth date` line 1449).
  - Herd row avatar span has `aria-hidden="true"` at `src/components/herd/HerdListCard.tsx:237-239`;
    row checkbox is `Select ${a.name}` at line 212, row button `Open ${a.name}` at line 220, and
    Select All at line 139.
  - Herd search aria-label at `src/components/HerdScreen.tsx:1333`; icon-only clear button
    `aria-label="Clear herd search"` at line 1343.
  - Save notice button has `aria-label="Dismiss save notice"` at `src/App.tsx:1395` while its
    visible text is `Dismiss`.
  - Dialog names at `src/components/AnimalEditorModal.tsx:1152-1154` (`Add Rabbit` / `Edit <name>`);
    blank-breed alert buttons `Go Back` and `Save Anyway` at lines 1872-1885; Save button
    `aria-label={`Save ${speciesProfile.name}`}` at line 1981.
  - Optional-panel labels and checkbox text at `src/components/AnimalEditorSections.tsx:435`
    (`Ownership Classification`), `:666` (Archived), `:692` (Needs Attention), `:852` (Cull flag);
    panel disclosure summaries at `src/components/AnimalEditorModal.tsx:1296` and `:1586`.
  - Conditional Cull fields (not opened in the browser walk) have labels `Cull kind` at
    `src/components/herd/AnimalEditorSections.tsx:864`, `Cull / Decision Date` at line 904, and
    `Cull Reason` at line 919.
- **No defects opened.** No app code, copy, tests, plans, workflows, ceilings or budgets were
  changed. No defect id was assigned in `src/domain/humanAttentionRegister.ts`.
