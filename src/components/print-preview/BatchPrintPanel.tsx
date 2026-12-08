/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The batch-print bar: layout picker, paper mode, cut lines, genotypes, weights, photos, QR codes and the breeder footer.
 * PART 2 — FOR AI / DEVELOPERS: A `Pick` of `PrintPreviewBindings` over the modal's untouched batch options markup; the layout spec is resolved here from the same `getBatchPrintLayoutSpec` the modal used.
 */
import { Loader2 } from 'lucide-react';
import {
  BATCH_PRINT_LAYOUTS,
  getBatchPrintLayoutSpec,
} from '../../domain/batchPrint';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { ModuleOwned } from '../ModuleOwned';
import type { PrintPreviewBindings } from './printPreviewTypes';

export type BatchPrintPanelProps = Pick<
  PrintPreviewBindings,
  | 'batchAnimalCount'
  | 'batchPageCount'
  | 'batchPhotoHydrating'
  | 'batchPrintOptions'
  | 'onChangeBatchPrintOptions'
>;

export function BatchPrintPanel(props: BatchPrintPanelProps) {
  const {
    batchAnimalCount,
    batchPageCount,
    batchPhotoHydrating,
    batchPrintOptions,
    onChangeBatchPrintOptions,
  } = props;

  if (!batchPrintOptions || !onChangeBatchPrintOptions) {
    return null;
  }

  // Each card layout follows the module that owns it: the plain sheet is `cage-cards`, the QR sheet
  // `qr-codes`. The QR path always opens with its own layout, so the picker never rests on a layout
  // whose module is hidden.
  const availableLayouts = BATCH_PRINT_LAYOUTS.filter((spec) => {
    if (spec.id === 'cage_cards') return isAppRouteEnabled('cage-cards');
    if (spec.id === 'qr_cards') return isAppRouteEnabled('qr-codes');
    return true;
  });
  const activeSpec = getBatchPrintLayoutSpec(batchPrintOptions.layout);
  const showCutLinesToggle =
    activeSpec.supportsCutLines &&
    !(
      batchPrintOptions.layout === 'photo_cards_4x6' &&
      batchPrintOptions.photoCardPaperMode === 'photo_4x6'
    );

  return (
            <div className="px-3 sm:px-5 py-2.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/80 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="group"
                  aria-label="Batch print layout"
                  className="inline-flex flex-wrap items-center p-0.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] gap-0.5"
                >
                  {availableLayouts.map((spec) => (
                    <button
                      key={spec.id}
                      type="button"
                      aria-pressed={batchPrintOptions.layout === spec.id}
                      title={spec.description}
                      onClick={() =>
                        onChangeBatchPrintOptions({
                          ...batchPrintOptions,
                          layout: spec.id,
                        })
                      }
                      className={`min-h-[30px] px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                        batchPrintOptions.layout === spec.id
                          ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold'
                          : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                      }`}
                    >
                      {spec.shortLabel}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 font-mono tabular-nums text-[11px] text-[var(--workspace-muted)]">
                  <span>
                    {batchAnimalCount} animal{batchAnimalCount === 1 ? '' : 's'} &middot;{' '}
                    {batchPageCount} page{batchPageCount === 1 ? '' : 's'}
                  </span>
                  {batchPhotoHydrating && (
                    <span className="inline-flex items-center gap-1 text-[var(--workspace-sage)] font-sans">
                      <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                      Loading photos...
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
                {activeSpec.supportsGenerations && (
                  <div
                    role="group"
                    aria-label="Batch pedigree depth"
                    className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)]"
                  >
                    <span className="px-1.5 text-[11px] text-[var(--workspace-muted)]">Depth:</span>
                    {([3, 4, 5, 6] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        aria-pressed={batchPrintOptions.generations === g}
                        onClick={() =>
                          onChangeBatchPrintOptions({
                            ...batchPrintOptions,
                            generations: g,
                          })
                        }
                        className={`min-h-[26px] px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold transition-colors ${
                          batchPrintOptions.generations === g
                            ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                            : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                        }`}
                      >
                        {g}G
                      </button>
                    ))}
                  </div>
                )}

                {activeSpec.supportsPaperMode && (
                  <div
                    role="group"
                    aria-label="4x6 photo card paper layout"
                    className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)]"
                  >
                    <button
                      type="button"
                      aria-pressed={batchPrintOptions.photoCardPaperMode === 'letter_2up'}
                      onClick={() =>
                        onChangeBatchPrintOptions({
                          ...batchPrintOptions,
                          photoCardPaperMode: 'letter_2up',
                        })
                      }
                      className={`min-h-[26px] px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                        batchPrintOptions.photoCardPaperMode === 'letter_2up'
                          ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] font-semibold'
                          : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                      }`}
                    >
                      2-Up Letter Sheet
                    </button>
                    <button
                      type="button"
                      aria-pressed={batchPrintOptions.photoCardPaperMode === 'photo_4x6'}
                      onClick={() =>
                        onChangeBatchPrintOptions({
                          ...batchPrintOptions,
                          photoCardPaperMode: 'photo_4x6',
                        })
                      }
                      className={`min-h-[26px] px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                        batchPrintOptions.photoCardPaperMode === 'photo_4x6'
                          ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] font-semibold'
                          : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                      }`}
                    >
                      Direct 4×6 Paper
                    </button>
                  </div>
                )}

                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={batchPrintOptions.includePhotos}
                    onChange={(e) =>
                      onChangeBatchPrintOptions({
                        ...batchPrintOptions,
                        includePhotos: e.target.checked,
                      })
                    }
                    className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                  />
                  <span>Include Photos</span>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={batchPrintOptions.showWeights}
                    onChange={(e) =>
                      onChangeBatchPrintOptions({
                        ...batchPrintOptions,
                        showWeights: e.target.checked,
                      })
                    }
                    className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                  />
                  <span>Show Weights</span>
                </label>

                {activeSpec.supportsQrCode &&
                  batchPrintOptions.layout !== 'qr_cards' &&
                  isAppRouteEnabled('qr-codes') && (
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={batchPrintOptions.includeQrCodes}
                      onChange={(e) =>
                        onChangeBatchPrintOptions({
                          ...batchPrintOptions,
                          includeQrCodes: e.target.checked,
                        })
                      }
                      className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                    />
                    <span>QR Profile Codes</span>
                  </label>
                )}

                {showCutLinesToggle && (
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={batchPrintOptions.includeCutLines}
                      onChange={(e) =>
                        onChangeBatchPrintOptions({
                          ...batchPrintOptions,
                          includeCutLines: e.target.checked,
                        })
                      }
                      className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                    />
                    <span>Cut Guides</span>
                  </label>
                )}

                <ModuleOwned moduleId="genetics" label="Include Coat Genotypes">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={batchPrintOptions.showGenotypes}
                      onChange={(e) =>
                        onChangeBatchPrintOptions({
                          ...batchPrintOptions,
                          showGenotypes: e.target.checked,
                        })
                      }
                      className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                    />
                    <span>Include Coat Genotypes (Unverified · Under Dev)</span>
                  </label>
                </ModuleOwned>

                {activeSpec.supportsBreederFooter && (
                  <>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={batchPrintOptions.showBreederFooter}
                        onChange={(e) =>
                          onChangeBatchPrintOptions({
                            ...batchPrintOptions,
                            showBreederFooter: e.target.checked,
                          })
                        }
                        className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                      />
                      <span>Breeder Footer</span>
                    </label>

                    {batchPrintOptions.showBreederFooter && (
                      <input
                        type="text"
                        value={batchPrintOptions.breederContactLine}
                        onChange={(e) =>
                          onChangeBatchPrintOptions({
                            ...batchPrintOptions,
                            breederContactLine: e.target.value,
                          })
                        }
                        placeholder="Optional breeder website or contact footer line..."
                        aria-label="Optional breeder website or contact footer line"
                        className="flex-1 min-w-[200px] min-h-[30px] px-2.5 py-0.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-ink)] placeholder:text-[var(--workspace-muted)]"
                      />
                    )}
                  </>
                )}
              </div>
            </div>

  );
}
