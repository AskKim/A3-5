# Edge-case data sets — the Free Pedigree Project

**Written 2026-12-12.** These are small, deliberate workspaces used to hunt for front-end breakage.
Each one is a normal JSON backup, so it can be re-imported at any time.

## PART 1 — FOR HUMANS

Each file is a whole barn, ready to open. In the app, go to **Import / Export**, choose
**Restore / Replace (.JSON / .ZIP)**, pick a file, read the Pre-Restore Inspector, then press
**Confirm & Replace Workspace Data**. The app saves a safety backup of the current barn first.

The files are tiny on purpose (3–5 KB each). Every one starts with `Edge` in the workspace name so a
restored barn is easy to spot. Replace the current barn when you test; do not merge these, because two
broken records that share an id would produce a confusing result.

| File | What is in it |
| --- | --- |
| `01-empty-herd.json` | A Rabbit species and no animals at all. |
| `02-one-animal.json` | One active doe and nothing else. |
| `03-breed-with-no-records.json` | Two animals of a breed with no breeding, weight or show record. |
| `04-litter-with-no-sire.json` | A kindled litter whose father was never recorded. |
| `05-weigh-in-before-birth.json` | A weigh-in dated before the animal was born. |
| `06-culled-in-breeding-pool.json` | A deceased, archived doe is the dam of an active pairing. |
| `07-duplicate-ear-tag.json` | Two active animals share the ear tag `EDGE-DUP`. |
| `08-deleted-parent.json` | A kit and a breeding point at parent ids that are not in the herd. |
| `09-import-one-field-short.json` | An animal with no sex or breed, and a breeding with no status or dam name. |

## PART 2 — FOR AI / DEVELOPERS

Shape: `exportWorkspaceBackupJson()` output — `format: "pedigree-backup"`, `_schemaVersion` 6, the
full snapshot section list, and a `workspaceSummary`. The files were generated from
`makeEmptySnapshot({...})` in `src/domain/__tests__/testFixtures.ts`, so every record carries the
domain's real field names; the generator script was thrown away, and the JSON is the artefact.

Ids are stable and readable (`doe-1`, `kit-1`, `breeding-1`) so a test can deep link straight at one:

- `/?route=herd&animalId=kit-1` opens the animal page from `02`, `04`, `05` and `09`.
- `06` and `08` reference ids that do not exist on purpose (`doe-gone`, `sire-that-was-deleted`).
- `09` deletes `sex`, `breed`, `status` and `damName`; the restore inspector reports "1 sex"
  integrity issue before anything is written, and the importer fills the gaps, so this file also
  checks that a short file is reported rather than half-restored.

Observed behaviour on 2026-12-12 (`e4e0b8c6` plus the fixes below):

- `04` showed "Edge Doe × · Kindled" before the fix; it now reads "Edge Doe × Unknown Sire".
- `05` and the weight form: the entry date now has `min` = the animal's birth date and `max` = today,
  so the early entry is refused by the form instead of saved.
- `07` surfaces both animals under "Records Need Attention" with their duplicate tag named.
- `08` renders "Unknown / Foundation" for the missing parents, with no console error.
- `01`–`03` render their empty states with no console error.

Keep each file this small. A data set that needs hundreds of records belongs in a test fixture, not
here.
