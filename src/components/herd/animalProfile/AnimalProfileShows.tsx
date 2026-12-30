/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The show honors, Grand Champion progress and e-leg certificates.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section of `src/components/herd/AnimalProfileView.tsx`, moved verbatim to
 * `src/components/herd/animalProfile/AnimalProfileShows.tsx`.
 */
import { Award } from 'lucide-react';
import { formatLegCount } from '@askkim/pedigree-shows/showResults';
import { formatReadableDate } from '../../../domain/models';
import { ModuleOwned } from '../../ModuleOwned';
import type { AnimalProfileViewDeps } from './types';
import { CLASSES } from './classes';
import { BUTTON_PROPS, ICON_PROPS } from './helpers';

export function renderAnimalProfileShows(
  deps: AnimalProfileViewDeps,
  activeAnimal: AnimalProfileViewDeps['activeAnimal'],
  activeAnimalShowSummary: AnimalProfileViewDeps['activeAnimalShowSummary']
) {
  return (
    /* Show Honors, Grand Champion Progress & E-Leg Vault.
        The summary itself is read UNGATED on purpose (plan row `profile-crosstalk`): a breeder with
        `shows` or `e-legs` switched off still sees the legs and awards their animal earned. Only
        the write/open affordance — opening a certificate full-screen — belongs to `e-legs`, so the
        vault's thumbnails become plain markers while that module is hidden. */
    activeAnimalShowSummary &&
      (activeAnimalShowSummary.showsEntered > 0 ||
        activeAnimalShowSummary.effectiveLegs > 0 ||
        Boolean(activeAnimal.grandChampionNumber) ||
        activeAnimalShowSummary.eLegAttachments.length > 0) && (
        <div className={CLASSES.h}>
          <div className={CLASSES.g}>
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[var(--workspace-sage)]" {...ICON_PROPS} />
              <span>Show Honors, GC Progress &amp; E-Leg Certificates</span>
            </h3>
            <span
              className={`px-2 py-0.5 rounded-lg text-xs font-mono font-semibold ${
                activeAnimalShowSummary.gcProgress.isGrandChampion ||
                activeAnimalShowSummary.gcProgress.isEligible
                  ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                  : 'bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-ink)]'
              }`}
            >
              {activeAnimalShowSummary.gcProgress.statusLabel}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
              <span>
                Shows: <strong>{activeAnimalShowSummary.showsEntered}</strong>
                {activeAnimalShowSummary.awardsSummaryText
                  ? ` · Awards: ${activeAnimalShowSummary.awardsSummaryText}`
                  : ''}
                {activeAnimalShowSummary.totalPoints > 0
                  ? ` · Points: ${activeAnimalShowSummary.totalPoints}`
                  : ''}
              </span>
              <span className={CLASSES.d}>
                {activeAnimalShowSummary.gcProgress.progressPercent}% toward{' '}
                {activeAnimalShowSummary.gcProgress.legsTarget}-leg GC
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] overflow-hidden">
              <div
                className="h-full bg-[var(--workspace-sage)] transition-all"
                style={{
                  width: `${activeAnimalShowSummary.gcProgress.progressPercent}%`,
                }}
              />
            </div>
          </div>

          {activeAnimalShowSummary.entries.length > 0 && (
            <div className="space-y-2 text-xs">
              {activeAnimalShowSummary.entries.map((entry) => (
                <div
                  key={entry.showId}
                  className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-1"
                >
                  <div className={CLASSES.g}>
                    <div className={CLASSES.i}>
                      {entry.showName}{' '}
                      <span className="font-normal text-[var(--workspace-muted)]">
                        · {entry.sanctioningBody} · {formatReadableDate(entry.eventDateIso)}
                        {entry.location ? ` · ${entry.location}` : ''}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {entry.result?.classPlacement && (
                        <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-medium text-[10.5px]">
                          {entry.result.classPlacement}
                        </span>
                      )}
                      {entry.result?.awards.map((code) => (
                        <span
                          key={code}
                          className="px-1.5 py-0.5 rounded bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] font-mono font-semibold text-[10px]"
                        >
                          {code}
                        </span>
                      ))}
                      {(entry.result?.legsEarned ?? 0) > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-terracotta)] font-mono font-semibold text-[10px]">
                          +{formatLegCount(entry.result?.legsEarned ?? 0)}
                        </span>
                      )}
                      {(entry.result?.pointsEarned ?? 0) > 0 && (
                        <span className="font-mono text-[10.5px] text-[var(--workspace-muted)]">
                          {entry.result?.pointsEarned ?? 0} pts
                        </span>
                      )}
                    </div>
                  </div>
                  {(entry.result?.judgeName ||
                    entry.result?.legCertificateNumber ||
                    entry.result?.judgeNotes) && (
                    <div className={CLASSES.l}>
                      {entry.result.judgeName ? `Judge: ${entry.result.judgeName}` : ''}
                      {entry.result.judgeName && entry.result.legCertificateNumber
                        ? ' · '
                        : ''}
                      {entry.result.legCertificateNumber
                        ? `Cert #${entry.result.legCertificateNumber}`
                        : ''}
                      {(entry.result.judgeName || entry.result.legCertificateNumber) &&
                      entry.result.judgeNotes
                        ? ' — '
                        : ''}
                      {entry.result.judgeNotes}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeAnimalShowSummary.eLegAttachments.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[var(--workspace-muted)]">
                E-Leg Certificates ({activeAnimalShowSummary.eLegAttachments.length})
              </div>
              <ModuleOwned moduleId="e-legs" label="E-Leg certificate viewer">
              <div className="flex flex-wrap gap-2">
                {activeAnimalShowSummary.eLegAttachments.map((att) => (
                  <button
                    key={att.id}
                    {...BUTTON_PROPS}
                    onClick={() =>
                      deps.setELegLightbox({
                        imageUrl: att.dataUrl || att.thumbnailDataUrl,
                        title: `${activeAnimal.name} — ${att.showName}`,
                        subtitle: [
                          att.caption || att.fileName,
                          att.legCertificateNumber
                            ? `Cert #${att.legCertificateNumber}`
                            : '',
                          formatReadableDate(att.eventDateIso),
                        ]
                          .filter(Boolean)
                          .join(' · '),
                      })
                    }
                    className="group w-20 rounded-xl overflow-hidden border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:border-[var(--workspace-sage)] text-left"
                  >
                    <img
                      src={att.thumbnailDataUrl || att.dataUrl}
                      alt={att.caption || att.fileName}
                      className="w-full h-16 object-cover"
                    />
                    <div className="px-1.5 py-1 text-[10px] truncate text-[var(--workspace-muted)]">
                      {att.caption || att.showName}
                    </div>
                  </button>
                ))}
              </div>
              </ModuleOwned>
            </div>
          )}
        </div>
      )
  );
}
