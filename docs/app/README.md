SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Documents the app reads

## PART 1 — FOR HUMANS

This folder holds documents the app itself reads. The pages the Admin screens read are under
`admin/`.

These pages are app requirements. They stay in A3-5 while the app or its screens read them, so they
do not leave A3-5.

## PART 2 — FOR AI / DEVELOPERS

- The Admin owner queue (`src/components/HumanAttentionRegisterPage.tsx`, fed by
  `src/domain/humanAttentionRegister.ts`) reads the pages under `admin/` as evidence: `npm run
  verify:human-register` checks each path and anchor.
- Kim's 2026-12-19 ruling: app-read documents live under `docs/app/`, admin ones under
  `docs/app/admin/`, and a page a reader needs stays while that reader needs it.
