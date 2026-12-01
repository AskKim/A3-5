/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-210, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_210: ImprovementProse = {
  summary: 'Adds printPreview.controls.render.test.tsx behind a stateful harness, so every control actually feeds its change back and the UI is asserted after the update. Pedigree: the orientation and doc-mode switch, the colour, border and layout selects, the quick style presets, Show Weights hiding the ARBA dot toggle, the ARBA toggle itself, the genotype notice, the breeder-footer toggle and its contact line. Logo: the optimiser port is handed a compact upload and the sanitised data URL reaches onUpdateBreederLogo, a rejected image shows the Could Not Load Barn Logo banner with its dismiss, and an existing logo clears back to the upload button. Binder: colour mode, archive scope with its count, 3G–6G depth, the section toggles and the transfer note that only appears with the cover page. Batch: animal/page counts, the photo hydrating line, layout switches driving the depth and paper-mode groups, cut guides disappearing for stacked pedigrees and direct 4×6 paper, and the content/footer toggles. File actions: the download and PDF busy labels with disabled buttons, a rejected download/PDF raising the sticky error banner plus its diagnostic and dismissed toast, an AbortError staying silent, a memory-like failure logged as a memory category, copy-summary success and the unavailable-clipboard banner, and printing blocked by a throwing window.print or a refusing android-webview spooler with the stage element cleaned up. PrintPreviewModal goes 33.9% to 65.1% statements (branches 59.2%, functions 68.3%, lines 67.2%); components rise to 50.0/43.5/39.2/51.5, so component floors move to 48/42/38/50. Totals 67.6/57.8/56.3/69.2 stay inside the global floors. Left uncovered on purpose: the pinch/wheel zoom geometry and iframe measurement need real layout, and the 450 ms print-dialog fallback timer is not walked. Registering the entry itself pushed the improvement-registry chunk past its measured ceiling and grew the precache, so `verify:chunks --write-budget` re-measured those two ceilings in the same commit instead of leaving them to fail.',
  userIntent: 'Every printable pedigree, binder and cage card leaves through the print preview modal, and its rails are the last place a breeder can fix an orientation, a colour preset, a barn logo or a batch layout before committing paper. Only the iframe, the zoom buttons and one doc-mode button had ever been exercised, so a preset that wrote the wrong field, a logo that silently failed to load, or an export that failed with no banner would have shipped unnoticed.',
  restorePlaybook: [
    'The rails are fully controlled by props, so the suite renders a stateful harness: clicking a preset with no parent feeding the new value back leaves the UI unchanged and the assertion meaningless.',
    'The diagnostic and image-optimiser ports are swapped with setDiagnosticsPort / setImageOptimizerPort; mocking the whole modules would cut off any other surface that imports them.',
    'The platform bridge is replaced wholesale so the same modal runs as a browser whose window.print throws and as an android-webview whose native spooler refuses.',
    'Labels repeat across rails — Show Weights, Include Coat Genotypes and the breeder contact input each appear more than once — so assertions scope with within() on the owning toolbar instead of screen queries.',
    'The remove-logo button is named by its aria-label (Remove barn logo), not its visible Clear Logo text, and the hidden file input is reached by the aria-label Upload breeder logo for pedigree header.',
  ],
};
