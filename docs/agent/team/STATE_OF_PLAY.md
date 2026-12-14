# A3-5 — State of play

## PART 1 — FOR HUMANS

As of 2026-12-13, the five fixes that blocked the V3 tag are almost down. Four have landed. The last one is being landed now.

A freeze is on until they are all in: no new work, no new checks, no budget changes.

After that comes a short queue of pull requests that are already written and reviewed. Docs land last, because three of them share generated files.

Three things nobody has checked yet: the delete dialog on screen, the certificate screens, and the photo limits on a weak phone.

## The V3 gate, and the scope change Kim made on 2026-12-14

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
  [`docs/plans/workorder-mvp-transfer-importers-and-photos.yaml`](../../plans/workorder-mvp-transfer-importers-and-photos.yaml)
  waited for `0.1.0-alpha.3`, and `ROADMAP.md` and `docs/ALPHA_TO_BETA_SPEC.md` put the Alpha Preview
  Import at V5-V6. Both now read post-V3 and pre-V4.
- **The keeper build.** `evans-importer` is `hidden` in `src/app/moduleHiderIds.ts`, because at V3 the
  keeper build must not offer an import we cannot prove. Its reader, its tests and its sample stay in
  the tree. D1 of [`FIRST_TEN_MINUTES_WALK.md`](../FIRST_TEN_MINUTES_WALK.md) (the Evans chart has no
  importer in this build) is true again on purpose, and it is not a regression.

No Evans or Everbreed import is claimed to work until a real export file from that service has been
run through it. The sample files under `docs/fixtures/import-samples/` are ours, not a keeper's real
export, so they cannot carry that claim.

### What a real export needs

| Export | What it must be | Who can supply it | State |
| --- | --- | --- | --- |
| Evans | One real export from Evans Software: the `.HTM` pedigree chart bundle for a whole herd, with records and photos where the service gives them. | A keeper who runs Evans Software. Nobody is named yet; Kim or Bea must name them. | Not received. The Evans importer stays marked unproven. |
| Everbreed / Hutch | One real export from Everbreed (the same platform was called Hutch): the full bundle, with records and photos where the service gives them. | A current Everbreed keeper. Nobody is named yet; the first ask is the two friends waiting to dogfood, if they keep their herd there. Otherwise Kim or Bea must name one. | Not received. The Everbreed importer stays marked unproven. |

The two samples under `docs/fixtures/import-samples/` (`evans-copper-cp-1.htm`,
`everbreed-rabbits.csv`) are ours. They prove the readers parse a shape we wrote. They prove nothing
about a keeper's real export. Do not copy one in and call it real.

Until a real file arrives, both importers stay marked unproven, and the tree says so: no release note,
plan, screen sentence or report may claim either import works.

## PART 2 — FOR AI / DEVELOPERS

`main` tip is `ee8331ab6`. On that tip the suite is 6,973 tests: 6,970 passed, 3 skipped, 0 failed, across 617 test files plus 1 skipped. `docs/agent/known-red-tests.json` holds `"tests": []` and stays empty.

Landing order, one at a time, each proven by the new tip:

- The five V3 blockers: `#38`, `#35`, `#36` and `#33` are landed. `#34` is in hand.

- Then `#32`, `#27`, `#31`, `#30`, `#26`.

- `#26`, `#30` and `#31` land last because they share generated renders.

- `handoff-v4-package-shell-and-gate-split` and `handoff-v4-boot-lock-shims-and-cutover` are unclaimed again as of 2026-12-14.

A red test now blocks a landing. The only way past it is an owner-applied `allow-red-tests` label, which records the red tests by name.

The dev site is `askkim.github.io/A3-5/`. Dev builds are no-index; the live build stays indexable.

The V3 gate and the Evans/Everbreed scope change are recorded above, in the section titled "The V3 gate, and the scope change Kim made on 2026-12-14". That section is the one place the gate, the plain sentence and the needs list live.

Not verified: the delete-in-use dialog and the certificate screens on a real screen, and the tier limits against a real 25 percent-image workspace. Kim's installed app is behind the repo, so her screen cannot prove a fix.

An assistant on another account cannot open another assistant's folder or chats. This folder is the shared record instead.

The branch `freebuff/3bd52159473ec2ed6d199d8f` carries 31 unlanded commits from other chats, and nobody claims them, so do not land that branch whole: a bulk landing would put code on `main` that no one has read. It is left in place as a record, not as a landing.
