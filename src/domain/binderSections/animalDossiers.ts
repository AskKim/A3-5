/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Printable per-animal binder dossiers: pedigree, profile and genetics, health and litters, shows, photos and notes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/binderSections.ts` (R10(a), fifth file); the barrel re-exports `buildBinderAnimalDossiersHtml`.
 */

import {
  analyzeAnimalCarrierLineage,
  formatClearedProofBadge,
  getAnimalCarrierDisclosures,
} from '../carrierGenetics';
import { formatGenotypeArray } from '../geneticsEngine';
import { formatGrandChampionNumber } from '../grandChampionLabel';
import { escapeSafeHtml as escapeHtml } from '../inputSanitization';
import { formatReadableDate, formatSexForSpecies, formatWeight } from '../models';
import { formatKeeperBreedingStatus } from '../pairingLabel';
import { computeAnimalShowSummary, formatLegCount } from '../showResults';
import { binderPhotoUrl, escapeMultilineHtml, renderPedigreeTableHtml } from './helpers';
import type { BinderRelatedAnimalEntry, BinderSectionContext } from './types';

/** 3. Per-animal multi-page dossiers: pedigree, profile/genetics, health/litters and shows/photos. */
export function buildBinderAnimalDossiersHtml(ctx: BinderSectionContext): string {
  const {
    options, sp, settings, idLabels, effectiveUnit, breederTitle, herdById,
    includedAnimals, photosByAnimalId, careLogsByAnimal, breedingsByAnimal,
    showsByAnimal, kinshipFor, coiFor,
  } = ctx;
  return includedAnimals
    .map((animal, idx) => {
      const dossierNumber = idx + 1;
      const animalPhotos = photosByAnimalId.get(animal.id) || [];
      const primaryPhoto = animalPhotos.find((p) => p.isPrimary) || animalPhotos[0];
      const animalCareLogs = careLogsByAnimal.get(animal.id) || [];
      const animalBreedings = breedingsByAnimal.get(animal.id) || [];
      const animalShows = showsByAnimal.get(animal.id) || [];
      const coi = coiFor(animal);
      const kinship = kinshipFor(animal);
      const sire = animal.sireId ? herdById.get(animal.sireId) : undefined;
      const dam = animal.damId ? herdById.get(animal.damId) : undefined;
      const subjectGeno = animal.genotypeRaw || formatGenotypeArray(animal.genotype);
      const animalCarriers = getAnimalCarrierDisclosures(animal);
      const lineageAnalysis = analyzeAnimalCarrierLineage(animal, herdById);
      const showLegLogs = animalCareLogs.filter((l) => l.type === 'Show / Leg' || l.showLegEarned);
      const animalShowSummary = computeAnimalShowSummary(animal, animalShows, animalCareLogs);

      // Sheet 1: Pedigree
      const sheet1Html = renderPedigreeTableHtml(
        animal,
        herdById,
        sp,
        settings,
        effectiveUnit,
        options.generations,
        options.includePhotos,
        primaryPhoto,
        coiFor,
        options.preferThumbnails
      );

      // Sheet 2: Supplemental Profile, Genetics & Kinship Network
      const renderRelRows = (entries: BinderRelatedAnimalEntry[], includeMateCol: boolean) =>
        entries
          .map((e) => {
            const stText = e.inHerd ? `In Herd (${e.animal.status})` : `Historical (${e.animal.status})`;
            return `<tr>
              <td><strong>${escapeHtml(e.animal.name)}</strong></td>
              <td class="mono">${escapeHtml(e.animal.tattoo || '—')}</td>
              <td>${escapeHtml(e.relationLabel)}${includeMateCol && e.otherParentLabel ? `<div class="muted small">${escapeHtml(e.otherParentLabel)}</div>` : ''}</td>
              <td class="mono">${escapeHtml(formatReadableDate(e.animal.birthDateIso))}</td>
              <td>${escapeHtml(stText)}</td>
              <td>${escapeHtml(e.achievementBadge || (e.animal.registrationNumber ? `Reg: ${e.animal.registrationNumber}` : '—'))}</td>
            </tr>`;
          })
          .join('');

      const sheet2Html = `<div class="binder-sheet">
        <div class="sheet-banner">
          <div>
            <div class="sheet-kicker">DOSSIER #${dossierNumber} &middot; PROFILE, GENETICS &amp; KINSHIP</div>
            <h3 class="sheet-title">${escapeHtml(animal.name)}${animal.tattoo ? ` <span class="mono muted">(${escapeHtml(animal.tattoo)})</span>` : ''}</h3>
          </div>
          <div class="sheet-meta-right">
            <div><strong>Reg #:</strong> <span class="mono">${escapeHtml(animal.registrationNumber || 'Unregistered')}</span></div>
            <div><strong>Status:</strong> ${escapeHtml(animal.status)}</div>
          </div>
        </div>

        <div class="two-col-grid">
          <div class="sub-card">
            <div class="sub-card-title">Supplemental Identification &amp; Registry Profile</div>
            <dl class="kv-list">
              <div><dt>Registered Name</dt><dd><strong>${escapeHtml(animal.name)}</strong></dd></div>
              <div><dt>${escapeHtml(idLabels.fieldLabel)}</dt><dd class="mono">${escapeHtml(animal.tattoo || 'Unmarked')}</dd></div>
              <div><dt>Registration Number</dt><dd class="mono">${escapeHtml(animal.registrationNumber || 'Unregistered')}</dd></div>
              <div><dt>Grand Champion (GC) #</dt><dd class="mono">${escapeHtml(formatGrandChampionNumber(animal.grandChampionNumber) || 'None')}</dd></div>
              <div><dt>Show Legs / GC Progress</dt><dd class="mono">${escapeHtml(animalShowSummary.gcProgress.statusLabel)}</dd></div>
              <div><dt>Species &amp; Breed</dt><dd>${escapeHtml(sp.name)} &mdash; ${escapeHtml(animal.breed || 'Unspecified')}</dd></div>
              <div><dt>Variety / Color</dt><dd>${escapeHtml(animal.variety || 'Unspecified')}</dd></div>
              <div><dt>Biological Sex</dt><dd>${escapeHtml(formatSexForSpecies(animal.sex, sp))}</dd></div>
              <div><dt>Date of Birth</dt><dd>${escapeHtml(formatReadableDate(animal.birthDateIso))}</dd></div>
              <div><dt>Recorded Weight</dt><dd class="mono">${escapeHtml(formatWeight(animal.weightGrams, effectiveUnit))}</dd></div>
              <div><dt>Cage / Pen Location</dt><dd>${escapeHtml(animal.cageLocation || 'Unassigned')}</dd></div>
              <div><dt>Breeder</dt><dd>${escapeHtml(animal.breederName || breederTitle)}</dd></div>
              <div><dt>Current Owner</dt><dd>${escapeHtml(animal.ownerName || breederTitle)}</dd></div>
              <div><dt>Sire / Dam</dt><dd>${escapeHtml(sire ? `${sire.name} (${sire.tattoo || 'No ID'})` : 'Unknown')} &times; ${escapeHtml(dam ? `${dam.name} (${dam.tattoo || 'No ID'})` : 'Unknown')}</dd></div>
            </dl>
          </div>

          <div class="sub-card">
            <div class="sub-card-title">Coat Color Genetics, Carriers &amp; COI Summary</div>
            <dl class="kv-list">
              <div><dt>Genotype String</dt><dd><code class="mono">${escapeHtml(subjectGeno || 'Not recorded')}</code></dd></div>
              ${animal.rufusLevel ? `<div><dt>Rufus Intensity</dt><dd>${escapeHtml(animal.rufusLevel)}</dd></div>` : ''}
              <div><dt>Confirmed Carrier Of</dt><dd>${escapeHtml(animalCarriers.confirmed.length > 0 ? animalCarriers.confirmed.join(', ') : 'None recorded')}</dd></div>
              <div><dt>Suspected Carrier Of</dt><dd>${escapeHtml(animalCarriers.suspected.length > 0 ? animalCarriers.suspected.join(', ') : 'None recorded')}</dd></div>
              <div><dt>Cleared (Non-Carrier Of)</dt><dd>${escapeHtml(
                lineageAnalysis.cleared.length > 0 || lineageAnalysis.genotypeCleared.length > 0
                  ? [
                      ...lineageAnalysis.cleared.map(
                        (c) => `${c.trait} (${formatClearedProofBadge(c)})`
                      ),
                      ...lineageAnalysis.genotypeCleared.map(
                        (g) => `${g.trait} (Homozygous ${g.pair})`
                      ),
                    ].join('; ')
                  : 'None recorded'
              )}</dd></div>
              <div><dt>Lineage Potential Carriers</dt><dd>${escapeHtml(
                lineageAnalysis.lineagePotential.length > 0
                  ? lineageAnalysis.lineagePotential
                      .map((l) => `${l.trait} (via ${l.viaBranches.join('/')})`)
                      .join('; ')
                  : lineageAnalysis.blockedBranches.length > 0
                  ? `None open (${lineageAnalysis.blockedBranches
                      .map((b) => `${b.trait} cleared on ${b.branch} line by ${b.clearedByName}`)
                      .join('; ')})`
                  : 'None from known pedigree'
              )}</dd></div>
              <div><dt>Wright COI</dt><dd class="mono">${coi.coiPercent.toFixed(2)}% &mdash; ${escapeHtml(coi.risk.label)}</dd></div>
              <div><dt>COI Guidance</dt><dd>${escapeHtml(coi.risk.guidance)}</dd></div>
            </dl>
            ${
              animal.genotype.length > 0
                ? `<table class="data-table compact" style="margin-top:8px;">
                    <thead><tr><th>Locus</th><th>Allele 1</th><th>Allele 2</th></tr></thead>
                    <tbody>
                      ${animal.genotype
                        .map(
                          (g) => `<tr>
                            <td class="mono"><strong>${escapeHtml(g.locus)}</strong></td>
                            <td class="mono">${escapeHtml(g.allele1)}</td>
                            <td class="mono">${escapeHtml(g.allele2)}</td>
                          </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table>`
                : ''
            }
            <p class="small muted" style="margin-top:8px;">Notice: Color genetics, Rufus intensity &amp; genotype calculation is under development and incomplete (unverified &mdash; recorded values reflect breeder notes rather than verified formulas).</p>
          </div>
        </div>

        ${
          options.includeShowsAndKinship
            ? `<div class="sub-card">
                <div class="sub-card-title">Direct Offspring (${kinship.directOffspring.length})</div>
                ${
                  kinship.directOffspring.length === 0
                    ? '<p class="empty-msg">No recorded offspring in this species herd.</p>'
                    : `<table class="data-table compact">
                        <thead>
                          <tr>
                            <th>Offspring Name</th>
                            <th>ID</th>
                            <th>Relationship / Mate</th>
                            <th>DOB</th>
                            <th>Herd Status</th>
                            <th>Titles / Reg #</th>
                          </tr>
                        </thead>
                        <tbody>${renderRelRows(kinship.directOffspring, true)}</tbody>
                      </table>`
                }
              </div>

              <div class="sub-card">
                <div class="sub-card-title">Related Animals Still Within the Herd (${kinship.inHerdRelatives.length})</div>
                ${
                  kinship.inHerdRelatives.length === 0
                    ? '<p class="empty-msg">No active/in-herd parents, siblings, or extended relatives recorded.</p>'
                    : `<table class="data-table compact">
                        <thead>
                          <tr>
                            <th>Relative Name</th>
                            <th>ID</th>
                            <th>Relationship</th>
                            <th>DOB</th>
                            <th>Herd Status</th>
                            <th>Titles / Reg #</th>
                          </tr>
                        </thead>
                        <tbody>${renderRelRows(kinship.inHerdRelatives, false)}</tbody>
                      </table>`
                }
              </div>

              <div class="sub-card">
                <div class="sub-card-title">Noteworthy &amp; Titled Relatives Across Lineage (${kinship.noteworthyRelatives.length})</div>
                ${
                  kinship.noteworthyRelatives.length === 0
                    ? '<p class="empty-msg">No Grand Champions or Show Leg winners recorded among ancestors, siblings, or offspring.</p>'
                    : `<table class="data-table compact">
                        <thead>
                          <tr>
                            <th>Titled Relative</th>
                            <th>ID</th>
                            <th>Relationship</th>
                            <th>DOB</th>
                            <th>Current / Historical Status</th>
                            <th>Accomplishments</th>
                          </tr>
                        </thead>
                        <tbody>${renderRelRows(kinship.noteworthyRelatives, false)}</tbody>
                      </table>`
                }
              </div>`
            : ''
        }
      </div>`;

      // Sheet 3: Medical / Health History & Litters / Birthings
      const sheet3Html = options.includeHealthAndLitters
        ? `<div class="binder-sheet">
            <div class="sheet-banner">
              <div>
                <div class="sheet-kicker">DOSSIER #${dossierNumber} &middot; HEALTH, WEIGHTS &amp; ${escapeHtml(sp.birthEventLabel.toUpperCase())} HISTORY</div>
                <h3 class="sheet-title">${escapeHtml(animal.name)}${animal.tattoo ? ` <span class="mono muted">(${escapeHtml(animal.tattoo)})</span>` : ''}</h3>
              </div>
              <div class="sheet-meta-right">
                <div><strong>Care Logs:</strong> <span class="mono">${animalCareLogs.length}</span> &middot; <strong>Litters:</strong> <span class="mono">${animalBreedings.length}</span></div>
              </div>
            </div>

            <div class="sub-card">
              <div class="sub-card-title">Medical, Health, Weight &amp; Care History (${animalCareLogs.length})</div>
              ${
                animalCareLogs.length === 0
                  ? '<p class="empty-msg">No medical, weight, palpation, or care history entries logged for this animal.</p>'
                  : `<table class="data-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Log Type</th>
                          <th>Title / Treatment</th>
                          <th>Weight</th>
                          <th>Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${animalCareLogs
                          .map(
                            (l) => `<tr>
                              <td class="mono">${escapeHtml(formatReadableDate(l.dateIso))}</td>
                              <td><strong>${escapeHtml(l.type)}</strong>${l.showLegEarned ? ' (Leg)' : ''}</td>
                              <td>${escapeHtml(l.title || '—')}</td>
                              <td class="mono">${l.weightGrams > 0 ? escapeHtml(formatWeight(l.weightGrams, effectiveUnit)) : '—'}</td>
                              <td>${l.notes ? escapeMultilineHtml(l.notes) : '—'}</td>
                            </tr>`
                          )
                          .join('')}
                      </tbody>
                    </table>`
              }
            </div>

            <div class="sub-card">
              <div class="sub-card-title">${escapeHtml(sp.birthEventLabel)}s, Pairings &amp; Litter Records (${animalBreedings.length})</div>
              ${
                animalBreedings.length === 0
                  ? `<p class="empty-msg">No ${escapeHtml(sp.birthEventLabel.toLowerCase())} or breeding pairings recorded as ${escapeHtml(sp.maleLabel)} or ${escapeHtml(sp.femaleLabel)}.</p>`
                  : `<table class="data-table">
                      <thead>
                        <tr>
                          <th>Role &amp; Mate</th>
                          <th>Bred Date</th>
                          <th>Due / Actual Birth</th>
                          <th>Status</th>
                          <th>Outcome Counts</th>
                          <th>Proj. COI</th>
                          <th>Breeding Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${animalBreedings
                          .map((b) => {
                            const asSire = b.sireId === animal.id;
                            const mate = asSire
                              ? b.damId ? herdById.get(b.damId) : undefined
                              : b.sireId ? herdById.get(b.sireId) : undefined;
                            const mateLabel = mate
                              ? `${mate.name}${mate.tattoo ? ` (${mate.tattoo})` : ''}`
                              : asSire
                              ? b.damName || 'Unknown Dam'
                              : b.sireName || 'Unknown Sire';
                            const rolePrefix = asSire ? `As ${sp.maleLabel} × ` : `As ${sp.femaleLabel} × `;
                            const countsStr = [
                              `Live: ${b.liveCount}`,
                              `Still: ${b.stillbornCount}`,
                              b.fosteredCount ? `Fost: ${b.fosteredCount}` : '',
                              `Weaned: ${b.weanedCount}`,
                            ]
                              .filter(Boolean)
                              .join(' · ');
                            return `<tr>
                              <td><strong>${escapeHtml(rolePrefix + mateLabel)}</strong></td>
                              <td class="mono">${escapeHtml(formatReadableDate(b.bredDateIso))}</td>
                              <td class="mono">Due ${escapeHtml(formatReadableDate(b.expectedDueDateIso))}${b.actualBirthDateIso ? `<br />Born ${escapeHtml(formatReadableDate(b.actualBirthDateIso))}` : ''}</td>
                              <td>${escapeHtml(formatKeeperBreedingStatus(b.status, sp))}</td>
                              <td class="mono">${escapeHtml(countsStr)}</td>
                              <td class="mono">${b.projectedCoiPercent.toFixed(2)}%</td>
                              <td>${b.notes ? escapeMultilineHtml(b.notes) : '—'}</td>
                            </tr>`;
                          })
                          .join('')}
                      </tbody>
                    </table>`
              }
            </div>
          </div>`
        : '';

      // Sheet 4: Shows, Uploaded Photos + Captions, & Remaining Animal Notes
      const sheet4Html =
        options.includeShowsAndKinship || options.includePhotos || Boolean(animal.notes?.trim())
          ? `<div class="binder-sheet">
              <div class="sheet-banner">
                <div>
                  <div class="sheet-kicker">DOSSIER #${dossierNumber} &middot; SHOWS, PHOTOS &amp; SUPPLEMENTAL NOTES</div>
                  <h3 class="sheet-title">${escapeHtml(animal.name)}${animal.tattoo ? ` <span class="mono muted">(${escapeHtml(animal.tattoo)})</span>` : ''}</h3>
                </div>
                <div class="sheet-meta-right">
                  <div><strong>Reg #:</strong> <span class="mono">${escapeHtml(animal.registrationNumber || 'Unregistered')}</span></div>
                  <div><strong>Grand Champion:</strong> <span class="mono">${escapeHtml(formatGrandChampionNumber(animal.grandChampionNumber) || '—')}</span> &middot; <strong>Legs:</strong> <span class="mono">${escapeHtml(formatLegCount(animalShowSummary.effectiveLegs))}</span></div>
                </div>
              </div>

              ${
                options.includeShowsAndKinship
                  ? `<div class="sub-card">
                      <div class="sub-card-title">Show Winnings, Show Legs &amp; E-Leg Vault</div>
                      <div class="reg-summary-bar">
                        <span><strong>Registration #:</strong> <span class="mono">${escapeHtml(animal.registrationNumber || 'Unregistered')}</span></span>
                        <span><strong>GC Progress:</strong> <span class="mono">${escapeHtml(animalShowSummary.gcProgress.statusLabel)}</span></span>
                        ${animalShowSummary.awardsSummaryText ? `<span><strong>Awards:</strong> <span class="mono">${escapeHtml(animalShowSummary.awardsSummaryText)}</span></span>` : ''}
                        ${animalShowSummary.totalPoints > 0 ? `<span><strong>Points:</strong> <span class="mono">${animalShowSummary.totalPoints}</span></span>` : ''}
                      </div>
                      ${
                        showLegLogs.length === 0 && animalShows.length === 0
                          ? '<p class="empty-msg">No show events or show leg winnings recorded yet.</p>'
                          : `<table class="data-table compact">
                              <thead>
                                <tr>
                                  <th>Date</th>
                                  <th>Show / Event</th>
                                  <th>Placement &amp; Awards</th>
                                  <th>Legs / Pts</th>
                                  <th>Judge &amp; Notes</th>
                                </tr>
                              </thead>
                              <tbody>
                                ${animalShows
                                  .map((sh) => {
                                    const res = (sh.results ?? []).find((r) => r.animalId === animal.id);
                                    const placementParts = [
                                      res?.classPlacement ? escapeHtml(res.classPlacement) : '',
                                      res && res.awards.length > 0 ? `<strong>${escapeHtml(res.awards.join(', '))}</strong>` : '',
                                    ].filter(Boolean);
                                    const legsPtsParts = [
                                      res && res.legsEarned > 0 ? `${res.legsEarned} Leg${res.legsEarned === 1 ? '' : 's'}` : '',
                                      res?.pointsEarned && res.pointsEarned > 0 ? `${res.pointsEarned} pts` : '',
                                      res?.legCertificateNumber ? `Cert #${res.legCertificateNumber}` : '',
                                    ].filter(Boolean);
                                    const judgeNoteParts = [
                                      res?.judgeName ? `Judge: ${escapeHtml(res.judgeName)}` : '',
                                      res?.judgeNotes ? escapeMultilineHtml(res.judgeNotes) : '',
                                      !res?.judgeNotes && sh.notes ? escapeMultilineHtml(sh.notes) : '',
                                    ].filter(Boolean);
                                    return `<tr>
                                      <td class="mono">${escapeHtml(formatReadableDate(sh.eventDateIso))}</td>
                                      <td><strong>${escapeHtml(sh.name)}</strong><div class="muted small">${escapeHtml([sh.sanctioningBody, sh.location].filter(Boolean).join(' · ') || '—')}</div></td>
                                      <td>${placementParts.length > 0 ? placementParts.join(' &middot; ') : 'Entered on roster'}</td>
                                      <td class="mono">${legsPtsParts.length > 0 ? escapeHtml(legsPtsParts.join(' · ')) : '—'}</td>
                                      <td>${judgeNoteParts.length > 0 ? judgeNoteParts.join('<br />') : '—'}</td>
                                    </tr>`;
                                  })
                                  .join('')}
                                ${showLegLogs
                                  .map(
                                    (l) => `<tr>
                                      <td class="mono">${escapeHtml(formatReadableDate(l.dateIso))}</td>
                                      <td><strong>${escapeHtml(l.title || 'Show / Leg Log')}</strong><div class="muted small">Care Log Entry</div></td>
                                      <td>${l.showLegEarned ? '<strong>Leg Earned</strong>' : 'Show Log'}</td>
                                      <td class="mono">${l.showLegEarned ? '1 Leg' : '—'}</td>
                                      <td>${l.notes ? escapeMultilineHtml(l.notes) : '—'}</td>
                                    </tr>`
                                  )
                                  .join('')}
                              </tbody>
                            </table>`
                      }
                      ${
                        animalShowSummary.eLegAttachments.length > 0
                          ? options.includePhotos
                            ? `<div class="photo-grid" style="margin-top:8px;">
                                ${animalShowSummary.eLegAttachments
                                  .map((att, idx) => {
                                    const safeUrl = binderPhotoUrl(att, options.preferThumbnails);
                                    return `<figure class="photo-card">
                                      ${safeUrl ? `<img src="${safeUrl}" alt="${escapeHtml(att.caption || `${animal.name} E-Leg ${idx + 1}`)}" />` : ''}
                                      <figcaption>
                                        <div class="photo-label">E-Leg #${idx + 1} &middot; ${escapeHtml(att.showName)} (${escapeHtml(formatReadableDate(att.eventDateIso))})</div>
                                        <div class="photo-caption">${att.legCertificateNumber ? `Cert #${escapeHtml(att.legCertificateNumber)} &middot; ` : ''}${att.caption ? escapeHtml(att.caption) : escapeHtml(att.fileName)}</div>
                                      </figcaption>
                                    </figure>`;
                                  })
                                  .join('')}
                              </div>`
                            : `<p class="empty-msg" style="margin-top:6px;">${animalShowSummary.eLegAttachments.length} E-Leg certificate photo(s) attached (image rendering disabled by preview setting).</p>`
                          : ''
                      }
                    </div>`
                  : ''
              }

              <div class="sub-card">
                <div class="sub-card-title">Uploaded Photographs &amp; Photo Notes (${animalPhotos.length})</div>
                ${
                  animalPhotos.length === 0
                    ? '<p class="empty-msg">No uploaded photographs attached to this animal.</p>'
                    : !options.includePhotos
                    ? `<p class="empty-msg">Image rendering disabled by preview setting (${animalPhotos.length} photo caption${animalPhotos.length === 1 ? '' : 's'} summarized): ${escapeHtml(
                        animalPhotos
                          .map((p, pIdx) => `#${pIdx + 1}${p.caption ? `: ${p.caption}` : ''}`)
                          .join(' | ')
                      )}</p>`
                    : `<div class="photo-grid">
                        ${animalPhotos
                          .map((p, pIdx) => {
                            const safeUrl = binderPhotoUrl(p, options.preferThumbnails);
                            return `<figure class="photo-card">
                              ${safeUrl ? `<img src="${safeUrl}" alt="${escapeHtml(p.caption || `${animal.name} photo ${pIdx + 1}`)}" />` : ''}
                              <figcaption>
                                <div class="photo-label">Photo #${pIdx + 1}${p.isPrimary ? ' (Primary Cover)' : ''}${p.originalFileName ? ` &middot; <span class="mono">${escapeHtml(p.originalFileName)}</span>` : ''}</div>
                                <div class="photo-caption">${p.caption ? escapeMultilineHtml(p.caption) : '<span class="muted">No photo notes entered.</span>'}</div>
                              </figcaption>
                            </figure>`;
                          })
                          .join('')}
                      </div>`
                }
              </div>

              <div class="sub-card">
                <div class="sub-card-title">Additional / General Profile Notes</div>
                <div class="prose-note">${
                  animal.notes && animal.notes.trim()
                    ? escapeMultilineHtml(animal.notes.trim())
                    : '<span class="muted">No additional general notes recorded on this animal&rsquo;s profile.</span>'
                }</div>
              </div>
            </div>`
          : '';

      return `<article class="animal-dossier">
        ${sheet1Html}
        ${sheet2Html}
        ${sheet3Html}
        ${sheet4Html}
      </article>`;
    })
    .join('\n');
}

