/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The six things that made the app hard to read or follow for low-vision,
 * keyboard and screen-reader users are fixed, and the measurements that proved them are re-run.
 * PART 2 — FOR AI / DEVELOPERS: IMP-379. Registered through `./index.ts`, which is generated.
 */

import type { ImprovementEntry } from '../types';

export const IMP_379: ImprovementEntry = {
  id: 'IMP-379',
  claimToken: 'bdef26a2-e2e1-480c-ba0c-135b2f4c543b',
  title: 'WCAG 2.2 AA Remediation — Measured Contrast, One Heading Per Route, Live Route Titles',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  userIntent:
    'The 2026-11-30 accessibility audit scored the live build 66/100 and named six blocking AA defects: a muted-text token failing 4.5:1 in both themes, 1.77:1 control borders, four routes with no h1, one static document title for every route, 17-25px targets, and missing table scopes, modal inertness and forced-colors support. The owner asked for those six to be built and then re-audited.',
  summary:
    'Contrast is fixed at the token, not per screen: `themeColor.ts` derives `--workspace-muted` at 0.30 of the surface in both themes (4.56:1 light, 4.59:1 dark on every canvas/subtle/sage/peach/slate tint; the old 0.42/0.38 measured 3.14-4.02 and 3.80-3.83) and adds a new `controlBorder` token (`--workspace-control-border`, 3.12:1 light / 3.16:1 dark) emitted through `SemanticCssVariableTokenNames`, so `index.css` can give bordered buttons, links, selects, textareas and inputs a 3:1 boundary (WCAG 1.4.11) while cards and dividers keep the softer `--workspace-border`. A `forced-colors: active` block supplies Highlight/ButtonText/Mark borders and focus rings for high-contrast users. Headings: `SHELL_HEADING_ROUTES` and `ROUTE_TITLES` live beside the route vocabulary, and the new `RouteHeading` renders the single page `<h1>` for home, species hub, herd, breeding and pedigree — the five routes whose screens had none or put an `h2` above it. `useRouteChrome` sets the page title per route and moves focus to the new `<h1>` after a navigation (never on first paint), closing 2.4.2 Page Titled and 2.4.3 Focus Order. `useAccessibleDialog` now scroll-locks the body and marks every ancestor sibling `inert` while a dialog is open, so `aria-modal` is no longer the only thing standing between a screen reader and the page behind it. Targets: the "Hide strip" control and the species heading buttons reach 24x24 (2.5.8), and the 22px icon chips reach 24px. Tables: 68 `<th>` gained `scope="col"` and 9 key/value headers gained `scope="row"`. Re-audited in the browser: contrast failures 18 dark + 73 light -> 0 + 0, every route now has exactly one `h1`, titles change per route, focus lands on the heading, modal reports `inert`=4 and `overflow: hidden` and restores both, interactive borders measure 3.9-4.36:1, and every 320px route reports zero horizontal overflow with no control under 24x24. The last hit-area defect was structural, not local: `.flex-wrap > * { min-width: 0 }` in `index.css` sat later in the utility layer than `min-w-[34px]`, so 34 icon-only buttons were collapsing to their 14px glyph width. The rule now carries a `:not([class*=min-w-])` guard, mirroring the `.grid` containment rule, and the show-remove button also states `h-[34px] w-[34px]`. A full 20-route sweep at 320px then found three more target defects the three-route sample had missed: checkbox labels measured 20px tall (the wrapping `<label>` is the real target, so one `label:has(> input[type="checkbox"])` rule raises all of them), pedigree and memo text links sat at 16px, and the header wordmark was squeezed to 3px by six 44px toolbar buttons, so it now hides under `sm` where the bottom navigation already carries the same routes. Final sweep: every route reports zero horizontal overflow and zero controls under 24x24. The sweep is now a gate — `verify:a11y-targets` — so the contract survives without a browser: it pins the four CSS rules the sweep depends on, rejects any `button`/`a` that writes an explicit size below 24px, and requires every icon-only control to state a 24px hit area and an accessible name (it found seven more sub-24px controls in modals, the photo gallery, the trait combobox and journal stars on its first run). The wordmark now stays visible at every width, paid for by hiding the preview-only "Reload app preview" button below `sm` and, under 360px, folding Documentation, Keyboard shortcuts and Import/Export Hub into a More actions disclosure beside the theme and Settings controls (Escape and a backdrop click close it, and focus returns to the toggle), so a 320px header holds the wordmark, two 44px controls and the toggle with no horizontal overflow. `App.tsx` is boot-locked, so `BOOT_ENTRY_LOCK_CHECKSUMS` was regenerated for it.',
  files: [
    'src/engine/primitives/themeColor.ts',
    'src/domain/themePalette.ts',
    'src/index.css',
    'src/hooks/workspaceStore/workspaceRoutes.ts',
    'src/hooks/useRouteChrome.ts',
    'src/components/RouteHeading.tsx',
    'src/components/HomeSpeciesScreen.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/ReportsScreen.tsx',
    'src/components/DevelopmentScreen.tsx',
    'src/components/EconomicsLedgerScreen.tsx',
    'src/components/FounderAndHeritabilityPanel.tsx',
    'src/components/GrowthAndSurvivalLab.tsx',
    'src/components/JudgeNotebookScreen.tsx',
    'src/components/MileageTaxPanel.tsx',
    'src/components/PairingComparisonMatrix.tsx',
    'src/components/ModuleReferenceScreen.tsx',
    'src/utils/useAccessibleDialog.ts',
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
    'src/components/BreedingScreen.tsx',
    'src/components/PedigreeScreen.tsx',
    'src/components/FounderAndHeritabilityPanel.tsx',
    'src/components/SpeciesMemoScreen.tsx',
    'scripts/verify-a11y-targets.ts',
    'scripts/verify-sweep-parity.ts',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/primitives/themeColor.ts',
      requiredSubstrings: ['controlBorder', 'mixHexColor(ink, surface, 0.3)'],
      rationale:
        'Both themes derive muted text and the control boundary from these weights; raising either back toward the surface token is exactly the regression that produced 3.14:1 text.',
    },
    {
      filePath: 'src/index.css',
      requiredSubstrings: [
        '--workspace-control-border',
        'forced-colors: active',
        ".flex-wrap > *:not([class*='min-w-'])",
        "label:has(> input[type='checkbox'])",
      ],
      rationale:
        'The static pre-hydration values and the forced-colors block are the only places a high-contrast or non-JS paint gets a usable boundary; the `:not([class*=min-w-])` guard is what stops the wrapping-flex containment rule from collapsing an icon-only button below the 24px target floor.',
    },
    {
      filePath: 'src/components/RouteHeading.tsx',
      requiredSubstrings: ['SHELL_HEADING_ROUTES', 'useRouteChrome'],
      rationale:
        'The shell heading is what gives five routes an h1 without each screen inventing one; removing it silently restores the 1.3.1 finding.',
    },
    {
      filePath: 'src/utils/useAccessibleDialog.ts',
      requiredSubstrings: ['inertBackground', "bodyEl.style.overflow = 'hidden'"],
      rationale:
        'aria-modal alone leaves the page behind reachable by pointer and Tab; the inert sweep and scroll lock are the behavioural half of the dialog contract.',
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB": 1102'],
      rationale:
        'This entry is the newest, so it owns the measured data-chunk ceiling the boot closure and the registry prose land in; the next ratchet edits this one place.',
    },
  ],
  restorePlaybook: [
    'Fix contrast at the token: re-run the measured pair list in both themes before touching a component, or the same defect returns on one screen at a time.',
    'Keep the control-border token separate from the divider token; merging them either makes every card heavy or leaves controls at 1.77:1.',
    'Keep the shell h1 for the five heading-less routes and `useRouteChrome` together — a title that changes without focus moving is only half of 2.4.2.',
    'Keep the inert sweep and scroll lock in `useAccessibleDialog`; every dialog in the app inherits them from that one hook.',
  ],
};
