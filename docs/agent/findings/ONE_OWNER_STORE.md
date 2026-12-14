SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The one-owner store at 20,000 rows

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

The saved database has one owner: one module reads the saved image and one module writes it
(`src/storage/databaseStore.ts`), so two screens cannot write over each other. This page records how
that store behaves when the workspace is very large — the question a herd of 20,000 rows asks.

The reading below was taken by hand on the preview build `0477536f`, built 23:20, in a clean browser
profile. The page keeps no name against it: `docs/agent/V3_TAG.md` credits Bo and the note that asked
for this page called it the owner's own measurement, so the two records disagree and neither is
repeated here as settled.

| What she did | What the screen said |
| --- | --- |
| Detonate, the whole fake set in one press | 23,501 rows written in 9.0 s, heap 392 MB |
| Opened the dashboard on that workspace | 26,973 rows in 1 second |
| Switched species | about 1.2 s |
| Opened the herd list | `17 of 20000` |

The reopened workspace held more rows than the run wrote (26,973 against 23,501), so it also held rows
that were there before the run.

Before the rebuild, the same payload froze the main thread: a script probe got no answer at 45 s, and
no answer 45 s after that. After the rebuild the app answers, and every screen above opens.

**These are desktop numbers.** One desktop browser, one fast machine, one clean profile, one run. A
phone holds the same work with less memory, a slower disk and an hour of use behind it, and nothing on
this page is that reading. Read the table as "the store is not the wall any more", not as "a phone
will do this in 9 seconds".

## PART 2 — FOR AI / DEVELOPERS

### The record

- **Build:** the preview build stamped `0477536f`, built 23:20, opened in a clean browser profile.
- **Base:** `/A3-5/`, the dev preview direction (`npm run dev`). It is the only build that carries the
  Admin screens, so it is the only one where Storage Stress can be opened at all.
- **Browser:** a desktop browser on the Chromium engine. The browser's name and version were not
  written down beside the reading; a repeat run should record both.
- **Command:** these four figures come from the page, not from a script. The sequence is `npm run dev`,
  then Settings → Admin → Storage Stress → Detonate, then the dashboard, the species switch and the
  herd list. No `npm run` prints them, so this figure has no row in
  `docs/agent/rules/MEASURING.md`; the row is owed by whoever scripts it.

### What each figure is

- **23,501 rows in 9.0 s** — the Detonate run's own counter and its own elapsed clock, read when the
  run finished. The rows are the whole fake set, written through the store's one passthrough to the
  open adapter; the page never opens a second database connection.
- **heap 392 MB** — the browser's JavaScript heap at the end of that run. It is a browser heap, not a
  device reading, and it is the number that matters here because the earlier freeze was the main
  thread, not storage.
- **26,973 rows in 1 second** — the dashboard's own reading of the workspace it just opened after the
  run.
- **`17 of 20000`** — kept exactly as she wrote it. What that line counts was not recorded with the
  reading, so this page does not gloss it.
- **about 1.2 s** — the species switch on the same workspace.

### What this proves, and what it does not

- **Proves:** a 20,000-row workspace writes in seconds and reopens in about a second on a desktop
  browser, and the freeze that came before the rebuild is gone. The write path is the store's single
  owner, so this is a reading of the store, not of one screen.
- **Does not prove:** a phone, a low-memory browser, a long session, or a second run. It is one
  measurement, quoted as taken, not a median. A phone reading needs the Android build on a handset
  with the same workspace, and that measurement has not been made.
