/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The binder bar: cover/signature, species overview, health and litters, shows and kinship, photos, colour mode and the archived switch.
 * PART 2 — FOR AI / DEVELOPERS: The binder options markup behind `BinderOptionsPanelProps`; the option object and handler stay the host modal's.
 */
import { useEffect, useId, useMemo, useState, type RefObject } from 'react';
import type { BinderOptions } from '../../domain/binder';
import type { Animal } from '../../domain/models';
import {
  buildBinderDividerTabsFragment,
  groupBinderDividerAnimals,
  insertBinderDividerTabs,
  type BinderDividerGroupBy,
} from '@askkim/binder/binderDividerTabs';
import { ModuleOwned } from '../ModuleOwned';

export interface BinderOptionsPanelProps {
  binderArchivedCount?: number;
  binderPrintOptions?: BinderOptions;
  onChangeBinderPrintOptions?: (next: BinderOptions) => void;
  /** Host switch for the `cages` module; keeps `BinderOptionsPanel` free of `@app/` imports. */
  cagesEnabled?: boolean;
}

interface BinderDividerTabsProps {
  animals: readonly Animal[];
  base: string;
  onHtml: (html: string) => void;
  /** Host switch for the `cages` module; keeps `Tabs` free of `@app/` imports. */
  cagesEnabled?: boolean;
}

export interface BinderInkToggleProps {
  frame: RefObject<HTMLIFrameElement | null>;
}

export function BinderOptionsPanel(props: BinderOptionsPanelProps) {
  const {
    binderArchivedCount = 0,
    binderPrintOptions,
    onChangeBinderPrintOptions,
    cagesEnabled = false,
  } = props;

  if (!binderPrintOptions || !onChangeBinderPrintOptions) {
    return null;
  }

  return (
    <ModuleOwned moduleId="binder" label="Printable Binder Options">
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
                  Farm Colors (White Paper)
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
                <span>
                  {cagesEnabled ? 'Index, Schedule, Cages & Memo' : 'Index, Schedule & Memo'}
                </span>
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
    </ModuleOwned>
  );
}

/** Printable divider-tab controls (WO-62), owned by the hidden `binder` module. */
export function Tabs({
  animals,
  base,
  onHtml,
  cagesEnabled = false,
}: BinderDividerTabsProps) {
  return (
    <ModuleOwned moduleId="binder" label="Binder Divider Tabs">
      <DividerTabsInner animals={animals} base={base} onHtml={onHtml} cagesEnabled={cagesEnabled} />
    </ModuleOwned>
  );
}

function DividerTabsInner({
  animals,
  base,
  onHtml,
  cagesEnabled = false,
}: BinderDividerTabsProps) {
  const [groupBy, setGroupBy] = useState<BinderDividerGroupBy>('breed');
  const [showTabs, setShowTabs] = useState(false);
  const selectId = useId();
  const toggleId = useId();
  const groups = useMemo(() => groupBinderDividerAnimals(animals, groupBy), [animals, groupBy]);
  const fragment = useMemo(
    () => (showTabs ? buildBinderDividerTabsFragment(animals, groupBy) : ''),
    [showTabs, animals, groupBy]
  );

  useEffect(() => {
    onHtml(showTabs ? insertBinderDividerTabs(base, fragment) : '');
  }, [showTabs, base, fragment, onHtml]);

  useEffect(() => () => onHtml(''), [onHtml]);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={selectId} className="font-medium text-[var(--workspace-ink)]">
          Group divider tabs by
        </label>
        <select
          id={selectId}
          value={groupBy}
          onChange={(event) => setGroupBy(event.target.value as BinderDividerGroupBy)}
          className="min-h-11 min-w-11 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2 text-sm text-[var(--workspace-ink)]"
        >
          <option value="breed">Breed</option>
          <option value="sex">Sex</option>
          {cagesEnabled && <option value="cageSection">Cage section</option>}
        </select>
      </div>
      <label
        htmlFor={toggleId}
        className="min-h-11 min-w-11 inline-flex items-center gap-2 cursor-pointer select-none font-medium text-[var(--workspace-ink)]"
      >
        <input
          id={toggleId}
          type="checkbox"
          checked={showTabs}
          onChange={(event) => setShowTabs(event.target.checked)}
          className="h-5 w-5 rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
        />
        <span>Print Divider Tabs</span>
      </label>
      <span role="status" aria-live="polite" className="text-[11px] text-[var(--workspace-muted)]">
        {groups.length} tab{groups.length === 1 ? '' : 's'} &middot; {animals.length} animal
        {animals.length === 1 ? '' : 's'}
        {showTabs ? ` (${groups.map((group) => `${group.label}: ${group.count}`).join(', ')})` : ''}
      </span>
    </div>
  );
}

const INK_KEY = 'pedigree.print.ink.v1';
const INK_CSS =
  'body,body *{background:#fff!important;color:#000!important;border-color:#000!important;print-color-adjust:economy!important}img,svg{filter:grayscale(1)}';

function applyInkSaver(doc: Document | null | undefined, on: boolean): void {
  if (!doc) return;
  let style = doc.getElementById('workspace-ink-saver');
  if (on) {
    if (!style) {
      style = doc.createElement('style');
      style.id = 'workspace-ink-saver';
      style.textContent = INK_CSS;
      doc.head?.appendChild(style);
    }
  } else {
    style?.remove();
  }
}

/** Ink-Saver (Black & White) toggle (WO-62), owned by the hidden `binder` module. */
export function Ink({ frame }: BinderInkToggleProps) {
  return (
    <ModuleOwned moduleId="binder" label="Ink-Saver">
      <InkSaverInner frame={frame} />
    </ModuleOwned>
  );
}

function InkSaverInner({ frame }: { frame: RefObject<HTMLIFrameElement | null> }) {
  const [on, setOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(INK_KEY) === '1';
    } catch {
      // Blocked storage: use the safe default of off.
      return false;
    }
  });
  const id = useId();

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const sync = () => applyInkSaver(el.contentDocument, on);
    sync();
    el.addEventListener('load', sync);
    return () => {
      el.removeEventListener('load', sync);
      applyInkSaver(el.contentDocument, false);
    };
  }, [frame, on]);

  return (
    <div className="px-3 sm:px-5 py-1.5 border-b border-[var(--workspace-border)]">
      <label
        htmlFor={id}
        className="min-h-11 min-w-11 inline-flex items-center gap-2 cursor-pointer text-sm font-medium"
      >
        <input
          id={id}
          type="checkbox"
          checked={on}
          onChange={(event) => {
            const next = event.target.checked;
            setOn(next);
            try {
              localStorage.setItem(INK_KEY, next ? '1' : '0');
            } catch {
              // Blocked storage: the preference stays for this session only.
            }
            applyInkSaver(frame.current?.contentDocument, next);
          }}
          className="h-5 w-5 accent-[var(--workspace-sage)]"
        />
        <span>Ink-Saver (Black &amp; White)</span>
      </label>
    </div>
  );
}

/** Adds the active ink-saver style to a native print copy of the HTML, when present. */
export function ink(html: string, doc: Document): string {
  const style = doc.getElementById('workspace-ink-saver');
  if (!style?.textContent) return html;
  const tag = `<style id="workspace-ink-saver">${style.textContent}</style>`;
  return /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${tag}</head>`) : `${tag}${html}`;
}
