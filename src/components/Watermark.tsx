/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The collapsible Watermark (optional) bar for shared pedigree and sale cards.
 * PART 2 — FOR AI / DEVELOPERS: Owned by the hidden-by-default `pedigree-cards` module; the keeper
 * build stubs this file, and `ModuleOwned` plus the runtime check keep it off in `npm run dev` until
 * that module id is active. The preference persists in localStorage behind a safe try/catch.
 */
import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import {
  DEFAULT_PHOTO_WATERMARK_OPTIONS,
  PHOTO_WATERMARK_POSITIONS,
  buildCardWatermarkHtml,
  buildWatermarkLabel,
  sanitizeWatermarkText,
  type PhotoWatermarkOptions,
  type PhotoWatermarkPosition,
} from '../domain/photoWatermark';
import {
  getSandboxModuleOverrides,
  isModulePanelOn,
  subscribeSandboxModuleOverrides,
} from '../app/moduleHiderIds';
import {
  PRINT_CARD_LOCALES,
  applyPrintCardLabels,
  getPrintCardLabels,
  type PrintCardLanguage,
} from '../domain/printCardTranslations';
import { ModuleOwned } from './ModuleOwned';
import type { PrintPreviewModalProps } from './print-preview/printPreviewTypes';

const STORAGE_KEY = 'pedigree-photo-watermark-v1';
const POSITIONS = PHOTO_WATERMARK_POSITIONS.map((entry) => entry.value);

type PhotoWatermarkPanelProps = Pick<PrintPreviewModalProps, 'mark'>;

function readStoredOptions(): PhotoWatermarkOptions | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PhotoWatermarkOptions> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const position = POSITIONS.includes(parsed.position as PhotoWatermarkPosition)
      ? (parsed.position as PhotoWatermarkPosition)
      : DEFAULT_PHOTO_WATERMARK_OPTIONS.position;
    return {
      enabled: parsed.enabled === true,
      customText: sanitizeWatermarkText(parsed.customText ?? ''),
      includeYear: parsed.includeYear !== false,
      position,
    };
  } catch {
    // Storage may be blocked or hold corrupt JSON; fall back to the off defaults.
    return null;
  }
}

function writeStoredOptions(options: PhotoWatermarkOptions): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
  } catch {
    // Storage can be full or blocked; the toggle still works for this preview.
  }
}

export function Watermark(props: PhotoWatermarkPanelProps) {
  useSyncExternalStore(
    subscribeSandboxModuleOverrides,
    getSandboxModuleOverrides,
    getSandboxModuleOverrides
  );
  if (!isModulePanelOn('pedigree-cards') || !props.mark) return null;
  return (
    <ModuleOwned moduleId="pedigree-cards" label="Photo Watermark">
      <PhotoWatermarkPanelInner {...props.mark} />
    </ModuleOwned>
  );
}

function PhotoWatermarkPanelInner({
  farm,
  set,
  setCard,
}: NonNullable<PhotoWatermarkPanelProps['mark']>) {
  const baseId = useId();
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<PrintCardLanguage>('en');
  const [current, setCurrent] = useState<PhotoWatermarkOptions>(
    () => readStoredOptions() ?? DEFAULT_PHOTO_WATERMARK_OPTIONS
  );

  const emitCard = (nextLanguage: PrintCardLanguage) => {
    const labels = getPrintCardLabels(nextLanguage);
    setCard?.({
      lang: nextLanguage,
      localize: (html: string) => applyPrintCardLabels(html, labels, nextLanguage),
    });
  };

  useEffect(() => {
    set(buildCardWatermarkHtml(current, farm) || '');
    emitCard(language);
    // Emit the stored card overlay and default card language once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (patch: Partial<PhotoWatermarkOptions>) => {
    const next = { ...current, ...patch };
    setCurrent(next);
    writeStoredOptions(next);
    set(buildCardWatermarkHtml(next, farm) || '');
  };

  const label = buildWatermarkLabel({
    farmName: farm,
    customText: current.customText,
    includeYear: current.includeYear,
  });
  const languageId = `${baseId}-language`;
  const enableId = `${baseId}-enable`;
  const textId = `${baseId}-text`;
  const yearId = `${baseId}-year`;
  const positionId = `${baseId}-position`;
  const panelId = `${baseId}-panel`;

  return (
    <section
      aria-label="Photo watermark"
      className="border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/75"
    >
      <div className="px-3 sm:px-5 py-1 flex flex-wrap items-center gap-2 text-xs">
        <label htmlFor={languageId} className="min-h-11 inline-flex items-center gap-2 text-[var(--workspace-muted)]">
          Card Language (print only)
        </label>
        <select
          id={languageId}
          value={language}
          onChange={(event) => {
            const next = event.target.value as PrintCardLanguage;
            setLanguage(next);
            emitCard(next);
          }}
          className="min-h-11 px-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-ink)]"
        >
          {PRINT_CARD_LOCALES.map((entry) => (
            <option key={entry.value} value={entry.value}>
              {entry.label}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="w-full min-h-11 px-3 sm:px-5 py-2 flex items-center justify-between gap-2 text-left hover:bg-[var(--workspace-subtle)]"
      >
        <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[11px] min-w-0">
          <span className="font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
            Watermark (optional)
          </span>
          <span className="font-semibold text-[var(--workspace-ink)]">
            {current.enabled ? `On · ${label}` : 'Off'}
          </span>
        </span>
        <span className="text-[11px] text-[var(--workspace-muted)] shrink-0">
          {open ? 'Hide' : 'Show'}
        </span>
      </button>

      <div
        id={panelId}
        role="region"
        aria-label="Photo watermark options"
        hidden={!open}
        className="px-3 sm:px-5 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs"
      >
        <label
          htmlFor={enableId}
          className="min-h-11 inline-flex items-center gap-2 cursor-pointer select-none"
        >
          <input
            id={enableId}
            type="checkbox"
            checked={current.enabled}
            onChange={(event) => update({ enabled: event.target.checked })}
            className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
          />
          <span>Enable watermark</span>
        </label>

        <label
          htmlFor={textId}
          className="min-h-11 inline-flex items-center gap-2 text-[var(--workspace-muted)]"
        >
          <span>Custom label</span>
          <input
            id={textId}
            type="text"
            value={current.customText}
            maxLength={48}
            placeholder={farm || 'Farm name'}
            onChange={(event) => update({ customText: sanitizeWatermarkText(event.target.value) })}
            className="min-h-11 w-44 min-w-0 px-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-ink)] placeholder:text-[var(--workspace-muted)]"
          />
        </label>

        <label
          htmlFor={yearId}
          className="min-h-11 inline-flex items-center gap-2 cursor-pointer select-none"
        >
          <input
            id={yearId}
            type="checkbox"
            checked={current.includeYear}
            onChange={(event) => update({ includeYear: event.target.checked })}
            className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
          />
          <span>Include year</span>
        </label>

        <label
          htmlFor={positionId}
          className="min-h-11 inline-flex items-center gap-2 text-[var(--workspace-muted)]"
        >
          <span>Position</span>
          <select
            id={positionId}
            value={current.position}
            onChange={(event) =>
              update({ position: event.target.value as PhotoWatermarkPosition })
            }
            className="min-h-11 px-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-ink)]"
          >
            {PHOTO_WATERMARK_POSITIONS.map((entry) => (
              <option key={entry.value} value={entry.value}>
                {entry.label}
              </option>
            ))}
          </select>
        </label>

        <span className="text-[11px] text-[var(--workspace-muted)]" aria-live="polite">
          Preview: <strong>{label}</strong>
        </span>
      </div>
    </section>
  );
}
