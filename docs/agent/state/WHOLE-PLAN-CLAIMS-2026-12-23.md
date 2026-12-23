SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WHOLE-PLAN-CLAIMS-1 — one claim covers one whole plan — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23

## PART 1 — FOR HUMANS

**Job:** `AskKim/staging` `plans/workorder-whole-plan-claims.yaml`, `WHOLE-PLAN-CLAIMS-1`. Claim on the wire for this chat: `claims/freebuff-433afd39c939afc75d328758.md` (Buffy, whole plan `workorder-whole-plan-claims.yaml`); this chat cannot push `AskKim/staging`.

**What changed.** A claim now covers one whole open plan, never one row. `npm run verify:claims` rejects a hold that does not use `row: *`, and two live claim files that name the same plan conflict and the check names both files. The rule in `docs/user-terms/WORK_ORDER_PROTOCOL.md` line 23, the claims reader, the check header, its tests, `scripts/README.md`, the wire and this page all say so. Claim hold lengths (8 hours for a work chat, 1 hour for Buffy), the claim file name shape, the plan schema, `AGENTS.md`, gates, caps, ceilings, boot locks, deploy files and app code are unchanged.

**New failure line.** A hold that names a row instead of the whole plan fails with `claims/<file>: hold 1 must use row: * — rows are not claimed one at a time`.

**Checks run.** `npx tsc --noEmit`; `npx vitest run scripts/lib/__tests__/stagingClaims.test.ts` (9 tests); `npm run verify:gates` (53 gates, including `verify:decisions`); `npm run verify:landing-tree`; `node prompts/preflight/uni/scripts/gen-preflight.mjs --check`; `npm run preflight:lint` — all PASS. `verify:coverage` (CI-owned) and browser walks (no keeper-visible UI change) were not run.

**Landed.** Commit `94494747e`, Merge Train merge `413756417` on `main` `0389607db` at 2026-12-23T03:28:42Z; queued at 2026-12-23T03:27:30Z, wait 72 s.

**Check results.** `scripts/lib/__tests__/stagingClaims.test.ts`: 9 tests pass. A scratch one-file whole-plan folder passes: `[verify:claims] PASS — read 1 claim file(s): 1 live hold(s), 0 takeable; no two live files hold the same plan.` Against a fresh `AskKim/staging` clone at `1b1ffe1` the check fails on one existing claim file, `claims/buffy-dana-weight-entry-show-1.md`, with three problems: missing `holder`, the file name does not match `chat: buffy thread`, and the row-only hold. A staging assistant should rewrite it as `claims/buffy-thread.md` with `holder: buffy` and `row: *` (or delete it when that plan lands).

**Staging `claims/README.md` replacement lines for the staging assistant (apply on the wire):**

- line 3: `A claim shows which plan a chat is working on now, so two chats do not do the same job. A claim is not a permission. It lives on `staging` so every platform that reads this pool can see it.`
- line 9: `- Before you write your file, read every claim file in `claims/` and check that no live claim file already holds the plan you want.`
- line 20: `    row: *`
- line 23: `- Put one `- plan:` block for each plan the chat holds, with `row: *`. Rows are never claimed one at a time; if a plan feels too big, write a child order.`
- line 29: `- A work-chat claim holds for 8 hours after its `heartbeat`. When the heartbeat is more than 8 hours old, the claim is stale and anyone may take that plan.`
- line 30: `- A Buffy claim holds for 1 hour after its `heartbeat`. When the heartbeat is more than 1 hour old, the claim is stale and anyone may take that plan.`
- line 31: `- Buffy may also force-take a plan after checking that nobody is working it and that it needs to be taken. Kim said so on 2026-12-19.`
- line 32: `- Check claims with `npm run verify:claims -- --dir <staging checkout>/claims` in `AskKim/A3-5`, or `npm run verify:claims` when staging is cloned beside A3-5. The check fails when two live files hold the same plan and names both files. It lists each claim past its own hold as takeable.`
- line 36: `- Everyone else leaves that plan alone.`
- line 37: `- When two live claim files name the same plan, both files are named by the check; neither chat starts, and one takes another plan.`
- line 38: `- Delete the claim when the plan lands. When the whole plan lands, move it to `plans/completed/`.`
- line 55: `Fetch `staging`, read all files in `claims/`, and look for the plan you chose. If no live claim holds it and it is in `plans/`, write your own chat claim file, push it, and start.`

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `AskKim/A3-5` `origin/main` `926e67704`. Branch `freebuff/433afd39c939afc75d328758`.
- **Protocol:** `docs/user-terms/WORK_ORDER_PROTOCOL.md` line 23 (one line, same line count; lines 19-21, 28 and 51-54 unchanged; line 25 unchanged; `AGENTS.md` untouched).
- **Reader:** `scripts/lib/stagingClaims.ts` header lines 3-30, `WHOLE_PLAN_ROW` comment line 40, non-whole-plan problem at line 189, `holdTarget` at lines 226-228, same-plan conflict at lines 257-264, summary at line 271. Hold lengths `WORK_CHAT_HOLD_HOURS = 8` and `BUFFY_HOLD_HOURS = 1` unchanged. Legacy plan-named files are still read as whole-plan holds.
- **Check:** `scripts/verify-claims.ts` header lines 6-11 say one plan and `row: *`. CLI behavior unchanged.
- **Tests:** `scripts/lib/__tests__/stagingClaims.test.ts` (9 tests): two chats on different whole plans pass; two live files on the same plan fail and name both; a row-only hold is rejected; two old row ids on the same plan across two live files are rejected; 8-hour work-chat hold; 1-hour Buffy hold; stale file stops conflicting; per-chat file name mismatch fails; legacy file reads as whole plan with Buffy at 1 hour.
- **Scripts README:** lines 24-28 and the `npm run verify:claims` row at line 167.
- **No gate, cap, ceiling, boot lock, deploy file, prompt, `AGENTS.md`, app code, workflow or `AskKim/Pedigree` change.**
