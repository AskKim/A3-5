SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Print a pedigree from a backup file, with no browser

## PART 1 — FOR HUMANS

You do not need to open the app to see an animal's family tree. One small script reads a backup file
from the folder and prints the tree in the terminal. It is a proof that the engine works on its own.

Do this, in the project folder, on a computer with Node installed:

1. Run `npm install` once. It takes a few minutes the first time.
2. Run `npm run pedigree:from-backup`.

That is the whole job. It prints a four-generation pedigree of one animal from the sample herd that
ships with the repo. The run itself took 196 ms, measured on the dev machine on 2026-12-14, so the
wait is the `npm install` and nothing else. Nothing opens a browser window.

To use your own herd instead, first make a backup in the app (**Import/Export** → **System Backup**
→ **Timestamped Full Backup (.JSON)**) and then hand the file to the script, adding an animal's name
if you want a different animal:

```bash
node --import tsx scripts/pedigree-from-backup.mjs ~/Downloads/my-backup.json "Copper Creek Firestorm"
```

`--import tsx` is the TypeScript loader the repo already has for its other scripts. You do not install
anything new for it. If you leave the file out, the sample herd in `scripts/fixtures/` is used. If you
leave the animal out, the script picks the animal with the most recorded ancestors in the four
generations and says which one it picked.

## PART 2 — FOR AI / DEVELOPERS

`scripts/pedigree-from-backup.mjs` reads bytes with `node:fs`, decodes them with
`parseWorkspaceBackupJsonWithStamp` (`src/domain/syncAndExports/parseBackup.ts`, re-exported from
`src/domain/syncAndExports.ts`, the same door the app's restore uses) and draws the tree with
`buildPedigreeSlots` (`src/domain/pedigreeCalculator/pedigreeSlotsAndSheet.ts`, re-exported from
`src/domain/pedigreeCalculator.ts`, the same walk the pedigree screen uses). It prints text and exits 0; a missing file, a file that is not a backup, or
an animal argument that matches no id, name or name fragment exits 1 with a plain sentence. A partial
name picks the first animal whose name contains it.

What it proves: a backup can be decoded and a pedigree computed with no page. What it does not prove:
that the whole engine is browser-free. The storage adapters, the bridge and the sync transports are not
on this path and are not exercised by it.

The script is not imported by `src/` and Vite never sees it, so it adds nothing to the bundle. The
fixture `scripts/fixtures/sample-herd.pedigree.json` is the app's own sample herd, written by
`exportWorkspaceBackupJson` and cut down to one Rabbit family within four generations (25 animals,
about 38 KB) so the diff stays small. Regenerate it from `buildFullPredefinedSampleSnapshot` if the
sample herd changes.
