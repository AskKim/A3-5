# Edge-case data sets — the Free Pedigree Project

**Written 2026-12-12.** These are small, deliberate workspaces used to hunt for front-end breakage.
Each one is a normal JSON backup, so it can be re-imported at any time.

## PART 1 — FOR HUMANS

Each file is a whole barn, ready to open. In the app, go to **Import / Export**, choose
**Restore / Replace (.JSON / .ZIP)**, pick a file, read the Pre-Restore Inspector, then press
**Confirm & Replace Workspace Data**. The app saves a safety backup of the current barn first.

The files are small on purpose (3–100 KB each). Every one starts with `Edge` in the workspace name so
a restored barn is easy to spot. Replace the current barn when you test; do not merge these, because
two broken records that share an id would produce a confusing result.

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
| `10-six-generation-tree.json` | 127 animals in a complete six-generation tree, with a 57-character name, an accented name (`Élodie d’Orléans`), a `Ñandú`, a `Grace Ålborg`, and a pen on every animal. |
| `11-long-accented-names.json` | A pairing and two kits with accented names, a 68-character kit name, three pens, and a breeding record — the certificate and name-wrapping test. |

## PART 2 — FOR AI / DEVELOPERS

Shape: `exportWorkspaceBackupJson()` output — `format: "pedigree-backup"`, `_schemaVersion` 6, the
full snapshot section list, and a `workspaceSummary`. The files were generated from
`makeEmptySnapshot({...})` in `src/domain/__tests__/testFixtures.ts`, so every record carries the
domain's real field names; the generator script was thrown away, and the JSON is the artefact.

Ids are stable and readable (`doe-1`, `kit-1`, `breeding-1`, `sixgen-g4-07`, `acc-sire`) so a test can
deep link straight at one:

- `/?route=herd&animalId=kit-1` opens the animal page from `02`, `04`, `05` and `09`.
- `06` and `08` reference ids that do not exist on purpose (`doe-gone`, `sire-that-was-deleted`).
- `09` deletes `sex`, `breed`, `status` and `damName`; the restore inspector reports "1 sex"
  integrity issue before anything is written, and the importer fills the gaps, so this file also
  checks that a short file is reported rather than half-restored.
- `10` is the six-generation print test: 1 + 2 + 4 + 8 + 16 + 32 + 64 = 127 animals, every parent
  linked, so a pedigree at 6 generations must show all 126 ancestors on one page.
- `11` is the name test: `acc-kit-long` carries a 68-character accented name, and `acc-breeding`
  is the pairing the Breeding Certificate prints.

### What the 2026-12-12 round trip proved

Every file was restored through the UI, exported again through **Timestamped Full Backup (.JSON)**,
and compared record by record. The comparison covered animal id, name, tattoo, sex, sire, dam, pen
(`cageLocation`), birth date, weight, status, registration, breeder and owner; the breeding's sire,
dam, names, status, counts and dates; the pen list; and the workspace and breeder name.

- All 11 files: no animal lost, no animal added, no id renumbered, no parent link changed, no pen or
  date changed. The only differences are the defaults the importer fills where the file leaves a
  field out (`archived: false`, and in `09` the missing `sex`, `damName` and `status`).
- The 3,440-animal sample herd round-tripped with 0 changed fields across 3,440 animals, 33
  breedings, 150 pens, 44 care logs, 11 shows and 65 chores.
- Two defects were found and fixed this round: a replace restore lent the old workspace's breeder
  name to a backup that had none, and every PDF dropped accented letters (`Sébastien` printed
  `S bastien`). Both are fixed; `04` also had an invalid breeding status (`Kindled`), now `Born`.

### How the export was captured

The preview frame loses the browser's download file, so the export was read before the browser got
it: `URL.createObjectURL` was wrapped on the page, the app's own Blob was kept, and its bytes were
written to disk from the Playwright script. That is the exact file the app hands to the browser, not
a re-serialisation. The same method saved the PDFs, which were then read back with PyMuPDF for page
count, text and page images.

### What is still open

`docs/plans/workorder-pdf-output-gaps.yaml` carries the two PDF gaps this round found: the
certificate PDF is a plain text list rather than the designed certificate, and a 57-character name in
a 6th-generation cell is cut with `...`.

Keep each file this small. A data set that needs hundreds of records belongs in a test fixture, not
here.
