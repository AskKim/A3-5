SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — red main after the Storage Stress fix: wire plain-text proof, 2026-12-15

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

The Deploy to GitHub Pages run `49458602019` on `main` at `5976bf302` failed at `Run domain unit tests`. The failing test was `src/components/__tests__/storageStressPage.edge.test.tsx:196`: it looked for `Bytes written by this run: 2.0 GiB.` after the page label had changed to `Bytes written by this run (includes rewrites): 2.0 GiB.`.

Commit `2afa92ca0` changed the page label and updated two tests, not one: `storageStressPage.edge.test.tsx:147` `Find the edge stops at the refusal > names the rows and the bytes at the refusal, keeps the rows, and Clear names them` and `storageStressPage.finish.test.tsx:86` `storage stress page when a run ends > leads with rows in seconds, adds rows per second, and labels the disk figure as an estimate`. It then missed the new cap test from `0b8959595`. The first tree carrying both changes was merge `7b0d26337`. The first red deploy run was `49456987216` on `c3eaee64c`; the red continued through `35811500d`, `5976bf302` and `cc52f53d7`.

The first failure is cleared in `cc52f53d7`, which carries the expected label in that test. But the same deploy run on `cc52` (`49459519459`, job `152252916006`) failed at another test: `src/domain/__tests__/agentWirePlainTextProof.test.ts:100:24`, with `AssertionError: expected null not to be null`.

The cause is the wire heading parser in the test. Commit `ed8b77495` added one `bo` entry dated `21:48` with the heading `bo (chat: c8c703f)`, which reached `main` in merge `cc52f53d7`. At that time `wire-append --chat` allowed a person to add a chat label, and `scripts/lib/teamWire.ts` reads that shape. The test accepted only a bare person name or `chats (chat: …)`, so the newest wire entry failed the proof. Earlier runs did not catch it because the test checks only the newest entry, and that entry was not newest before `cc52f53d7`.

The fix is test-only: `headingAuthor` now accepts a roster person with an optional chat label, while still rejecting a blank chat label, an unknown author and `chats` without a label. No assertion was removed or loosened, and `docs/agent/known-red-tests.json` was not changed.

## PART 2 — FOR AI / DEVELOPERS

### Failure evidence

- Original failing test on `5976bf302`, deploy run `49458602019`:
  `storageStressPage.edge.test.tsx > Find the edge stops at the tool cap > says the cap, not the phone, ended the run` —
  `TestingLibraryElementError: Unable to find an element with the text: /Bytes written by this run: 2\.0 GiB\./`.
  Local `bun run test` on that tip: `1 failed | 734 passed (735)` files, `1 failed | 7855 passed (7856)` tests.
- New failing test on `cc52f53d7`, deploy run `49459519459`, job `152252916006`:
  `agentWirePlainTextProof.test.ts:100:24` —
  `AssertionError: expected null not to be null`.

### Which side was wrong

- The Storage Stress page label is right: `Bytes written by this run (includes rewrites):` is the wording `2afa92ca0` added to explain write amplification. The cap test was stale, not the page.
- The wire entry `bo (chat: c8c703f)` was valid under the rule at `cc52f53d7`: a person's wire entry could carry `--chat`, as `WIRE_HOWTO.md` said (now `AskKim/buffy` `agent/team/WIRE_HOWTO.md` after `a1dc8c987`) and `wire-append` and `parseHeading` in `scripts/lib/teamWire.ts` implement. Commit `851061591` superseded that rule: a person's entry ends at their own name and carries no chat label, and the proof refuses it; `bo` re-signed without the suffix in `502b8211c`. The proof test's private parser was stale at `cc52f53d7`, not the wire.

### Fix

- `src/domain/__tests__/agentWirePlainTextProof.test.ts`: `headingAuthor` accepts a person's bare name or `name (chat: label)`; it still rejects `chats` without a label, a blank label, an unknown person and unknown appended text. The unit test adds those positive and negative cases.

### Checks

Run on the fix branch tip after the edit:

- `bun run test` — pass; full-suite totals were not recorded for that run; the wire entry records `targeted test 3 passed, verify:wire and verify:wire-index PASS`.
- `npx tsc --noEmit`
- `npm run verify:gates`
- `npm run build`

### Not touched

`prompts/master_system_prompt.md`, the scorecard, the deploy files, budgets, the keep-off list, `docs/agent/known-red-tests.json`, and the `AskKim/Pedigree` and `release` branches.
