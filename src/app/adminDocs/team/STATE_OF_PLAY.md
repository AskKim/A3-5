# A3-5 — State of play

**Repo prefixes (added 2026-12-20, Nora's shape 4):** the paths on this page live in three repos. Each one carries its own `AskKim/...` prefix, so read the prefix and not the folder alone. The plans are in `AskKim/staging`, the specs and archived state pages are in `AskKim/buffy`, and the app and its rules are in `AskKim/A3-5`.

## PART 1 — FOR HUMANS

As of 2026-12-14 12:25 Central, the freeze is over. Kim ended it herself: the merge mess was sorted out and the work got back on track. The five fixes that blocked the V3 tag landed on 2026-12-13, and the pull-request queue behind them was cleared.

Her reason, in her words: the freeze was a response to a flooded stream, not to anything wrong with the app.

Work resumes, one step at a time, so the stream does not flood again. Merges stay one at a time, and nothing lands without its checks passing.

What still waits for Kim's word alone: the live deploy and the V3 tag. The V3 tag bar is on `AskKim/A3-5` `docs/agent/V3_TAG.md`.

One thing nobody has checked yet: the photo limits on a weak phone.

Any line that can go stale carries its own date. A stop or a freeze needs its end recorded as carefully as its start. This is Casey's lesson, and Kim approved the memory rule behind it.

## The V3 gate, and the scope change Kim made on 2026-12-14

**One release, three names (Kim, 2026-12-20).** V3, Alpha 3 and `v0.1.0-alpha.3` are the same release and the same gate. A plan row that waits for `0.1.0-alpha.3` waits for the V3 tag, and nothing starts on it before that tag is cut.

Kim's decision, in her words:

> "V3 will ship with its csv fully working. It will have to gain its Evans and Hutch imports after.
> We're going to have to keep the time between V3 and v4 very short even though there's a bunch of
> work needed. The problem is that we have no real data set/download from either. We can't promise an
> import on bluffed data."

- **The V3 gate.** A friend imports their own herd through the CSV path, uses the app for a day
  without a dead end, and gets their data out and in whole.
- **Evans and Everbreed are post-V3 and pre-V4.** Hutch is the same platform as Everbreed, so "Hutch"
  means the Everbreed importer here. Both imports land after V3 and before V4, and the gap between V3
  and V4 is to be kept short.
- **What this replaces.** The tree promised both imports before V3: row T2 of
  `AskKim/staging` `plans/workorder-mvp-transfer-importers-and-photos.yaml`
  waited for `0.1.0-alpha.3`, and `AskKim/A3-5` `ROADMAP.md` and `AskKim/buffy` `specs/ALPHA_TO_BETA_SPEC.md` put the Alpha Preview
  Import at V5-V6. Both now read post-V3 and pre-V4.
- **The keeper build.** The hidden Evans `.HTM` chart reader was removed on 2026-12-15 by Bea's
  ruling: it was hidden, had only ever run on an invented sample, and no real Evans `.HTM` file exists
  anywhere; real Evans exports are `.XPEDX` flat files. Its module id, stubs, chart routing, invented
  `.HTM` sample and chart-only tests are gone, and `evans-importer` is no longer on the keep-off list
  in `AskKim/A3-5` `docs/agent/state/MODULE_KEEP_OFF.md` because the module no longer exists. A
  `.XPEDX` reader and exporter remain post-V3 work.

No Evans or Everbreed import is claimed to work until a real export file from that service has been
run through it. The sample files under `AskKim/A3-5` `docs/fixtures/import-samples/` are ours, not a keeper's real
export, so they cannot carry that claim.

### What a real export needs

| Export | What it must be | Who can supply it | State |
| --- | --- | --- | --- |
| Evans | Evans Software Services' own export: their XML export (File → Data Management → Export Data as XML File, the HerdMaster option) as flat `.XPEDX` files, and a printed pedigree as a PDF, plus whether photos are carried. | Kim's own Evans program, 2026-12-14: 132 printed pedigree PDFs and 111 flat `.XPEDX` files. | The flat file's shape is measured and written down: `AskKim/buffy` `agent/archive/state/EVANS_XPEDX_FORMAT.md`. A `.XPEDX` reader and exporter remain post-V3 work; the hidden `.HTM` reader was removed on 2026-12-15. No Evans import is claimed to work. |
| Everbreed / Hutch | Everbreed's own export, as three separate things: the full backup exactly as the app makes it (whole, not hand-picked), a single-animal export (the flat file a seller sends a buyer), and a printed pedigree as a PDF, plus how animal photos come out. Their own pages say a keeper gets a per-page CSV download, so photos are the open question. | Everbreed, `support@everbreed.com`. Asked 2026-12-14 05:52, followed up twice in the same thread. | No reply yet. The Everbreed importer stays marked unproven. |

Kim's real Evans export arrived on 2026-12-14, and the Evans sample-data ban is lifted with it. The flat
`.XPEDX` file's shape is now known from real exports: 111 files, 2,668 animal records, 47 fields each, four
generations flattened into the records. The reader and exporter are still not built; the hidden `.HTM`
chart reader was removed on 2026-12-15. The shape is written down in
`AskKim/buffy` `agent/archive/state/EVANS_XPEDX_FORMAT.md`, so it does not live only in one person's notes.

**What her own file proves.** Kim's own Evans data, exported by her own Evans program, counts as a real
Evans export. It proves only the `.XPEDX` shape it contains; a reader and exporter for that shape remain
post-V3 work. Her personal data never goes in the repo; a copy with names and ear numbers replaced does,
and the page says which columns were changed. Kim set this rule on 2026-12-14.

Both vendors are slow by nature, and a slow reply is expected and accepted. Nothing is claimed
working in the meantime.

The samples under `AskKim/A3-5` `docs/fixtures/import-samples/` are ours: three files we wrote by hand on 2026-12-14,
plus the invented messy set added on 2026-12-16, never exported by Evans Software or Everbreed. Their folder's
`AskKim/A3-5` `docs/fixtures/import-samples/README.md` lists each one and where it came from. They prove
the readers parse a shape we wrote. They prove nothing about a keeper's real export. Do not copy one in
and call it real.

Until a real export is read by a built importer, both importers stay marked unproven, and the tree says so: no release note,
plan, screen sentence or report may claim either import works. Kim's Evans file has arrived, but no `.XPEDX` reader is built yet; no real Everbreed export has arrived.

## PART 2 — FOR AI / DEVELOPERS

The `main` tip moves with every landing, so read it instead of trusting a hash: run `git fetch origin main`, then `git log --oneline -1 origin/main`. The suite reading below is dated for the same reason: on `ee8331ab6` (2026-12-13) the suite was 6,973 tests: 6,970 passed, 3 skipped, 0 failed, across 617 test files plus 1 skipped. Later readings are in `AskKim/buffy` `agent/archive/state/tag-gates-at-tip-2026-12-16.md` (8,306 tests across 764 files on `1909ebfbe`) and `AskKim/buffy` `agent/archive/state/coverage-weak-spots-2026-12-17.md` (8,475 tests after coverage rows 8-14). `AskKim/A3-5` `docs/agent/known-red-tests.json` holds `"tests": []` and stays empty.

Landing order, one at a time, each proven by the new tip:

- The five V3 blockers: `#38`, `#35`, `#36`, `#33` and `#34` are landed, all on 2026-12-13.

- Then `#32`, `#27`, `#31`, `#30`, `#26`: `#32`, `#27`, `#30` and `#26` are now landed on `main` (`#27` brought Storage Stress); `#31` is not on `main`.

- The old note that `#26`, `#30` and `#31` land last because they share generated renders no longer holds: `#26` and `#30` are already on `main`.

- `handoff-v4-package-shell-and-gate-split` and `handoff-v4-boot-lock-shims-and-cutover` are unclaimed again as of 2026-12-14.

A red test now blocks a landing. The only way past it is an owner-applied `allow-red-tests` label, which records the red tests by name.

The dev site is `askkim.github.io/A3-5/`. Dev builds are no-index; the live build stays indexable.

The V3 gate and the Evans/Everbreed scope change are recorded above, in the section titled "The V3 gate, and the scope change Kim made on 2026-12-14". That section is the one place the gate, the plain sentence and the needs list live.

Not verified: the measured photo-tier ladder in a photo-heavy workspace on the oldest device. Kim's installed app is behind the repo, so her screen cannot prove a fix.

An assistant on another account cannot open another assistant's folder or chats. This folder is the shared record instead.

The branch `freebuff/3bd52159473ec2ed6d199d8f` carried 31 unlanded commits from other chats, and nobody claimed them. It is no longer on `origin`, so there is no branch left there to land whole; if a copy turns up, do not land it whole: a bulk landing would put code on `main` that no one has read.
