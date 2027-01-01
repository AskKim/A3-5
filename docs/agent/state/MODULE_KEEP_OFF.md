SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The keep-off list — modules that may not quietly come back

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

On 2026-12-14 Kim found the Evans importer switched on again and said: "It was hidden, things keep getting
unhidden." This page stops that. Each module below is off for a reason a person wrote down. If one of
them is on in the keeper build, the check `npm run verify:keep-off` fails and names the module and its
reason. The normal gates run it, so a landing cannot pass it.

A module goes on this list when a ruling or an unproven claim took it off, not just because it is
hidden. A module cut for size or scope does not belong here.

To take a module off the list: get a new decision from Kim, record it, cite where it is recorded in
the row, and delete its row in the same change that switches the module on. The list is the notice.
It lives on this page, not inside the module, so it stays readable while the module is off.

### The list

| Module | Why it stays off |
| --- | --- |
| `evans` | Bea, 2026-12-21 10:28 CST (`EVANS-READER-1` part 2 ruling): the Evans XML import and export ship hidden until a real Evans XML export has been imported and proves the reader, under Kim's 2026-12-14 rule that no Evans import is claimed on invented files (the only sample files in the tree are `.XPEDX` files in `docs/fixtures/import-samples/`). The keeper build stubs the reader, preview and writer out, so the keeper precache carries none of its bytes. Unhiding is a separate landing after the real-file proof; delete this row in that change and cite the proof. |
| `herdboss` | Bea, 2026-12-21 (`EVANS-READER-1`): the 2026-12-21 Evans ruling names HerdBoss the same unproven-import case, so the HerdBoss round trip (multi-ZIP importer and the relational four-table transfer bundle) ships hidden until a real HerdBoss export proves it, under Kim's 2026-12-14 rule that no import is claimed on invented files. The HerdBoss entry leaves the Import/Export File type selector and the HerdBoss Transfer Tables card leaves the hub; the keeper build stubs `HerdBossImporter` (taking its HerdBoss-only tables and passes), while the normalizer stays for the shared import engine and the transfer-table exporter descriptor stays in the shared exporters registry (the hub drops its card). Unhiding is a separate landing after the real-export proof; delete this row in that change and cite the proof. |
| `feed` | Decision `2026-12-14-five-hidden-modules-are-not-a-bundle`: Feed stays off for now, by Kim's decision. The five are not a bundle and nothing requires them to return together; they are intertwined, so Feed returning alone will be messy and needs its own proof. |
| `crm` | Same decision `2026-12-14-five-hidden-modules-are-not-a-bundle`: Client CRM stays off for now, by Kim's decision. It is not bundled with the other four, and it may return on its own with its own proof. |
| `judge` | Same decision `2026-12-14-five-hidden-modules-are-not-a-bundle`: Judge's Notebook stays off for now, by Kim's decision. It is not bundled with the other four, and it may return on its own with its own proof. |
| `genetics` | Same decision `2026-12-14-five-hidden-modules-are-not-a-bundle`: Genetics Lab stays off for now, by Kim's decision. It is not bundled with the other four, and it may return on its own with its own proof. |
| `calendar` | Same decision `2026-12-14-five-hidden-modules-are-not-a-bundle`: Calendar stays off for now, by Kim's decision, and it may return on its own with its own proof. It also has no door in the app, so switching it on alone opens a screen nobody can reach until that door is built. |
| `shows` | Kim, 2026-12-13 (recorded in the `MODULE_STATUS.shows` comment in `src/app/moduleHiderIds.ts`): Shows goes out of sight and returns later with legs and judges. Its hub card belongs to `shows` and leaves and returns with the screen. |
| `e-legs` | Kim, 2026-12-13 (recorded in the `MODULE_STATUS['e-legs']` comment in `src/app/moduleHiderIds.ts`): E-Legs is hidden and the legs an animal earned stay on the animal. The screen returns with legs and judges. One switch owns both the E-Legs screen and the Herd E-Legs button. |
| `journal` | Kim, 2026-12-12 (recorded in the `MODULE_STATUS.journal` comment in `src/app/moduleHiderIds.ts`): off by choice for the lean V3 release. Turning it on needs a real door in the same change, or it is a screen with no way in. |
| `wool` | Kim, 2026-12-15 (WOOL-HIDE-1): "wool has a ton of problems and is a very specialty situation that I'm not qualified to assess if it is even correct." The Wool & Fiber panel and its IAGARB scoring ship hidden until the module is proved right. |
| `cages` | Kim, 2026-12-15 at 10:37 and 10:46 CST (HIDE-CAGES-1; recorded on the state page `AskKim/buffy` `agent/archive/state/hide-cages-1.md`, moved there by the 2026-12-19 docs cleanup): the Cages module goes into a module and is hidden for V3. The species hub cage block, the animal profile/editor cage fields and the Bench cage walkthrough leave the app; stored cage assignments, backups, CSV import/export and restores stay. |
| `growth` | Kim, 2026-12-15 10:27 CST (HIDE-GROWTH-1; recorded on the state page `AskKim/buffy` `agent/archive/state/hide-growth-1.md`, moved there by the 2026-12-19 docs cleanup): "I believe growth and survival lab is already in a module and it needs hidden." Growth & Survival Lab ships hidden with its doors and its outcome-dialog milestone card off; stored weights, target curves and milestones stay readable. |

