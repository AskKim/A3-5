/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree export bar: format switch, orientation, colours, border, layout, quick presets, genotype/weight switches and the breeder logo.
 * PART 2 — FOR AI / DEVELOPERS: A `Pick` of `PrintPreviewBindings` over the modal's untouched pedigree options markup; the option objects and handlers stay the modal's.
 */
import { useEffect, useId, useState } from 'react';
import { ChevronDown, Upload } from 'lucide-react';
import {
  PEDIGREE_BORDER_STYLES,
  PEDIGREE_COLOR_PRESETS,
  PEDIGREE_LAYOUT_PRESETS,
  PEDIGREE_QUICK_STYLE_PRESETS,
  PedigreeBorderStyleId,
  PedigreeColorPresetId,
  PedigreeLayoutPresetId,
} from '../../domain/pedigreePrintStyles';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { isModulePanelOn } from '../../app/moduleHiderIds';
import { ModuleOwned } from '../ModuleOwned';
import type { PrintPreviewBindings } from './printPreviewTypes';
import { DESKTOP_MEDIA_QUERY } from '../../domain/styleTokens';

const DESKTOP_QUERY = DESKTOP_MEDIA_QUERY;

export type PedigreeStylePanelProps = Pick<
  PrintPreviewBindings,
  | 'breederLogoDataUrl'
  | 'effectiveBreederLogoUrl'
  | 'handleUploadPreviewLogo'
  | 'logoInputRef'
  | 'logoUploading'
  | 'onChangePedigreeDocMode'
  | 'onChangePedigreePrintOptions'
  | 'onUpdateBreederLogo'
  | 'pedigreeDocMode'
  | 'pedigreePrintOptions'
>;

