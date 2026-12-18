SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M8 A5 (`webFileActions.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M8 A5 of `workorder-coverage-repo-sweep-3` is done with no source change. The row named three
shapes: a download the host refuses, a file name that must be sanitised, and a share sheet the host
does not have. All three are proved in the new `webFileActionsRefusals.test.ts`. The suite also
closes the remaining reachable dark arms in the module: the iOS share paths and their mime
fallbacks, a reused `File` object, native save and share refusal messages, a host with no OPFS
streaming, an oversized non-Error share refusal, a Mac with no touch points, a hook-configured iOS
host with no `navigator`, a subarray copied into a plain blob, and a throwing `execCommand`. The
file moved from 97.80/91.81/97.22/97.70 to 99.63/100.00/97.22/99.61. One statement and its
anonymous function stay dark at line 65: the noop bridge's `exportOrShareBinary`, which no code
path can call.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M8 A5 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/m8-a5-web-file-actions` from fresh `origin/main` `f8ace68eb`.
- **Changed files:** `src/utils/__tests__/webFileActionsRefusals.test.ts` (new, 16 tests; no source file changed), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/README.md`, `docs/agent/README.md`, this state page, plus the wire append and generated wire index.
- **Dark arms reached:** statements 138, 190-192 and 454; branch arms at 91, 135, 182, 266, 268, 311 (fallback arm), 367, 386, 389, 453, 454, 476, 506, 532, 551 and 568.
- **Fixture shapes:** a refusing `URL.createObjectURL`, a throwing anchor click and a click that detaches the anchor; OPFS hooks that record the sanitised extension; a host with no `navigator.share`/`canShare`; iOS standalone runtime hooks with an empty-type `Blob` and an existing named `File`; a native bridge that answers with and without an error message; OPFS streaming unsupported with a charset mime; a 50 MiB+1 share refused by a plain object named `NotAllowedError`; a Mac user agent with zero touch points; runtime hooks with `navigator` stubbed out; a throwing `document.execCommand`.
- **Proof command:** `npx vitest run src/utils/__tests__ --coverage --coverage.include=src/utils/webFileActions.ts --coverage.reportOnFailure=true` (19 files, 206 tests before; 20 files, 222 tests after, all passing).
- **Measured pair:** statements 97.80 (267/273) to 99.63 (272/273), branches 91.81 (213/232) to 100.00 (232/232), functions 97.22 (35/36) unchanged, lines 97.70 (255/261) to 99.61 (260/261).
- **Remaining dark:** statement 65 and its anonymous function (the default `exportOrShareBinary` on `NOOP_WEB_EXPORT_BRIDGE`), recorded in `docs/agent/rules/COVERAGE.md` because the bridge's `isNativeWrapper` is always false and the bridge is not exported.
- **Checks:** `npx tsc --noEmit` passed; focused coverage run passed.
- **Landing:** committed on the row branch and queued through the Merge Train; no AskKim/Pedigree push and no live deploy.