`evans-importer` was on this list from 2026-12-14 until 2026-12-15, when Bea ordered the hidden Evans
`.HTM` reader removed rather than renamed. It is no longer a registered module, so its row is gone; a
`.XPEDX` reader and exporter remain post-V3 work. The Evans XML reader and writer are a new module,
`evans`, added to the list above on 2026-12-21: it reads the `ExportedData` `.XML` export only, ships
hidden and stubbed out of the keeper build, and unhides in a separate landing after a real Evans XML
export proves the import.

### Controls held off without a module id

HIDE-CROSSBREED-1 (Kim, 2026-12-15): crossbreeding is not finished for this release. The
Crossbreed Naming block, the animal editor split and warning lines, the profile crossbreed name and
the pedigree/PDF crossbreed name are hidden directly because crossbreeding is not a module of its
own. Stored crossbreed data stays readable and unchanged.

This note is not a module row: `npm run verify:keep-off` reads the module table above and fails a
listed id that is not registered in `MODULE_STATUS`. Crossbreeding has no module id, so it is not
in the module table.

## PART 2 — FOR AI / DEVELOPERS

### Defect KOFF-1: a hidden module comes back active with no decision

Seen on 2026-12-14: `evans-importer` was `hidden`, then a later landing set it `active` again and shipped
it, with no ruling behind the change. The tree had no barrier, so care was the only thing holding the
word in place.

- **The failing check that proves it:** `npm run verify:keep-off`
  (`scripts/verify-keep-off-modules.ts`), in `scripts/gates.json`, so `verify:gates` and the merge train
  run it.
- **What it reads:** the table above, and `MODULE_STATUS` in `src/app/moduleHiderIds.ts` through
  `moduleStatusForBuild(false)` — the keeper word. It does not keep a second status list.
- **It fails when:** a listed module is not `hidden` in the keeper build (it names the module and the
  reason, and says which of the two fixes applies); a listed id is not a registered module (a typo); a
  listed id appears twice; or the table is empty (the barrier must exist).
- **It passes when:** every listed module is `hidden`. It reads one Markdown page and one leaf module,
  so it is cheap.
- **Proof it is red on the defect and green on the real tree:** on 2026-12-14 the Evans word was
  flipped to `active` on purpose; `npm run verify:keep-off` failed with
  `FAIL evans-importer — <the reason>` and exit 1. With the word restored to `hidden`, the same command
  passed. The gate then ran inside `verify:gates` on the tree that landed.

### For a later run

- A new keep-off row is a decision, never a tidiness edit. Name the ruling or the unproven claim in the
  reason column, with its date, and cite where the ruling is recorded.
- Removing a row and switching the module on happen in one change, with the decision named in the
  commit message.
- This page is the plain-text notice the module system asks for: it lives outside the module that is
  switched off, so a keeper and the next agent can still read why the module is off.
- `binder-export` is not on this list, because no ruling took it off; it is a scope cut. The species
  and hub backup exports pass `includeBinders` from the module switch, so those archives hold no
  binder file and the saved line names none (defect BIND-2). The support-bundle data export does not
  pass that switch, so its archive can still hold binder files while `binder-export` is off.