export function PedigreeStylePanel(props: PedigreeStylePanelProps) {
  const {
    breederLogoDataUrl,
    effectiveBreederLogoUrl,
    handleUploadPreviewLogo,
    logoInputRef,
    logoUploading,
    onChangePedigreeDocMode,
    onChangePedigreePrintOptions,
    onUpdateBreederLogo,
    pedigreeDocMode,
    pedigreePrintOptions,
  } = props;

  // Collapsed at phone width and open from `sm` up. The breakpoint decides the default; once the
  // user taps the summary row, their choice wins until the next breakpoint change.
  const [isWide, setIsWide] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(DESKTOP_QUERY).matches
      : true
  );
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const panelId = useId();
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(DESKTOP_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      setIsWide(event.matches);
      setUserOpen(null);
    };
    setIsWide(query.matches);
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);

  if (!pedigreePrintOptions || !onChangePedigreePrintOptions) {
    return null;
  }

  // The shareable card is its own export module: with it hidden the modal keeps the certificate
  // format alone, so a switch cannot leave a format button that has no module behind it.
  const pedigreeCardsEnabled = isAppRouteEnabled('pedigree-cards');

  const woolModuleVisible = isModulePanelOn('wool');
  const layoutPresets = woolModuleVisible
    ? PEDIGREE_LAYOUT_PRESETS
    : PEDIGREE_LAYOUT_PRESETS.filter((layout) => layout.id !== 'iagarb_angora');
  const quickStylePresets = woolModuleVisible
    ? PEDIGREE_QUICK_STYLE_PRESETS
    : PEDIGREE_QUICK_STYLE_PRESETS.filter((preset) => preset.layoutPreset !== 'iagarb_angora');
  const effectiveLayoutPreset =
    !woolModuleVisible && pedigreePrintOptions.layoutPreset === 'iagarb_angora'
      ? 'classic_standard'
      : (pedigreePrintOptions.layoutPreset ?? 'classic_standard');

  const open = userOpen ?? isWide;
  const isCardMode = pedigreeDocMode === 'shareable_card';
  const orientationLabel =
    (pedigreePrintOptions.orientation ?? 'landscape') === 'landscape' ? 'Landscape' : 'Portrait';
  const layoutLabel =
    layoutPresets.find((layout) => layout.id === effectiveLayoutPreset)?.label ?? 'Classic Standard';
  const activePreset = quickStylePresets.find(
    (qp) =>
      (pedigreePrintOptions.colorPreset ?? 'classic_sage') === qp.colorPreset &&
      (pedigreePrintOptions.borderStyle ?? 'classic_rule') === qp.borderStyle &&
      effectiveLayoutPreset === qp.layoutPreset
  );
  const activePresetLabel = activePreset?.label ?? 'Custom Style';
  // A preset often names its own layout, so print that name once instead of twice.
  const showsItsOwnLayout = activePresetLabel === layoutLabel;
  const summaryParts = [
    isCardMode ? 'Shareable Card' : 'Formal Certificate',
    ...(isCardMode ? [] : [orientationLabel, layoutLabel]),
    ...(showsItsOwnLayout ? [] : [activePresetLabel]),
  ];

  return (
    <section
      aria-label="Pedigree print style"
      className="border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/75"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setUserOpen(!open)}
        className={`w-full min-h-[44px] px-3 sm:px-5 py-2 flex items-center justify-between gap-2 text-left hover:bg-[var(--workspace-subtle)] ${
          open ? 'border-b border-[var(--workspace-border)]' : ''
        }`}
      >
        <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[11px] min-w-0">
          <span className="font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
            Style
          </span>
          {summaryParts.map((part, index) => (
            <span
              key={`${part}-${index}`}
              className={
                index === 0
                  ? 'font-semibold text-[var(--workspace-ink)]'
                  : 'text-[var(--workspace-muted)]'
              }
            >
              {index === 0 ? part : `· ${part}`}
            </span>
          ))}
        </span>
        <span className="flex items-center gap-1 shrink-0 text-[11px] text-[var(--workspace-muted)]">
          <span className="hidden sm:inline">{open ? 'Hide' : 'Show'}</span>
          <ChevronDown
            className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </span>
      </button>

      <div
        id={panelId}
        role="region"
        aria-label="Pedigree print style options"
        hidden={!open}
      >
          <div className="pp-style px-3 sm:px-5 py-2 flex flex-wrap items-center gap-2.5 sm:gap-3 text-xs">
            {onChangePedigreeDocMode && pedigreeCardsEnabled && (
              <div
                role="group"
                aria-label="Pedigree export format"
                className="inline-flex items-center p-0.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)]"
              >
                <button
                  type="button"
                  aria-pressed={pedigreeDocMode === 'formal_certificate'}
                  onClick={() => onChangePedigreeDocMode('formal_certificate')}
                  className={`min-h-[44px] px-2.5 py-0.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                    pedigreeDocMode === 'formal_certificate'
                      ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold'
                      : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  Formal Certificate
                </button>
                <button
                  type="button"
                  aria-pressed={pedigreeDocMode === 'shareable_card'}
                  onClick={() => onChangePedigreeDocMode('shareable_card')}
                  className={`min-h-[44px] px-2.5 py-0.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                    pedigreeDocMode === 'shareable_card'
                      ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold'
                      : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  Shareable Card (.HTML)
                </button>
              </div>
            )}

            {pedigreeDocMode !== 'shareable_card' && (
              <div
                role="group"
                aria-label="Page orientation"
                className="inline-flex items-center p-0.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)]"
              >
                <button
                  type="button"
                  aria-pressed={(pedigreePrintOptions.orientation ?? 'landscape') === 'landscape'}
                  onClick={() =>
                    onChangePedigreePrintOptions({
                      ...pedigreePrintOptions,
                      orientation: 'landscape',
                    })
                  }
                  className={`min-h-[44px] px-2.5 py-0.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                    (pedigreePrintOptions.orientation ?? 'landscape') === 'landscape'
                      ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold'
                      : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  Landscape (11&times;8.5)
                </button>
                <button
                  type="button"
                  aria-pressed={pedigreePrintOptions.orientation === 'portrait'}
                  onClick={() =>
                    onChangePedigreePrintOptions({
                      ...pedigreePrintOptions,
                      orientation: 'portrait',
                    })
                  }
                  className={`min-h-[44px] px-2.5 py-0.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                    pedigreePrintOptions.orientation === 'portrait'
                      ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold'
                      : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  Portrait (8.5&times;11)
                </button>
              </div>
            )}

            <label className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-[11px] font-medium text-[var(--workspace-muted)]">Colors:</span>
              <select
                aria-label="Pedigree print color preset"
                value={pedigreePrintOptions.colorPreset ?? 'classic_sage'}
                onChange={(e) =>
                  onChangePedigreePrintOptions({
                    ...pedigreePrintOptions,
                    colorPreset: e.target.value as PedigreeColorPresetId,
                  })
                }
                className="min-h-[44px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium"
              >
                {PEDIGREE_COLOR_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-[11px] font-medium text-[var(--workspace-muted)]">Border:</span>
              <select
                aria-label="Pedigree border style"
                value={pedigreePrintOptions.borderStyle ?? 'classic_rule'}
                onChange={(e) =>
                  onChangePedigreePrintOptions({
                    ...pedigreePrintOptions,
                    borderStyle: e.target.value as PedigreeBorderStyleId,
                  })
                }
                className="min-h-[44px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium"
              >
                {PEDIGREE_BORDER_STYLES.map((styleSpec) => (
                  <option key={styleSpec.id} value={styleSpec.id}>
                    {styleSpec.label}
                  </option>
                ))}
              </select>
            </label>

            {pedigreeDocMode !== 'shareable_card' && (
              <label className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-[11px] font-medium text-[var(--workspace-muted)]">Layout:</span>
                <select
                  aria-label="Pedigree layout preset"
                  value={effectiveLayoutPreset}
                  onChange={(e) =>
                    onChangePedigreePrintOptions({
                      ...pedigreePrintOptions,
                      layoutPreset: e.target.value as PedigreeLayoutPresetId,
                    })
                  }
                  className="min-h-[44px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium"
                >
                  {layoutPresets.map((layoutSpec) => (
                    <option key={layoutSpec.id} value={layoutSpec.id}>
                      {layoutSpec.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="inline-flex flex-wrap items-center gap-1">
              {quickStylePresets.map((qp) => {
                const isActive =
                  (pedigreePrintOptions.colorPreset ?? 'classic_sage') === qp.colorPreset &&
                  (pedigreePrintOptions.borderStyle ?? 'classic_rule') === qp.borderStyle &&
                  effectiveLayoutPreset === qp.layoutPreset;
                return (
                  <button
                    key={qp.id}
                    type="button"
                    title={qp.description}
                    onClick={() =>
                      onChangePedigreePrintOptions({
                        ...pedigreePrintOptions,
                        colorPreset: qp.colorPreset,
                        borderStyle: qp.borderStyle,
                        layoutPreset: qp.layoutPreset,
                      })
                    }
                    className={`min-h-[44px] px-2 py-0.5 rounded-md border text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)] font-semibold'
                        : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                    }`}
                  >
                    {qp.label}
                  </button>
                );
              })}
            </div>

            <label className="min-h-[44px]! inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={pedigreePrintOptions.showWeights ?? true}
                onChange={(e) =>
                  onChangePedigreePrintOptions({
                    ...pedigreePrintOptions,
                    showWeights: e.target.checked,
                  })
                }
                className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
              />
              <span>Show Weights</span>
            </label>

            {(pedigreePrintOptions.showWeights ?? true) && (
              <label
                title="Show weights as pounds and ounces (for example 10.04)"
                className="min-h-[44px]! inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap"
              >
                <input
                  type="checkbox"
                  checked={Boolean(pedigreePrintOptions.arbaLbsOzDotNotation)}
                  onChange={(e) =>
                    onChangePedigreePrintOptions({
                      ...pedigreePrintOptions,
                      arbaLbsOzDotNotation: e.target.checked,
                    })
                  }
                  className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>Pounds &amp; ounces (10.04)</span>
              </label>
            )}

            <ModuleOwned moduleId="genetics" label="Include Coat Genotypes">
              <label className="min-h-[44px]! inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={pedigreePrintOptions.showGenotypes ?? false}
                  onChange={(e) =>
                    onChangePedigreePrintOptions({
                      ...pedigreePrintOptions,
                      showGenotypes: e.target.checked,
                    })
                  }
                  className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>Include Coat Genotypes (Unverified · Under Dev)</span>
              </label>
            </ModuleOwned>

            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleUploadPreviewLogo}
              className="sr-only"
              aria-label="Upload breeder logo for pedigree header"
            />
            {effectiveBreederLogoUrl ? (
              <div className="inline-flex items-center gap-1.5">
                <label className="min-h-[44px]! inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={pedigreePrintOptions.showBreederLogo ?? true}
                    onChange={(e) =>
                      onChangePedigreePrintOptions({
                        ...pedigreePrintOptions,
                        showBreederLogo: e.target.checked,
                      })
                    }
                    className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                  />
                  <span>Show Farm Logo</span>
                </label>
                {onUpdateBreederLogo && (
                  <>
                    <button
                      type="button"
                      disabled={logoUploading}
                      onClick={() => logoInputRef.current?.click()}
                      className="min-h-[44px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium whitespace-nowrap"
                    >
                      {logoUploading ? 'Loading...' : 'Change Logo'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateBreederLogo(undefined);
                        onChangePedigreePrintOptions({
                          ...pedigreePrintOptions,
                          showBreederLogo: false,
                          breederLogoDataUrl: '',
                        });
                      }}
                      aria-label="Remove farm logo"
                      className="min-h-[44px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] hover:bg-[var(--workspace-danger)]/10 text-[11px] font-medium text-[var(--workspace-danger)] whitespace-nowrap"
                    >
                      Clear Logo
                    </button>
                  </>
                )}
              </div>
            ) : (
              onUpdateBreederLogo && (
                <button
                  type="button"
                  disabled={logoUploading}
                  onClick={() => logoInputRef.current?.click()}
                  className="min-h-[44px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  {logoUploading ? 'Loading Logo...' : 'Upload Farm Logo'}
                </button>
              )
            )}

            <label className="min-h-[44px]! inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={pedigreePrintOptions.showBreederFooter ?? true}
                onChange={(e) =>
                  onChangePedigreePrintOptions({
                    ...pedigreePrintOptions,
                    showBreederFooter: e.target.checked,
                  })
                }
                className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
              />
              <span>Breeder Signature Footer</span>
            </label>

            {(pedigreePrintOptions.showBreederFooter ?? true) && (
              <input
                type="text"
                value={pedigreePrintOptions.breederContactLine ?? ''}
                onChange={(e) =>
                  onChangePedigreePrintOptions({
                    ...pedigreePrintOptions,
                    breederContactLine: e.target.value,
                  })
                }
                placeholder="Optional breeder website or contact footer line..."
                aria-label="Optional breeder website or contact footer line"
                className="flex-1 min-w-[44px] sm:min-w-[200px] min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-ink)] placeholder:text-[var(--workspace-muted)]"
              />
            )}
          </div>
      </div>
    </section>
  );
}
