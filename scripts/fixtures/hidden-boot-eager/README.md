SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fixture — a hidden module that still costs the first paint

This is a made-up build, not a real one. It holds the smallest `dist/assets` that
`scripts/verify-hidden-boot.ts` can read, so the boot-closure rule can be tested without a
production build in the loop.

- `dist/assets/index-aaaa1111.js` is the entry chunk. It **statically imports** the judge screen.
- `dist/assets/JudgeNotebookScreen-bbbb2222.js` holds `src/components/JudgeNotebookScreen.tsx`.
- `boot-map.json` is the chunk → source map the real build writes.
- `hidden-boot-allowlist.json` is empty: no exemption explains this offender.

`judge` is `hidden` in `src/app/moduleHiderIds.ts`, and its screen is the file the registry says it
owns. So the closure holds a hidden module, and the gate must fail with the boot-closure line naming
`judge` and the `index` chunk.

The test is `src/domain/__tests__/verifyHiddenBoot.test.ts`. It also runs the same fixture with the
import made lazy (a dynamic `import()`) and expects no offender, because a lazy screen is fetched at
the click, not before the first paint.
