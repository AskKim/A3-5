SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M8 A6 (`src/native/pedigreeBridge.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M8 A6 of `workorder-coverage-repo-sweep-3` is done with no source change. The new suite
`src/native/__tests__/pedigreeBridgeArms.test.ts` (22 tests) drives the real bridge with stand-ins
only at the web-platform edge and the native host object.

The row's three shapes are proved:

- **An absent bridge.** With no window, document, URL or `btoa`, an external link is refused, a
  browser download answers `Browser download APIs unavailable`, and an iOS export sends an empty
  base64 payload.
- **A bridge method that answers an error.** Android and iOS export, vault sync and control posts
  throw both an `Error` and a non-Error string; each returns the failure result and records the
  diagnostic with the message a keeper can read. A back handler that throws a string is recorded
  with its fallback message.
- **A capability the shell reports false.** The platform adapter keeps the base bridge's false
  capabilities on the web and its true ones when the base reports them, while a wrapped shell
  takes its own capabilities.

The suite also covers every other reachable dark arm: SharedArrayBuffer copy, legacy Android
fallback envelope, legacy receiver and origin refusal, container info fields and fallbacks,
reminders, native print payload, OAuth refusals, incoming file limits and unsubscribe, Android
listener without `addEventListener`, Web Share success, download failures, the diagnostic ring cap,
vault defaults, and the `subscribeOAuthRedirect` facade.

The file moved from 92.54/83.03/95.29/93.79 to 98.36/98.21/100.00/98.30. Nine defensive statements
and eight branch arms stay dark; all are recorded in `docs/agent/rules/COVERAGE.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M8 A6 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/m8-a6-pedigree-bridge` from fresh `origin/main` `6a1bcb85d`.
- **Changed files:** `src/native/__tests__/pedigreeBridgeArms.test.ts` (new, 22 tests), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/state/coverage-sweep-3-m8-a6-2026-12-18.md`, plus the wire append and rebuilt index. No source file changed.
- **Fixture shapes:** the real bridge is never mocked. Stand-ins are a fake `window`, `document` with and without a body, `URL` (working, throwing Error, throwing string, undefined), `navigator.share`, `File`, a missing `btoa`, a `SharedArrayBuffer`-backed `Uint8Array`, and Android/iOS host objects with spies that record, throw or invoke their listeners. `src/native/__tests__/pedigreeBridgeArms.test.ts` uses the real module singleton only for `subscribeOAuthRedirect`, then destroys it.
- **Proof command:** `npx vitest run src/native --coverage --coverage.include=src/native/pedigreeBridge.ts --coverage.reportOnFailure=true` (4 files, 70 tests before; 5 files, 92 tests after).
- **Measured pair:** statements 92.54 (509/550) to 98.36 (541/550), branches 83.03 (372/448) to 98.21 (440/448), functions 95.29 (81/85) to 100.00 (85/85), lines 93.79 (499/532) to 98.30 (523/532). The row's quoted 93.2/84.4/100 with 34 dark came from the whole tree; this focused `src/native` run started lower.
- **Remaining dark:** statements 428, 470, 673, 719, 911, 1105, 1113, 1131 and 1146, and branch arms 427, 469, 672, 718, 1096 (false), 1112, 1128 (false) and 1130. Each is a defensive null helper guard on a check `getPlatform()` already passed, the private `getIosHandler` null, the unreachable catch in `respondToNativeBack`, or the web fallthrough of the private `postControlEnvelope` that every public caller guards. All recorded in `docs/agent/rules/COVERAGE.md`.
- **Landing:** committed the row, tests and docs, merged fresh `origin/main`, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
