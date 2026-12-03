/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The binder bar: cover/signature, species overview, health and litters, shows and kinship, photos, colour mode and the archived switch.
 * PART 2 — FOR AI / DEVELOPERS: A `Pick` of `PrintPreviewBindings` over the modal's untouched binder options markup; the option object and handler stay the modal's.
 */
import type { PrintPreviewBindings } from './printPreviewTypes';

export type BinderOptionsPanelProps = Pick<
  PrintPreviewBindings,
  | 'binderArchivedCount'
  | 'binderPrintOptions'
  | 'onChangeBinderPrintOptions'
>;

export function BinderOptionsPanel(props: BinderOptionsPanelProps) {
  const { binderArchivedCount = 0, binderPrintOptions, onChangeBinderPrintOptions } = props;

  if (!binderPrintOptions || !onChangeBinderPrintOptions) {
    return null;
  }

  return (
          <div className="px-3 sm:px-5 py-2.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/80 space-y-2 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Color vs Ink Saver Mode (Paper is always locked #FFFFFF) */}
              <div
                role="group"
                aria-label="Binder color mode"
                className="inline-flex items-center p-0.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)]"
              >
                <button
                  type="button"
                  aria-pressed={binderPrintOptions.colorMode === 'color'}
                  onClick={() =>
                    onChangeBinderPrintOptions({ ...binderPrintOptions, colorMode: 'color' })
                  }
                  className={`min-h-[30px] px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                    binderPrintOptions.colorMode === 'color'
                      ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold'
                      : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  Workspace Colors (White Paper)
                </button>
                <button
                  type="button"
                  aria-pressed={binderPrintOptions.colorMode === 'ink_saver'}
                  onClick={() =>
                    onChangeBinderPrintOptions({ ...binderPrintOptions, colorMode: 'ink_saver' })
                  }
                  className={`min-h-[30px] px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                    binderPrintOptions.colorMode === 'ink_saver'
                      ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold'
                      : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  Ink Saver (B&amp;W)
                </button>
              </div>

              {/* Active Default vs Full Archive Toggle */}
              <label className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={binderPrintOptions.includeArchived}
                  onChange={(e) =>
                    onChangeBinderPrintOptions({
                      ...binderPrintOptions,
                      includeArchived: e.target.checked,
                    })
                  }
                  className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>
                  Include Archived / Sold / Deceased
                  {binderArchivedCount > 0 ? ` (${binderArchivedCount})` : ''}
                </span>
              </label>

              {/* Pedigree Depth */}
              <div
                role="group"
                aria-label="Binder pedigree depth"
                className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)]"
              >
                <span className="px-1.5 text-[11px] text-[var(--workspace-muted)]">Pedigree:</span>
                {([3, 4, 5, 6] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={binderPrintOptions.generations === g}
                    onClick={() =>
                      onChangeBinderPrintOptions({ ...binderPrintOptions, generations: g })
                    }
                    className={`min-h-[28px] px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold transition-colors ${
                      binderPrintOptions.generations === g
                        ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                        : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                    }`}
                  >
                    {g}G
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={binderPrintOptions.includeCoverAndSignature}
                  onChange={(e) =>
                    onChangeBinderPrintOptions({
                      ...binderPrintOptions,
                      includeCoverAndSignature: e.target.checked,
                    })
                  }
                  className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>Cover &amp; Signature Page</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={binderPrintOptions.includeSpeciesOverview}
                  onChange={(e) =>
                    onChangeBinderPrintOptions({
                      ...binderPrintOptions,
                      includeSpeciesOverview: e.target.checked,
                    })
                  }
                  className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>Index, Schedule, Cages &amp; Memo</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={binderPrintOptions.includePhotos}
                  onChange={(e) =>
                    onChangeBinderPrintOptions({
                      ...binderPrintOptions,
                      includePhotos: e.target.checked,
                    })
                  }
                  className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>Photos &amp; Captions</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={binderPrintOptions.includeHealthAndLitters}
                  onChange={(e) =>
                    onChangeBinderPrintOptions({
                      ...binderPrintOptions,
                      includeHealthAndLitters: e.target.checked,
                    })
                  }
                  className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>Medical &amp; Litters</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={binderPrintOptions.includeShowsAndKinship}
                  onChange={(e) =>
                    onChangeBinderPrintOptions({
                      ...binderPrintOptions,
                      includeShowsAndKinship: e.target.checked,
                    })
                  }
                  className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>Shows, Reg # &amp; Relatives</span>
              </label>

              {binderPrintOptions.includeCoverAndSignature && (
                <input
                  type="text"
                  value={binderPrintOptions.breederTransferNote ?? ''}
                  onChange={(e) =>
                    onChangeBinderPrintOptions({
                      ...binderPrintOptions,
                      breederTransferNote: e.target.value,
                    })
                  }
                  placeholder="Optional breeder contact / sale transfer note..."
                  aria-label="Optional breeder contact or sale transfer note"
                  className="flex-1 min-w-[200px] min-h-[30px] px-2.5 py-0.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-ink)] placeholder:text-[var(--workspace-muted)]"
                />
              )}
            </div>
          </div>

  );
}
