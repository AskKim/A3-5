SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# PER-CHAT-CLAIMS-1 — one claim file per chat — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

## PART 1 — FOR HUMANS

**Job:** `AskKim/staging` `plans/workorder-post-tag-structural-deferred.yaml`, row **PER-CHAT-CLAIMS-1**. Bea approved the plan on 2026-12-21 04:05 CST and allowed one small edit in `AskKim/staging` `claims/`.

**What changed.** On staging, a claim is one file per chat now, not one file per plan. Each chat writes only its own file and reads every claim file before it writes. On `AskKim/A3-5`, a small reader and check read those files, fail when two live files hold the same row, and print a claim past its own hold as takeable.

**Claim file shape.** A chat claim is `claims/<chat slug>.md`, where the slug is the `chat` field with runs outside letters and digits changed to `-`. Example: chat `freebuff/34633767ad918e1ce28feee4` writes `claims/freebuff-34633767ad918e1ce28feee4.md`:

```
who: buffy
chat: freebuff/34633767ad918e1ce28feee4
holder: work-chat
claimed: 2026-12-21T06:22:54Z
heartbeat: 2026-12-21T07:21:30Z
holds:
  - plan: workorder-after-tag-tidy.yaml
    row: ZOOM-REFLOW-200-400-1
```

`holder` is `work-chat` or `buffy`. Each `- plan:` block names a plan file in `plans/` and one row id, or `row: *` for the whole plan. A chat writes only its own file and never edits another chat's file.

**Both holds, unchanged.** A work-chat hold lasts **8 hours** after its `heartbeat`. A Buffy hold lasts **1 hour** after its `heartbeat`. When the heartbeat is at or past that limit, the claim is stale and takeable. Buffy may also force-take a row after checking that nobody is working it and that it needs to be taken (Kim's rule, 2026-12-19, recorded in `AskKim/buffy` `agent/per-assistant/dana/memory.md`). Neither limit was shortened or lengthened.

**Two chats on one row at once.** Each chat edits only its own file, so one write cannot overwrite the other. Two files can still appear at the same instant. The check then fails and names both files, and neither chat starts; one takes another row. This is a detected conflict, not a server-side lock.

**Staging edit.** `AskKim/staging` `claims/README.md` now states the per-chat rule, the file shape, both holds and the old plan-named files. The old shared file `claims/workorder-after-tag-tidy.yaml.md` was retired and deleted in the same small staging commit. Old plan-named claim files that are still open are read as whole-plan claims until their chat moves the claim to its own file.

**Check results (passing and failing cases).** The reader is `scripts/lib/stagingClaims.ts` and the check is `npm run verify:claims` (`scripts/verify-claims.ts`). It is not in `scripts/gates.json` because the claims live in another repository. Passing cases: two chats holding different rows; a claim still inside its own hold; a claim past its own hold (it passes and prints `TAKEABLE`); a stale file beside a live file on the same row (the stale one is takeable and does not fail). Failing cases: two live files for the same row, with the error naming both files; a per-chat file name that does not match its `chat`; a missing field, bad holder or invalid UTC time; two live holds on one plan when either is `row: *`; a missing claims folder. Test file: `scripts/lib/__tests__/stagingClaims.test.ts` (7 tests). Proof run with `npm run verify:claims -- --dir <fixture> --now <UTC stamp>`.

**Checks run.** `npx vitest run scripts/lib/__tests__/stagingClaims.test.ts`; `npx tsc --noEmit`; `npm run verify:gates`; `npm run verify:landing-tree`; `node prompts/preflight/uni/scripts/gen-preflight.mjs`; `npm run preflight:lint`; `npm run verify:wire`; `npm run verify:wire-index`; `npm run audit:docs -- --check`; `npm run verify:agent-doc-links`; `npm run verify:dual-audience`. No gate list, size ceiling, budget, `src/` app code, workflow, `release.yml`, `deploy-pages.yml`, master prompt, scorecard or `AskKim/Pedigree` change.

**Checks not run.** `verify:coverage` (CI-owned); browser walks (no keeper-visible UI change).

## PART 2 — FOR AI / DEVELOPERS

- **Constants:** `WORK_CHAT_HOLD_HOURS = 8`, `BUFFY_HOLD_HOURS = 1` in `scripts/lib/stagingClaims.ts`. Expiry is `heartbeat + hours`; live while `now < expires`, takeable at or after `expires`.
- **Per-chat file rules:** fields `who`, `chat`, `holder`, `claimed`, `heartbeat`, and `holds` list; file name must equal `${chat.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}.md`. Times must match `YYYY-MM-DDTHH:MM:SSZ`.
- **Legacy rule:** a file ending `.yaml.md` or `.yml.md` is read from `who`, `chat`, `claimed`, `heartbeat`; plan = file name minus `.md`, row = `*`, holder = `buffy` when `who` is `buffy`, else `work-chat`. `README.md` is skipped.
- **Conflict rule:** two live holds from different files conflict when `plan` matches and either `row` matches or one row is `*`. Stale holds never conflict and are printed as `[verify:claims] TAKEABLE — claims/<file>: <plan> row <row> held by <chat> (<holder>) passed its <N>-hour hold at <ISO>`.
- **CLI:** `npm run verify:claims` reads `--dir <folder>`, else `$STAGING_CLAIMS_DIR`, else `../staging/claims`; `--now <UTC>` fixes the clock. Exit 1 on any problem or missing folder, exit 0 otherwise. Never writes.
- **Files changed in A3-5:** `scripts/lib/stagingClaims.ts`, `scripts/verify-claims.ts`, `scripts/lib/__tests__/stagingClaims.test.ts`, `package.json` (`verify:claims`), `scripts/README.md` (non-gate count and table row), `docs/agent/rules/WORK_ORDER_PROTOCOL.md`, `docs/agent/rules/LANDING.md`, this state page, its rows in `docs/agent/README.md` and `docs/README.md`, its line in `docs/agent/LIVE_DOCS.txt`, and the `verify:claims` entry in `prompts/preflight/uni/manifest/preflight.manifest.json` `excludedGates` so `preflight:lint` knows it is run by hand.
- **Staging commit:** `AskKim/staging` `main`, commit message `docs(claims): one claim file per chat (PER-CHAT-CLAIMS-1)`; edits `claims/README.md` and deletes `claims/workorder-after-tag-tidy.yaml.md`.
- **No gate list, ceiling, budget, `src/` app code, `release.yml`, `deploy-pages.yml`, live deploy, master prompt, scorecard or `AskKim/Pedigree` change.**
