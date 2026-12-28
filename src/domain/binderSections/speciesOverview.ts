/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Printable binder species overview: herd index, care milestones, species memo, cage directory and shows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/binderSections.ts` (R10(a), fifth file); the barrel re-exports `buildBinderSpeciesOverviewHtml`.
 */

import { isCageOccupyingAnimal, normalizeCageLabelKey } from '../alerts';
import { escapeSafeHtml as escapeHtml } from '../inputSanitization';
import type { Animal } from '../models';
import { formatReadableDate, formatSexForSpecies, localDayIso } from '../models';
import { sanitizeSpeciesMemo } from '../speciesMemo';
import { escapeMultilineHtml } from './helpers';
import type { BinderSectionContext } from './types';

/** 2. Species overview: herd index, care milestones, species memo, cage directory and shows. */
export function buildBinderSpeciesOverviewHtml(ctx: BinderSectionContext): string {
  const { options, sp, idLabels, herdById, speciesCages, activeAnimals, includedAnimals, speciesShows, coiFor } = ctx;
  const cleanMemo = sanitizeSpeciesMemo(sp.memoText);
  return options.includeSpeciesOverview
    ? `<section class="binder-page overview-page">
        <div class="sheet-banner">
          <div>
            <div class="sheet-kicker">SECTION 01 &middot; ${escapeHtml(sp.name.toUpperCase())} INDEX &amp; OPERATIONS</div>
            <h2 class="sheet-title">Herd Index, Biological Schedule &amp; Facility Directory</h2>
          </div>
          <div class="sheet-meta-right">
            <div class="mono">${includedAnimals.length} Included Animal${includedAnimals.length === 1 ? '' : 's'}</div>
          </div>
        </div>

        <div class="sub-card">
          <div class="sub-card-title">Herd Index (Table of Contents)</div>
          ${
            includedAnimals.length === 0
              ? '<p class="empty-msg">No animals match the selected herd scope for this species.</p>'
              : `<table class="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Animal Name</th>
                      <th>${escapeHtml(idLabels.shortLabel)}</th>
                      <th>Breed / Variety</th>
                      <th>Sex</th>
                      <th>Reg #</th>
                      <th>Cage / Pen</th>
                      <th>Status</th>
                      <th>COI</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${includedAnimals
                      .map((a, idx) => {
                        const aCoi = coiFor(a);
                        return `<tr>
                          <td class="mono">${idx + 1}</td>
                          <td><strong>${escapeHtml(a.name)}</strong></td>
                          <td class="mono">${escapeHtml(a.tattoo || '—')}</td>
                          <td>${escapeHtml([a.breed, a.variety].filter(Boolean).join(' · ') || '—')}</td>
                          <td>${escapeHtml(formatSexForSpecies(a.sex, sp))}</td>
                          <td class="mono">${escapeHtml(a.registrationNumber || '—')}</td>
                          <td>${escapeHtml(a.cageLocation || '—')}</td>
                          <td>${escapeHtml(a.status)}</td>
                          <td class="mono">${aCoi.coiPercent.toFixed(2)}%</td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>`
          }
        </div>

        ${
          sp.milestones.length > 0
            ? `<div class="sub-card">
                <div class="sub-card-title">${escapeHtml(sp.name)} Automated Care Milestones</div>
                <table class="data-table compact">
                  <thead>
                    <tr>
                      <th>Milestone Task</th>
                      <th>Timing Rule</th>
                      <th>Category</th>
                      <th>Priority</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${sp.milestones
                      .map((m) => {
                        const d = m.daysOffset === 1 ? 'day' : 'days';
                        const timingLabel =
                          m.relativeTo === 'AFTER_BRED'
                            ? `${m.daysOffset} ${d} after breeding`
                            : m.relativeTo === 'BEFORE_BIRTH'
                            ? m.daysOffset === 0
                              ? `On expected ${sp.birthEventLabel.toLowerCase()} date`
                              : `${m.daysOffset} ${d} before ${sp.birthEventLabel.toLowerCase()}`
                            : `${m.daysOffset} ${d} after birth`;
                        return `<tr>
                          <td><strong>${escapeHtml(m.label)}</strong></td>
                          <td>${escapeHtml(timingLabel)}</td>
                          <td>${escapeHtml(m.category)}</td>
                          <td>${escapeHtml(m.priority)}</td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : ''
        }

        ${
          cleanMemo
            ? `<div class="sub-card">
                <div class="sub-card-title">${escapeHtml(sp.name)} Memo Pad${sp.memoUpdatedAt ? ` <span class="muted mono">(Updated ${escapeHtml(formatReadableDate(localDayIso(sp.memoUpdatedAt)))})</span>` : ''}</div>
                <div class="prose-note">${escapeMultilineHtml(cleanMemo)}</div>
              </div>`
            : ''
        }

        ${
          speciesCages.length > 0
            ? `<div class="sub-card">
                <div class="sub-card-title">Cages, Hutches &amp; Pens Directory (${speciesCages.length})</div>
                <table class="data-table compact">
                  <thead>
                    <tr>
                      <th>Label</th>
                      <th>Facility Section</th>
                      <th>Capacity</th>
                      <th>Current Occupants</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${speciesCages
                      .map((cage) => {
                        const cageKey = normalizeCageLabelKey(cage.label);
                        const occupants = cageKey
                          ? activeAnimals.filter(
                              (a) =>
                                isCageOccupyingAnimal(a) &&
                                normalizeCageLabelKey(a.cageLocation) === cageKey
                            )
                          : [];
                        const capacity = Math.max(1, Number(cage.capacity) || 1);
                        const ratioText = `${occupants.length}/${capacity}`;
                        const isOver = occupants.length > capacity;
                        return `<tr>
                          <td><strong>${escapeHtml(cage.label)}</strong></td>
                          <td>${escapeHtml(cage.section || 'Main')}</td>
                          <td class="mono">${escapeHtml(ratioText)}${isOver ? ' <strong>(over capacity)</strong>' : ''}</td>
                          <td>${occupants.length > 0 ? escapeHtml(occupants.map((o) => `${o.name}${o.tattoo ? ` (${o.tattoo})` : ''}`).join(', ')) : '<span class="muted">Vacant</span>'}</td>
                          <td>${escapeHtml(cage.notes || '—')}</td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : ''
        }

        ${
          speciesShows.length > 0
            ? `<div class="sub-card">
                <div class="sub-card-title">Recorded ${escapeHtml(sp.name)} Shows &amp; Events (${speciesShows.length})</div>
                <table class="data-table compact">
                  <thead>
                    <tr>
                      <th>Event Date</th>
                      <th>Show Name</th>
                      <th>Sanction</th>
                      <th>Location</th>
                      <th>Entered Animals</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${speciesShows
                      .map((sh) => {
                        const enteredNames = (sh.enteredAnimalIds || [])
                          .map((id) => herdById.get(id))
                          .filter((a): a is Animal => Boolean(a))
                          .map((a) => `${a.name}${a.tattoo ? ` (${a.tattoo})` : ''}`);
                        return `<tr>
                          <td class="mono">${escapeHtml(formatReadableDate(sh.eventDateIso))}</td>
                          <td><strong>${escapeHtml(sh.name)}</strong></td>
                          <td>${escapeHtml(sh.sanctioningBody || '—')}</td>
                          <td>${escapeHtml(sh.location || '—')}</td>
                          <td>${enteredNames.length > 0 ? escapeHtml(enteredNames.join(', ')) : '—'}</td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : ''
        }
      </section>`
    : '';
}

