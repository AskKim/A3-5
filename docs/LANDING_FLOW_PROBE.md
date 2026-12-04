SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Landing flow timing probe

**Last-Edited:** 2026-12-03

## PART 1 — FOR HUMANS

This is a small documentation probe created to exercise and time the full landing flow from a clean working tree to `main` — including rule loading, verification gates, coverage, build, and `npm run land`. Nothing in the application reads it, and it can be deleted whenever no longer needed.

## PART 2 — FOR AI / DEVELOPERS

Purpose: measure end-to-end landing latency across local verification (`verify:gates`, `verify:coverage`, `build`) and the GitHub landing path (`scripts/land.ts` pushing `land-<sha>`, waiting for `preflight` and `Validate Workflows, Protected Folders & Architecture`, and fast-forwarding `main`).

Deleting this page means removing its bullet from `docs/README.md` in the same change so `audit:docs -- --check` stays green.
