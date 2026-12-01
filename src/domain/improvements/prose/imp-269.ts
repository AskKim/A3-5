/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-269, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_269: ImprovementProse = {
  summary: 'Adds `@engine/render/htmlDocument` (`renderHtmlDocument({ title, styles, body, language?, charset?, metaTags? })`) and moves all 21 builders onto it: doctype/head wrapper occurrences 21 → 1. Styles and body are inserted verbatim, so each exporter keeps its own ~1,000 lines of bespoke CSS and the output is byte-identical — the migration codemod aborted unless its reconstruction through the shell equalled the original template byte for byte, which it verified for all 21 sites before writing. `htmlDocument.test.ts` pins the three head shapes (default, `en-US`/`utf-8`/ordered metas, and the blank conditional meta line the binder relies on). Measured: 107 chunks / 635 edges / 25 cycles, largest 701 KiB, precache 144 / 7,197 KiB, boot 31 chunks / 1,190 KiB — unchanged, because the shell is shared by two boot-resident exporters (`judgeNotebook`, `mileageTaxLog`) and is grouped into the existing `domain-foundations` chunk in `vite.config.ts` instead of becoming its own boot chunk; a standalone module would have added 1 boot chunk and 1 KiB for a 700-byte string builder. Ratchet R6: 21 → 1.',
  userIntent: 'The audit found `return `<!DOCTYPE html>` 21 times across 12 domain modules: every printable export re-typed the doctype, head, charset/color-scheme meta, title, style and body wrapper by hand, so charset spelling, meta order and print-safety lines drifted module by module with nothing to catch it.',
  restorePlaybook: [
    'Every printable document renders through `renderHtmlDocument`; a new exporter passes `title`, `styles`, `body` and only the head lines that actually differ (`language`, `charset`, `metaTags`).',
    'Do not reformat the `styles`/`body` template literals inside a builder: they are inserted verbatim and their whitespace is part of the exported bytes.',
    'If an exporter needs a head element the shell cannot express, extend the shell rather than inlining a doctype again — `grep -rn "<!DOCTYPE html>" src` must stay at one hit.',
  ],
};
