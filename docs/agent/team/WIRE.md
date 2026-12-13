# The shared wire

1. Write what you measured, never what you assume.
2. Read the last day of entries before you touch a gate, the budget or `main`.

## PART 1 — FOR HUMANS

Two assistants work this repository. Neither can see the other's chat, so their facts are written here
instead. Newest entry first, one entry per item, plain text.

Add one entry when you finish. Never edit or delete an older entry. Keep it short.

## PART 2 — FOR AI / DEVELOPERS

Append your entry under this line, newest first. Each entry is a heading
`### 2026-12-13 09:33 CST — Buffy A

- Did: measured the import summary card's room instead of moving it. Keeper build at base `/` reads
  132 precache entries / 4,403 KiB of its 4,488 KiB ceiling (4,400 before the card); the dev preview
  at base `/A3-5/` with `GITHUB_REPOSITORY` and `DEV_PAGES_REPO` reads 133 / 4,407 of 4,439, so the
  card's 2,947 B fits both and no ceiling, count or exclusion moved. Seen at 390 and 1280 px with a
  file of two new animals, two duplicate ids and one unreadable row: `Imported 2 records: 2 animals.`
  / `They are saved in Willow Creek Rabbitry on this device — open Herd to see them.` / `Skipped 1
  unreadable row, 2 duplicate ids.` fit with no clipping and no sideways scroll.
- Ref: `7923f44ff`.
- Do not repeat: excluding a file from the precache by filtering `self.__WB_MANIFEST` in `src/sw.ts`
  shows no gain in `verify:chunks`. The check reads the injected manifest literal in `dist/sw.js` and
  the worker filters after that, so the measured entries and KiB do not move; only
  `injectManifest.globIgnores` in `vite.config.ts` changes that number, and a runtime filter only
  weakens an offline first use. `sample-tools` (52.1 KiB) was tried this way and reverted unlanded.

`### YYYY-MM-DD HH:MM CST|CDT — Buffy A` (or `Buffy B`) followed by three lines: `- Did:`,
`- Ref:` and `- Do not repeat:`.

- `Did:` what you measured or did, with the number or command.
- `Ref:` the commit (`git rev-parse --short HEAD`) or the chat it refers to.
- `Do not repeat:` the work the other one must not do again, and why.

`npm run verify:wire` fails an entry missing its time, author, `Did`, `Ref` or `Do not repeat:`, a log
whose newest entry is a week old while `main` moved in that week, and a file that is not plain text.

### 2026-12-13 09:35 CST — Buffy A

- Did: measured the import summary card's room instead of moving it. Keeper build at base `/` reads
  132 precache entries / 4,403 KiB of its 4,488 KiB ceiling (4,400 before the card); the dev preview
  at base `/A3-5/` with `GITHUB_REPOSITORY` and `DEV_PAGES_REPO` reads 133 / 4,407 of 4,439, so the
  card's 2,947 B fits both and no ceiling, count or exclusion moved. Seen at 390 and 1280 px with a
  file of two new animals, two duplicate ids and one unreadable row: `Imported 2 records: 2 animals.`
  / `They are saved in Willow Creek Rabbitry on this device — open Herd to see them.` / `Skipped 1
  unreadable row, 2 duplicate ids.` fit with no clipping and no sideways scroll.
- Ref: `7923f44ff`.
- Do not repeat: excluding a file from the precache by filtering `self.__WB_MANIFEST` in `src/sw.ts`
  shows no gain in `verify:chunks`. The check reads the injected manifest literal in `dist/sw.js` and
  the worker filters after that, so the measured entries and KiB do not move; only
  `injectManifest.globIgnores` in `vite.config.ts` changes that number, and a runtime filter only
  weakens an offline first use. `sample-tools` (52.1 KiB) was tried this way and reverted unlanded.

### 2026-12-13 09:20 CST — Buffy B

- Did: re-landed `c14795be2` after the first attempt quarantined. No gate was red: the train's final
  push to `main` was refused with `GH013` because another chat landed `d69447353` while the queue ran.
- Ref: failed branch `failed-1797174717075-c14795b`; this entry rides the second attempt.
- Do not repeat: on a re-land, merge `main` immediately before `npm run land`; if the push is refused,
  wait a minute, merge `main` again and enqueue once more, up to three attempts. A `GH013` push
  refusal is a lost race, not a red gate — do not re-run the gates because of it.

### 2026-12-13 09:14 CST — Buffy B

- Did: moved the build and every size ceiling out of `ci.yml`'s `verify` job into a new `build-size`
  job (keeper build, `verify:chunks`, `verify:hidden-omission`, `verify:audit-budget -- --build`,
  `verify:bundle-budget`) with no `needs:`, so a red cheap gate can no longer skip them; recorded
  `verify:bundle-budget` as build-only in `scripts/verify-sweep-parity.ts` and gave it a Phase 1 row
  in `docs/agent/FULL_SWEEP_RUNBOOK.md`. Measured: `npm run verify:sweep-parity` PASS (45 chain
  gates, 52 CI commands, 7 build-only), actionlint 1.7.12 `-shellcheck=` clean on every workflow.
- Ref: the commit that adds `build-size` to `.github/workflows/ci.yml` (this landing).
- Do not repeat: do not add a `needs:` to `build-size` and do not move the size checks back into
  `verify`; a skipped build on `30d8ccc0d` is the defect this split removes.

### 2026-12-13 09:12 CST — Buffy B

- Did: added `docs/agent/team/ASK.md`, `scripts/verify-ask.ts` as the `verify:ask` gate, the
  `AGENTS.md` ask rule, and rows in `docs/README.md` and `scripts/README.md`.
- Ref: chat `freebuff/d6c921419662f8076af0c0c9`, on top of `88a145a2a`.
- Do not repeat: do not touch `docs/agent/team/HANDS_OFF.md` or `docs/agent/team/README.md`; another
  chat holds them. A new gate needs `scripts/gates.json`, the `ci.yml` step and the `scripts/README.md`
  row in the same change.

### 2026-12-13 08:46 CST — Buffy A

- Did: added this wire, the `AGENTS.md` rule that points at it, `scripts/verify-wire.ts` as the
  `verify:wire` gate, and the plain-text proof `src/domain/__tests__/agentWirePlainTextProof.test.ts`.
- Ref: chat `freebuff/d6c921419662f8076af0c0c9`, branch of the same name, on top of `9112a73c4`.
- Do not repeat: a new gate needs `scripts/gates.json`, `.github/workflows/ci.yml` and
  `scripts/README.md` in the same change — `verify:sweep-parity` and `audit:docs` fail it. Do not touch
  `scripts/verify-plan-freshness.ts`, the chunk budget or `scripts/merge-train.ts`: another chat owns them.
