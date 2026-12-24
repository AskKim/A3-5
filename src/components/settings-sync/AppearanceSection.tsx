/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The appearance and custom color studio panel: light/dark preview, warm-theme presets, display options, the per-role colour pickers and the reset control.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597; the bindings slice this panel reads is its props type.
 */

import {
  ChevronDown,
  ChevronUp,
  Moon,
  Palette,
  RotateCcw,
  Sun,
} from 'lucide-react';

import { WARM_THEME_PRESETS } from '../../domain/themePalette';

import { useRef, useState } from 'react';
import type { SettingsSyncBindings } from './useSettingsSyncBindings';

type AppearanceSectionProps = Pick<
  SettingsSyncBindings,
  | 'activeColorValue'
  | 'baseId'
  | 'showHomeSummaryGrid'
  | 'setShowHomeSummaryGrid'
  | 'showShowBreederTerms'
  | 'setShowShowBreederTerms'
  | 'colorPickersForMode'
  | 'handleApplyPreset'
  | 'handleColorPick'
  | 'handleResetColors'
  | 'isDark'
  | 'onUpdateSettings'
  | 'subunitOpen'
  | 'toggleSubunit'
>;

export function AppearanceSection(props: AppearanceSectionProps) {
  const { activeColorValue, baseId, colorPickersForMode, handleApplyPreset, handleColorPick, handleResetColors, isDark, onUpdateSettings, setShowHomeSummaryGrid, setShowShowBreederTerms, showHomeSummaryGrid, showShowBreederTerms, subunitOpen, toggleSubunit } = props;
  const [blockedThemeKey, setBlockedThemeKey] = useState<string | null>(null);
  const lastThemeActionRef = useRef<{ key: string; at: number } | null>(null);
  const runThemeAction = (key: string, fn: () => void) => {
    const now = Date.now();
    const last = lastThemeActionRef.current;
    if (last && last.key === key && now - last.at < 400) return;
    lastThemeActionRef.current = { key, at: now };
    setBlockedThemeKey(key);
    window.setTimeout(() => setBlockedThemeKey((cur) => (cur === key ? null : cur)), 400);
    fn();
  };

  return (
    <>
            <section
              id={`${baseId}-section-appearance`}
              aria-labelledby={`${baseId}-heading-appearance`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.appearance}
                aria-controls={`${baseId}-panel-appearance`}
                onClick={() => toggleSubunit('appearance')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-appearance`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <Palette className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Appearance &amp; Custom Color Studio</span>
                    </h2>
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                      {isDark ? 'Dark · Woodland' : 'Light · Warm Parchment'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Light &amp; dark display modes, theme palette presets, display options, and custom theme color pickers
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
                  {subunitOpen.appearance ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.appearance && (
                <div
                  id={`${baseId}-panel-appearance`}
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  {/* Theme Mode Toggle */}
                  <div>
                    <span className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1.5">
                      Display Mode
                    </span>
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                      <button
                        type="button"
                        aria-pressed={!isDark}
                        onClick={() => onUpdateSettings({ themeMode: 'light' })}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 ${
                          !isDark
                            ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] shadow-2xs'
                            : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                        }`}
                      >
                        <Sun className="w-4 h-4" aria-hidden="true" />
                        <span>Warm Parchment Light</span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={isDark}
                        onClick={() => onUpdateSettings({ themeMode: 'dark' })}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 ${
                          isDark
                            ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] shadow-2xs'
                            : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                        }`}
                      >
                        <Moon className="w-4 h-4" aria-hidden="true" />
                        <span>Original Woodland Dark</span>
                      </button>
                    </div>
                  </div>

                  {/* Palette Presets */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--workspace-ink)]">
                        Theme Palette Presets
                      </span>
                      <button
                        type="button"
                        disabled={blockedThemeKey === 'reset'}
                        aria-busy={blockedThemeKey === 'reset'}
                        onClick={() => runThemeAction('reset', handleResetColors)}
                        className="min-h-[44px] text-xs text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] inline-flex items-center gap-1 transition-colors disabled:opacity-55"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Reset Default</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {WARM_THEME_PRESETS.map((preset) => {
                        const pBg = isDark ? preset.colors.darkSurface : preset.colors.lightSurface;
                        const pPrimary = isDark ? preset.colors.darkPrimary : preset.colors.lightPrimary;
                        const pAccent = isDark ? preset.colors.darkAccent : preset.colors.lightAccent;
                        const pMale = isDark ? preset.colors.darkMale : preset.colors.lightMale;

                        return (
                          <button
                            key={preset.id}
                            type="button"
                            disabled={blockedThemeKey === `preset:${preset.id}`}
                            aria-busy={blockedThemeKey === `preset:${preset.id}`}
                            onClick={() =>
                              runThemeAction(`preset:${preset.id}`, () => handleApplyPreset(preset.colors))
                            }
                            className="settings-theme-preset text-left p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] transition-colors space-y-1.5 disabled:opacity-55"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-semibold min-w-0 break-words">{preset.name}</span>
                              <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                                {[pBg, pPrimary, pAccent, pMale].map((hex, i) => (
                                  <span
                                    key={i}
                                    style={{ backgroundColor: hex }}
                                    className="w-3.5 h-3.5 rounded-full border border-black/20"
                                  />
                                ))}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--workspace-muted)]">
                              {preset.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Display Options */}
                  <div className="border-t border-[var(--workspace-border)] pt-4 space-y-2.5 text-xs">
                    <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                      Display Options
                    </div>
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showHomeSummaryGrid}
                        onChange={(e) => setShowHomeSummaryGrid(e.target.checked)}
                      />
                      <span className="text-[var(--workspace-ink)]">
                        Show condensed 4-square summary strip on Home and Species pages
                      </span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showShowBreederTerms !== false}
                        onChange={(e) => setShowShowBreederTerms(e.target.checked)}
                      />
                      <span className="text-[var(--workspace-ink)]">
                        Show show-breeder terms (ARBA)
                      </span>
                    </label>
                    <p className="text-[11px] text-[var(--workspace-muted)]">
                      Off hides the inbreeding percentage, its band and the registration-blocker banner.
                      The animal page still explains inbreeding in plain words.
                    </p>
                  </div>

                  {/* Fine-Grained Custom Colors */}
                  <div className="border-t border-[var(--workspace-border)] pt-4 space-y-3">
                    <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                      Fine-Grained Color Controls ({isDark ? 'Dark Mode' : 'Light Mode'})
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {colorPickersForMode.map(({ key, label, hint }) => {
                        const val = activeColorValue(key);
                        return (
                          <label
                            key={key}
                            className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] cursor-pointer hover:border-[var(--workspace-sage)] transition-colors"
                          >
                            <input
                              type="color"
                              value={val}
                              onChange={(e) => handleColorPick(key, e.target.value)}
                              aria-label={label}
                              style={{ colorScheme: isDark ? 'dark' : 'light' }}
                              className={`w-11 h-11 rounded-xl border border-[var(--workspace-border)] bg-transparent cursor-pointer shrink-0 p-0.5 ${isDark ? 'ring-2 ring-[var(--workspace-muted)] ring-offset-2 ring-offset-[var(--workspace-canvas)]' : ''}`}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-medium truncate">{label}</span>
                                <span className="text-[11px] font-mono text-[var(--workspace-muted)]">
                                  {val}
                                </span>
                              </div>
                              <div className="text-[10px] text-[var(--workspace-muted)] truncate">{hint}</div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </section>
    </>
  );
}
