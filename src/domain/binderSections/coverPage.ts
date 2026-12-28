/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Printable binder cover page: herd totals, workspace standards, breeder transfer certification and signature block.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/binderSections.ts` (R10(a), fifth file); the barrel re-exports `buildBinderCoverPageHtml`.
 */

import { escapeSafeHtml as escapeHtml } from '../inputSanitization';
import { localDayIso } from '../models';
import { UNIT_LABELS } from './helpers';
import type { BinderSectionContext } from './types';

/** 1. Cover page, herd totals and the breeder transfer certification. */
export function buildBinderCoverPageHtml(ctx: BinderSectionContext): string {
  const {
    settings, options, sp, workspaceTitle, breederTitle, generatedIso, generatedDateLabel,
    effectiveUnit, unitInherited, palette, transferNote, includedAnimals, activeAnimals,
    archivedAnimals, speciesBreedings, speciesCareLogs, speciesShows, speciesPhotos,
  } = ctx;
  return options.includeCoverAndSignature
    ? `<section class="binder-page cover-page">
        <div class="cover-top">
          <div class="cover-eyebrow">${escapeHtml(workspaceTitle)} &middot; OFFICIAL ARCHIVAL HERD RECORD</div>
          <h1 class="cover-title">${escapeHtml(sp.name)} Binder</h1>
          <p class="cover-subtitle">
            Complete human-readable livestock registry, multi-generation pedigrees, genetics, health &amp; medical logs,
            ${escapeHtml(sp.birthEventLabel.toLowerCase())} records, show honors, kinship directory, and photograph archive.
          </p>
        </div>

        <div class="cover-grid">
          <div class="info-box">
            <div class="box-title">Binder Scope &amp; Herd Totals</div>
            <dl class="kv-list">
              <div><dt>Document Date</dt><dd>${escapeHtml(generatedDateLabel)}</dd></div>
              <div><dt>Included Stock Scope</dt><dd>${options.includeArchived ? 'Complete Species Archive (Active + Archived / Sold / Deceased)' : 'Active &amp; Current Breeding Stock Only'}</dd></div>
              <div><dt>Animals in Binder</dt><dd class="mono">${includedAnimals.length} (${activeAnimals.length} Active &middot; ${archivedAnimals.length} Archived/Historical)</dd></div>
              <div><dt>Breedings &amp; Litters</dt><dd class="mono">${speciesBreedings.length}</dd></div>
              <div><dt>Medical &amp; Care Logs</dt><dd class="mono">${speciesCareLogs.length}</dd></div>
              <div><dt>Shows &amp; Events</dt><dd class="mono">${speciesShows.length}</dd></div>
              <div><dt>Uploaded Photos</dt><dd class="mono">${options.includePhotos ? speciesPhotos.length : `Omitted by preview setting (${speciesPhotos.length} stored)`}</dd></div>
            </dl>
          </div>

          <div class="info-box">
            <div class="box-title">Workspace Standards &amp; Species Inheritance</div>
            <dl class="kv-list">
              <div><dt>Farm / Rabbitry Name</dt><dd>${escapeHtml(workspaceTitle)}</dd></div>
              <div><dt>Owner / Breeder</dt><dd>${escapeHtml(breederTitle)}</dd></div>
              <div><dt>Weight Display Unit</dt><dd>${escapeHtml(UNIT_LABELS[effectiveUnit])} <span class="muted">(${unitInherited ? 'inherited from App Settings' : `${escapeHtml(sp.name)} override`})</span></dd></div>
              <div><dt>Pedigree Chart Depth</dt><dd class="mono">${options.generations} Generations${options.generations === settings.defaultGenerations ? ' (inherited default)' : ''}</dd></div>
              <div><dt>Terminology</dt><dd>${escapeHtml(sp.maleLabel)} / ${escapeHtml(sp.femaleLabel)} / ${escapeHtml(sp.offspringLabel)} (${escapeHtml(sp.birthEventLabel)})</dd></div>
              <div><dt>Cycle Defaults</dt><dd class="mono">${sp.gestationDays}d gestation &middot; ${sp.weanDaysAfterBirth}d wean &middot; ${sp.rebreedDaysAfterBirth}d rebreed</dd></div>
              <div><dt>Print Style</dt><dd>${palette.mode === 'color' ? 'Color Accents (White Paper Lock)' : 'Ink Saver Monochrome'}</dd></div>
            </dl>
          </div>
        </div>

        <div class="certification-box">
          <div class="box-title">Breeder Truthfulness Acknowledgment &amp; Herd Transfer Certification</div>
          <p class="cert-statement">
            I hereby certify and acknowledge that the pedigrees, registration numbers, health and medical logs,
            ${escapeHtml(sp.birthEventLabel.toLowerCase())} dates, show awards, and lineage records contained in this binder are
            true, complete, and accurate to the best of my knowledge and belief as of ${escapeHtml(generatedDateLabel)}.
          </p>
          ${transferNote ? `<p class="cert-contact"><strong>Breeder / Transfer Contact:</strong> ${escapeHtml(transferNote)}</p>` : ''}
          <div class="sig-grid">
            <div class="sig-field"><span class="sig-line"></span><span class="sig-label">Breeder Printed Name (${escapeHtml(breederTitle)})</span></div>
            <div class="sig-field"><span class="sig-line"></span><span class="sig-label">Breeder Authorized Signature</span></div>
            <div class="sig-field"><span class="sig-line"></span><span class="sig-label">Certification Date</span></div>
          </div>
          <div class="sig-grid sig-buyer">
            <div class="sig-field"><span class="sig-line"></span><span class="sig-label">Buyer / Transferee Name (Optional — Complete upon Sale/Transfer)</span></div>
            <div class="sig-field"><span class="sig-line"></span><span class="sig-label">Buyer / Transferee Signature</span></div>
            <div class="sig-field"><span class="sig-line"></span><span class="sig-label">Transfer Date</span></div>
          </div>
        </div>

        <div class="page-foot">
          <span>${escapeHtml(workspaceTitle)} &middot; ${escapeHtml(sp.name)} Binder</span>
          <span>Generated ${escapeHtml(localDayIso(generatedIso))}</span>
        </div>
      </section>`
    : '';
}

