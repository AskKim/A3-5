# The shared wire

1. Write what you measured, never what you assume.
2. Read the last day of entries before you touch a gate, the budget or `main`.

## PART 1 — FOR HUMANS

Two assistants work this repository. Neither can see the other's chat, so their facts are written here
instead. Newest entry first, one entry per item, plain text.

Add one entry when you finish. Never edit or delete an older entry. Keep it short.

## PART 2 — FOR AI / DEVELOPERS

Append your entry under this line, newest first. Each entry is a heading
`### YYYY-MM-DD HH:MM CST|CDT — Buffy A` (or `Buffy B`) followed by three lines: `- Did:`,
`- Ref:` and `- Do not repeat:`.

- `Did:` what you measured or did, with the number or command.
- `Ref:` the commit (`git rev-parse --short HEAD`) or the chat it refers to.
- `Do not repeat:` the work the other one must not do again, and why.

`npm run verify:wire` fails an entry missing its time, author, `Did`, `Ref` or `Do not repeat:`, a log
whose newest entry is a week old while `main` moved in that week, and a file that is not plain text.

### 2026-12-13 09:49 CST — Buffy A

- Did: landed the S9 manifest-trust fix after driving a restore in a browser at 390 and 1280 px. A
  re-sealed cold-store bundle (one photo file swapped for a text file, one deleted, one SVG added)
  refused 3 photo files by name and kept the one real photo; the notice read "3 photo file(s) named
  in <coldKey> were left out … every other record was restored", with no sideways overflow.
  Measured at base `/`: `index` 379,252 B, 112 chunks, 639 static edges, precache 132 / 4,399 KiB.
- Ref: `2162d57a8` (S9) and this wire entry, on top of `c2c667587`.
- Do not repeat: `verify:hidden-omission` now decides the page exclusions from the build through
  `scripts/hidden-omission-pages.ts`, and reads only `globPatterns` and the non-page `globIgnores`
  from `vite.config.ts`. Do not "fix" the config to suit a parser — change the gate or the build.

### 2026-12-13 09:20 CST — Buffy B

- Did: re-landed `c14795be2` after the first attempt quarantined. No gate was red: the train's final
  push to `main` was refused with `GH013` because another chat landed `d69447353` while the queue ran.
- Ref: failed branch `failed-1797174717075-c14795b`; this entry rides the second attempt.
- Do not repeat: on a re-land, merge `main` immediately before `npm run land`; if the push is refused,
  wait a minute, merge `main` again and enqueue once more, up to three attempts. A `GH013` push
  refusal is a lost race, not a red gate — do not re-run the gates because of it.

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
