SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Heavy-use edge walk — 2026-12-13

## PART 1 — FOR HUMANS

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

### What did not break

- Triple-pressing `Save Rabbit` added one animal. Triple-pressing `Log Rabbit Breeding` logged one
  pairing. The save locks hold.
- A reused ear tattoo was refused with `Ear number already used`, and the form stayed open.
- A 258-character name with an emoji saved whole. Leading spaces and a double space were trimmed.
- A cost typed `$120` or `1,200` was read as 120 and 1200. The number box strips the symbol.
- Merging the same backup twice gave `+1 added` then `+0 added … 1 kept the copy already here`.
- Reloading 80 ms after Save kept the new animal. Two tabs on one workspace both kept their animals.
- Deleting a dam asked with exact counts, asked a second time, and left the kits with an
  `(HX-001) [Archived]` dam line and no broken page.

### Not tried, and why

- **Removing the sample herd.** `Remove Rabbit sample data` did nothing in two tries and the page
  stayed the same. I could not tell a dead button from a lost click in this browser, so it is not
  called a break here. It needs one clean repeat.
- **Switching species mid-form.** The test workspace held one species only.
- **Archiving an animal that is on an invoice.** The Economics / ledger module is hidden in this
  build, so no invoice exists to test.
- **Phone widths, offline, photos, printing.** These were covered by earlier pages; this pass did
  not repeat them.

## PART 2 — FOR AI / DEVELOPERS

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
