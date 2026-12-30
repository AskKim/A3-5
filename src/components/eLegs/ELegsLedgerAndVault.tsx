/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The E-Legs ledger filters, rows, certificate upload panel and certificate lightbox, moved from ELegsScreen.tsx.
 *
 * PART 1 — FOR HUMANS: The E-Legs ledger filters, rows, certificate upload panel and certificate lightbox, moved from ELegsScreen.tsx.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */

import { Check, Loader2 } from 'lucide-react';
import { formatReadableDate } from '../../domain/models';
import { CertificateLightbox } from '../speciesDashboard/CertificateLightbox';
import { ELegsLegRow } from './ELegsLegRow';
import type { ELegsScreenState } from './useELegsScreen';

export function ELegsLedgerAndVault({ state }: { state: ELegsScreenState }) {
  const { filterAnnouncement, vaultFilter, filterCounts, selectVaultFilter, filteredRows, rows, speciesProfile, openHerd, addRabbit, animals, uploadAnimalId, uploadShow, closeUpload, uploadShows, uploadShowSelectRef, uploadShowId, setUploadShowId, fileInputRef, uploadPanelRef, uploadError, uploadBusy, remainingSlots, pendingCertificates, setPendingCertificates, handleUploadFiles, saveCertificates, baseId, lightbox, closeLightbox, lightboxRef } = state;
  return (
    <>
      {rows.length === 0 ? (
        <div className="p-5 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl text-sm text-[var(--workspace-muted)] space-y-3">
          <p>No animals yet for {speciesProfile.name}. Add one in the herd first.</p>
          <div className="flex flex-wrap items-center gap-2">
            {openHerd && (
              <button
                type="button"
                onClick={openHerd}
                className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5"
              >
                Open Herd
              </button>
            )}
            {animals.length === 0 && addRabbit && (
              <button
                type="button"
                onClick={addRabbit}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                Add Rabbit
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="sr-only" role="status" aria-live="polite">
            {filterAnnouncement}
          </div>
          <div
            role="group"
            aria-label="Filter legs by missing details"
            className="flex flex-wrap items-center gap-2 max-w-full"
          >
            {(
              [
                ['all', `All (${filterCounts.all})`],
                ['missing-photo', `Missing Photo (${filterCounts.missingPhoto})`],
                ['missing-cert', `Missing Cert # (${filterCounts.missingCert})`],
              ] as const
            ).map(([mode, label]) => {
              const active = vaultFilter === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectVaultFilter(mode)}
                  className={`min-h-11 min-w-11 px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] focus-visible:ring-offset-1 ${
                    active
                      ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] font-semibold'
                      : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  {active && (
                    <Check
                      className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {filteredRows.length === 0 ? (
            <div className="p-5 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[var(--workspace-muted)]">
                {vaultFilter === 'missing-photo'
                  ? 'All logged legs have a certificate photo attached.'
                  : 'All logged legs have a certificate number.'}
              </p>
              <button
                type="button"
                onClick={() => selectVaultFilter('all')}
                className="min-h-11 min-w-11 px-3.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] focus-visible:ring-offset-1"
              >
                Show all
              </button>
            </div>
          ) : (
            <section
              aria-label="Leg ledger"
              className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl divide-y divide-[var(--workspace-border)]"
            >
              {filteredRows.map((row) => (
                <ELegsLegRow key={row.animal.id} state={state} row={row} />
              ))}
            </section>
          )}
        </div>
      )}

      {uploadAnimalId && uploadShow && (
        <section
          ref={uploadPanelRef}
          aria-label="Add an E-Leg certificate"
          className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">
              Add certificate —{' '}
              {animals.find((animal) => animal.id === uploadAnimalId)?.name || 'animal'}
            </h2>
            <button
              type="button"
              onClick={closeUpload}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] text-xs font-medium"
            >
              Close
            </button>
          </div>
          <label className="text-[11px] font-semibold flex flex-col gap-1">
            Show
            <select
              ref={uploadShowSelectRef}
              value={uploadShowId}
              onChange={(event) => setUploadShowId(event.target.value)}
              className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
            >
              {uploadShows.map((show) => (
                <option key={show.id} value={show.id}>
                  {show.name}
                  {show.eventDateIso ? ` — ${formatReadableDate(show.eventDateIso)}` : ''}
                </option>
              ))}
            </select>
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            aria-label="Certificate photos"
            aria-invalid={Boolean(uploadError) || undefined}
            aria-describedby={uploadError ? `${baseId}-cert-error` : undefined}
            disabled={uploadBusy || remainingSlots - pendingCertificates.length <= 0}
            onChange={(event) => void handleUploadFiles(event.target.files)}
            className="text-xs block w-full max-w-full min-w-0 sm:w-auto min-h-[44px]"
          />
          <p className="text-[11px] text-[var(--workspace-muted)]">
            {remainingSlots - pendingCertificates.length} slot
            {remainingSlots - pendingCertificates.length === 1 ? '' : 's'} left for this animal at
            this show. Photos are shrunk before they are stored.
          </p>
          {pendingCertificates.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {pendingCertificates.map((entry) => (
                <div key={entry.attachment.id} className="flex flex-col items-center gap-1">
                  <img
                    src={entry.attachment.thumbnailDataUrl}
                    alt={entry.attachment.fileName}
                    className="w-14 h-14 object-cover rounded-lg border border-[var(--workspace-border)]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPendingCertificates((prev) =>
                        prev.filter((item) => item.attachment.id !== entry.attachment.id)
                      )
                    }
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[10px] text-[var(--workspace-danger)]"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
          {uploadError && (
            <p
              id={`${baseId}-cert-error`}
              role="alert"
              className="text-[11px] text-[var(--workspace-danger)]"
            >
              {uploadError}
            </p>
          )}
          <button
            type="button"
            onClick={() => void saveCertificates()}
            disabled={uploadBusy || pendingCertificates.length === 0}
            className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-white text-xs font-semibold disabled:opacity-60 inline-flex items-center gap-1.5"
          >
            {uploadBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : null}
            {uploadBusy ? 'Processing…' : 'Save certificate'}
          </button>
        </section>
      )}

      {lightbox && (
        <CertificateLightbox
          eLegLightbox={lightbox}
          closeELegLightbox={closeLightbox}
          eLegLightboxRef={lightboxRef}
        />
      )}
    </>
  );
}
