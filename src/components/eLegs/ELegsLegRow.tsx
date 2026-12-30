/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * One animal row in the E-Legs ledger, moved from ELegsScreen.tsx.
 *
 * PART 1 — FOR HUMANS: One animal row in the E-Legs ledger, with leg counts and certificate actions; moved from ELegsScreen.tsx.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */

import { Plus, Upload } from 'lucide-react';
import { formatLegCount } from '@askkim/pedigree-shows/showResults';
import { formatReadableDate } from '../../domain/models';
import type { LegRow } from './eLegsRows';
import type { ELegsScreenState } from './useELegsScreen';

export function ELegsLegRow({ state, row }: { state: ELegsScreenState; row: LegRow }) {
  const { baseId, today, loggingAnimalId, openLogForm, closeLogForm, submitLeg, legDateIso, setLegDateIso, legNote, setLegNote, formError, logSubmitLock, onOpenAnimal, vaultViewsOpen, enteredShowsFor, openUpload, addCertButtonRefs, setLightbox } = state;
  const panelId = `${baseId}-log-${row.animal.id}`;
  return (
      <article key={row.animal.id} className="p-3 sm:px-4 space-y-2">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <button
          type="button"
          onClick={() => onOpenAnimal(row.animal.id)}
          className="min-h-[28px] text-sm font-semibold text-[var(--workspace-ink)] underline-offset-2 hover:underline text-left"
        >
          {row.animal.name}
        </button>
        <div className="text-[11px] text-[var(--workspace-muted)] flex flex-wrap gap-1.5">
          <span className="font-mono">{row.animal.tattoo || 'No ID'}</span>
          <span>·</span>
          <span>{row.statusLabel}</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-1.5 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] font-mono text-[10px] font-semibold">
          {formatLegCount(row.effectiveLegs)}
        </span>
        <button
          type="button"
          aria-expanded={loggingAnimalId === row.animal.id}
          aria-controls={panelId}
          onClick={() =>
            loggingAnimalId === row.animal.id
              ? closeLogForm()
              : openLogForm(row.animal.id)
          }
          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Log a leg
        </button>
      </div>
    </div>

    <div
      className="h-1.5 rounded-full bg-[var(--workspace-subtle)] overflow-hidden"
      role="progressbar"
      aria-label={`${row.animal.name} legs toward ${row.legsTarget}`}
      aria-valuemin={0}
      aria-valuemax={row.legsTarget}
      aria-valuenow={Math.min(row.effectiveLegs, row.legsTarget)}
    >
      <div
        className="h-full bg-[var(--workspace-sage)]"
        style={{ width: `${row.progressPercent}%` }}
      />
    </div>

    <div className="text-[11px] text-[var(--workspace-muted)] flex flex-wrap gap-x-3 gap-y-1">
      <span>
        Judges: {row.judgeNames.length > 0 ? row.judgeNames.join(', ') : 'none yet'}
      </span>
      <span>
        Certificates:{' '}
        {row.certificateNumbers.length > 0
          ? row.certificateNumbers.map((cert) => `#${cert}`).join(', ')
          : 'none yet'}
      </span>
    </div>

    <div className="flex flex-wrap items-center gap-2">
      {row.attachments.length === 0 ? (
        <span className="text-[11px] text-[var(--workspace-muted)]">
          No E-Leg certificates stored.
        </span>
      ) : (
        row.attachments.map((attachment) => {
          const checkKey = `${attachment.showId}-${attachment.id}`;
          const check = row.attachmentChecks[checkKey];
          if (check && !check.valid) {
            return (
              <div
                key={checkKey}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] text-[11px] text-[var(--workspace-terracotta)] max-w-full break-words"
              >
                {attachment.fileName}: {check.reason ?? 'Invalid certificate photo.'}
              </div>
            );
          }
          return (
            <button
              key={checkKey}
              type="button"
              onClick={() =>
                setLightbox({
                  imageUrl: attachment.dataUrl || attachment.thumbnailDataUrl,
                  title: `${row.animal.name} — ${attachment.showName}`,
                  subtitle: [
                    attachment.legCertificateNumber
                      ? `Cert #${attachment.legCertificateNumber}`
                      : '',
                    attachment.eventDateIso
                      ? formatReadableDate(attachment.eventDateIso)
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · '),
                })
              }
              className="min-h-[56px] min-w-[56px] rounded-lg border border-[var(--workspace-border)] overflow-hidden"
              aria-label={`View E-Leg certificate for ${row.animal.name} at ${attachment.showName}`}
            >
              {/* DEFECT "NO ALT": this certificate thumbnail was the one image in the app
                  with no alt text; the button's aria-label still names the action, and
                  this names the picture it opens. */}
              <img
                src={attachment.thumbnailDataUrl}
                alt={`${row.animal.name} E-Leg certificate, ${attachment.showName}`}
                className="w-14 h-14 object-cover"
              />
            </button>
          );
        })
      )}
      {vaultViewsOpen && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            ref={(node) => {
              addCertButtonRefs.current[row.animal.id] = node;
            }}
            onClick={() => openUpload(row)}
            disabled={enteredShowsFor(row.animal.id).length === 0}
            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Add certificate
          </button>
          {enteredShowsFor(row.animal.id).length === 0 && (
            <p className="text-[11px] text-[var(--workspace-muted)]">
              No certificate is in the vault yet. Add a certificate after you enter this animal in a show.
            </p>
          )}
        </div>
      )}
    </div>

    {loggingAnimalId === row.animal.id && (
      <div
        id={panelId}
        className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2"
      >
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-[11px] font-semibold flex flex-col gap-1">
            Show date
            <input
              type="date"
              value={legDateIso ?? today}
              onChange={(event) => setLegDateIso(event.target.value)}
              aria-invalid={formError === 'Pick the show date first.' || undefined}
              aria-describedby={formError ? `${panelId}-error` : undefined}
              className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
            />
          </label>
          <label className="text-[11px] font-semibold flex flex-col gap-1 flex-1 min-w-[160px]">
            Judge, club or certificate number (optional)
            <input
              type="text"
              value={legNote}
              onChange={(event) => setLegNote(event.target.value)}
              aria-describedby={formError ? `${panelId}-error` : undefined}
              className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]"
            />
          </label>
        </div>
        {formError && (
          <p
            id={`${panelId}-error`}
            role="alert"
            className="text-[11px] text-[var(--workspace-danger)]"
          >
            {formError}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void submitLeg(row.animal)}
            disabled={logSubmitLock.isSubmitting}
            className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-white text-xs font-semibold disabled:opacity-60"
          >
            {logSubmitLock.isSubmitting ? 'Saving…' : 'Save leg'}
          </button>
          <button
            type="button"
            onClick={closeLogForm}
            className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] text-xs font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    )}
  </article>
  );
}
