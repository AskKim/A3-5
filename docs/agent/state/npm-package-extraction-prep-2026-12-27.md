SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# NPM package extraction prep (2026-12-27)

## PART 1 — FOR HUMANS

The `admin` module and the seven route-less plugin modules are still in `src/`. The target layout is
one npm package for each, published from its own repository and installed under
`node_modules/@askkim/*`. No file has moved yet.

The modules are `admin`, `healthReference`, `wool`, `cages`, `storage-forecast`, `rescue-bundle`,
`withdrawal-poster` and `scoped-cache-reset`.

## PART 2 — FOR AI / DEVELOPERS

Prep changes that already landed:

- `src/index.css`: `@source "../node_modules/@askkim/*/**/*.{js,mjs,cjs}";` adds the installed packages
  to the `source(none)` allowlist, because Tailwind does not scan `node_modules` on its own. The
  scoped glob needs no edit when the package names are chosen.
- `scripts/hidden-omission-plan.ts`: `moduleKey` maps a module file or specifier to one extension-free
  key and `resolveStubModule` resolves compiled `.js`/`.jsx`/`.mjs`/`.cjs` files and `index.*`
  entries, with a declared `.d.ts` path resolving to the runtime module beside it.
- `scripts/vite-plugin-omit-hidden-screens.ts`: `resolveId` normalises relative paths through
  `moduleKey` and resolves bare `@askkim/` specifiers through Vite before matching stub keys.
- `scripts/vite-plugin-boot-map.ts`: keeps module ids under `node_modules/@askkim/` as well as `src/`.
- `scripts/hidden-boot-closure.ts`, `scripts/verify-hidden-boot.ts`, `scripts/verify-hidden-omission.ts`:
  strip compiled extensions and `.d.ts`, and resolve declared module keys through `resolveStubModule`.

This page stays separate from `EXTRACTION_INVENTORY.md` because that file is a regenerated merge path:
the Merge Train resolves it from `main` and rebuilds renders, which dropped this note from the first
landing. Keep the note here while it must survive a merge.

### Gates that stop at `src/`

These checks scan only `src/**` (and `packages/engine/src` where noted). Code that moves into
`node_modules/@askkim/*` leaves their scope; extend them, or accept the lost coverage, when files
move.

| Gate or file | What stops at `src/` |
| --- | --- |
| `scripts/audit-layers.ts` (`verify:layers`) | walks `src` and `packages/engine/src` only; layer direction through an npm package edge is unseen. |
| `scripts/lib/module-cycles.ts` | cycle roots are `src/` folders only. |
| `scripts/list-modules.ts`, `src/domain/moduleCatalog.ts` (`verify:modules`, `MODULES.md`) | walk and classify `src/` and framework folders; moved files drop out of the catalog. |
| `scripts/verify-active-adapter-imports.ts` | reads the `src/app/ports/storageStress.ts` allowlist; a port moved into a package is not checked. |
| `scripts/verify-facades.ts` (`verify:facades`) | scans `src/components` only. |
| `scripts/verify-reflow.ts`, `scripts/verify-a11y-targets.ts`, `scripts/verify-a11y-keyboard.ts` | static scan roots are `src/`; moved JSX is not measured. |
| `scripts/verify-silent-catches.ts` | scans `src/` only; an empty catch in a package is unseen. |
| `scripts/verify-indexability.ts` | reads the `src/` route and page surface; package classes compile only through the `@source` line above, and no check asserts them. |
| `vitest.config.ts` | `exclude: packages/**` and coverage `include: src/**`; moved code is tested in its package repo. |
| `scripts/chunk-budget.json` (`verify:chunks`) | the boot allowlist names `woolFiber`; a changed package chunk name needs that list updated. |
| `scripts/verify-hidden-omission.ts`, `scripts/verify-module-hidability.ts` | resolve `MODULE_BUILD_STUBS` and `MODULE_MOUNTED_PANELS` paths; packages resolve, but a package entry not listed there is invisible to the hide checks. |
