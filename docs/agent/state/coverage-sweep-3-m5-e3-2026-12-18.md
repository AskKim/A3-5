SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — coverage sweep 3, row M5 E3 (`browserRuntimeSurfaces.ts`)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Row M5 E3 of `workorder-coverage-repo-sweep-3` is done with no source change. The row said every
surface was probed as present and asked for the absent answer. This file has no per-surface probe:
each surface is a static profile in `BROWSER_RUNTIME_SURFACES`. The real dark arms were the browser
identity and surface-resolution branches the suite never drove.

The existing runtime-surface suite `src/engine/__tests__/deviceCapabilityProfile.test.ts` grew from
272 to 279 tests. It now covers every client-hint platform and its touch-point split, iPad and
ChromeOS user agents, an empty user agent with no touch points, Samsung Internet, Edge and Opera
tokens, hinted Brave, Opera and Samsung brands (including an unreadable hint version), CriOS outside
iOS, an iOS browser with no Safari shell, the unknown-brand engine fallbacks, a version read from
client hints, every surface id including the installed Android APK and other-Chromium Android, the
full capability object of all 14 surfaces, the report status, install and recommendation for all 14
surfaces, and the file-share limit omitted when sharing is supported.

Measured with the focused engine suite: statements 88.5% (177/200) → 99.5% (199/200), branches
79.77% (209/262) → 98.47% (258/262), functions 85% (17/20) → 95% (19/20), lines 97.35% (147/151) →
99.33% (150/151). One statement and four branch arms stay dark and are recorded with their reasons
in `docs/agent/rules/COVERAGE.md`; no fake test claims them.

## PART 2 — FOR AI / DEVELOPERS

- **Plan row:** `workorder-coverage-repo-sweep-3` M5 E3 in `docs/plans/workorder-coverage-repo-sweep-3.yaml`, now `[DONE]`, done 2026-12-18.
- **Branch:** `freebuff/763dfdbab3a60b77b65bcdc3` from fresh `origin/main` `35d6910c9`.
- **Changed files:** `src/engine/__tests__/deviceCapabilityProfile.test.ts` (272 kept, 7 added, 279 total; no source file changed), `docs/plans/workorder-coverage-repo-sweep-3.yaml`, `docs/agent/rules/COVERAGE.md`, `docs/README.md`, `docs/agent/README.md`, this state page, plus the wire append.
- **Dark arms reached:** platform hints 179-185; iPad and ChromeOS UA 187, 190; brand tokens 212-214, 219, 221-222, 235, 233; hinted brand version 305, 309; engine fallbacks 264, 269, 279-284, 378, 380, 382; surface resolution 340, 342-343, 346; report 871 and the capability objects for all 14 surfaces.
- **Fixture shapes:** `brandPlatform` hints with touch points 0, 1 and 5; `userAgent: ''` with `maxTouchPoints` omitted; Samsung Internet, Edge, Opera, CriOS and bare-iOS user agents; `brandHints` for Brave, Opera, Microsoft Edge and Samsung Internet (numeric and `beta` versions); Mac AppleWebKit, Gecko and Chromium user agents with no brand token; iPadOS desktop UA without `Version/`; direct `resolveBrowserRuntimeSurfaceId` calls for all 14 ids; one report per surface.
- **Proof command:** `npx vitest run src/engine/__tests__ --coverage --coverage.include=src/engine/primitives/browserRuntimeSurfaces.ts --coverage.reportOnFailure=true` (14 files, 279 tests passed).
- **Measured pair:** statements 88.5 (177/200) to 99.5 (199/200), branches 79.77 (209/262) to 98.47 (258/262), functions 85 (17/20) to 95 (19/20), lines 97.35 (147/151) to 99.33 (150/151).
- **Remaining dark:** statement 924 and its anonymous callback; branch arms 326, 855, 923. All are recorded in `docs/agent/rules/COVERAGE.md` with the reason each is unreachable through an honest fixture.
- **Checks:** `npx tsc --noEmit`, `npm run plans:sync`, `npm run verify:plans`, `npm run preflight:lint`, `node prompts/preflight/uni/scripts/gen-preflight.mjs`, `npm run verify:landing-tree`, `npm run verify:wire-index`, `npm run verify:agent-doc-links`, `npm run verify:rule-duplication`, `npm run verify:human-register`, `npm run verify:licence` and `npm run audit:docs -- --check` passed. The focused suite and coverage run passed 279 tests.
- **Landing:** merged fresh `origin/main`, committed the row and docs, and queued the branch through the Merge Train. No AskKim/Pedigree push and no live deploy.
