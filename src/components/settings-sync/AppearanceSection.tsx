/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The appearance and custom color studio panel: light/dark preview, warm-theme presets, display options, the per-role colour pickers and the reset control.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597; the bindings slice this panel reads is its props type.
 */

import { CLASSES } from './settingsClasses';
import { Moon, Palette, RotateCcw, Sun } from 'lucide-react';

import { lowContrastThemePairs, WARM_THEME_PRESETS } from '../../domain/themePalette';
import {
  applyPrivacyBlurToDocument,
  loadDisplayPrefs,
  saveDisplayPrefs,
} from '../../domain/displayPrefs';

import { useEffect, useRef, useState } from 'react';
import type { SettingsSyncBindings } from './useSettingsSyncBindings';
import { SettingsSectionFrame } from './SettingsSectionFrame';

type AppearanceSectionProps = Pick<
  SettingsSyncBindings,
  | 'activeColorValue'
  | 'baseId'
  | 'showShowBreederTerms'
  | 'setShowShowBreederTerms'
  | 'colorPickersForMode'
  | 'activeThemeName'
  | 'customColors'
  | 'handleApplyPreset'
  | 'handleColorPick'
  | 'handleResetColors'
  | 'isDark'
  | 'onUpdateSettings'
  | 'subunitOpen'
  | 'toggleSubunit'
>;

export function AppearanceSection(props: AppearanceSectionProps) {
  const { activeColorValue, activeThemeName, baseId, colorPickersForMode, customColors, handleApplyPreset, handleColorPick, handleResetColors, isDark, onUpdateSettings, setShowShowBreederTerms, showShowBreederTerms, subunitOpen, toggleSubunit } = props;
  const [blockedThemeKey, setBlockedThemeKey] = useState<string | null>(null);
  const privacySwitchId = `${baseId}-privacy-blur`;
  const [privacyBlur, setPrivacyBlur] = useState(() => loadDisplayPrefs().privacyBlur);
  const lastThemeActionRef = useRef<{ key: string; at: number } | null>(null);

  useEffect(() => {
    applyPrivacyBlurToDocument(privacyBlur);
  }, [privacyBlur]);

  const handleTogglePrivacyBlur = () => {
    const next = !privacyBlur;
    setPrivacyBlur(next);
    saveDisplayPrefs({ privacyBlur: next });
  };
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
            <SettingsSectionFrame
              baseId={baseId}
              id="appearance"
              icon={Palette}
              title="Appearance & Custom Color Studio"
              meta={isDark ? 'Dark' : 'Light'}
              description="Light/dark modes, theme presets, display options and custom colors"
              open={subunitOpen.appearance}
              onToggle={() => toggleSubunit('appearance')}
            >
    {/* Theme Mode Toggle */}
    <div>
      <span className={`block text-xs ${CLASSES.c} mb-1.5`}>
        Display Mode
      </span>
      <div className={`grid grid-cols-2 gap-2 p-1 ${CLASSES.j} ${CLASSES.a}`}>
        <button
          type="button"
          aria-pressed={!isDark}
          onClick={() => onUpdateSettings({ themeMode: 'light' })}
          className={`min-h-[44px] px-3.5 py-2 rounded-xl ${CLASSES.h} transition-colors ${CLASSES.g} justify-center gap-2 ${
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
          className={`min-h-[44px] px-3.5 py-2 rounded-xl ${CLASSES.h} transition-colors ${CLASSES.g} justify-center gap-2 ${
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
      <div className={`flex ${CLASSES.m} gap-2`}>
        <span className={`text-xs ${CLASSES.c}`}>
          Theme Palette Presets
        </span>
        <button
          type="button"
          disabled={blockedThemeKey === 'reset'}
          aria-busy={blockedThemeKey === 'reset'}
          onClick={() => runThemeAction('reset', handleResetColors)}
          className={`min-h-[44px] ${CLASSES.E} hover:text-[var(--workspace-ink)] ${CLASSES.g} gap-1 transition-colors disabled:opacity-55`}
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>Reset Default</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {WARM_THEME_PRESETS.map((preset) => {
          const isActive = activeThemeName === preset.name;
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
              aria-pressed={isActive}
              onClick={() =>
                runThemeAction(`preset:${preset.id}`, () => handleApplyPreset(preset.colors))
              }
              className={`settings-theme-preset text-left p-3.5 ${CLASSES.j} ${CLASSES.a} hover:border-[var(--workspace-sage)] transition-colors space-y-1.5 disabled:opacity-55 ${
                isActive ? 'ring-2 ring-[var(--workspace-sage)]' : ''
              }`}
            >
              <div className={`flex items-start ${CLASSES.H}`}>
                <span className={`${CLASSES.h} min-w-0 break-words`}>{preset.name}</span>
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
              <p className={CLASSES.b}>
                {preset.description}
              </p>
            </button>
          );
        })}
      </div>
    </div>

    {/* Display Options */}
    <div className={`${CLASSES.f} pt-4 space-y-2.5 text-xs`}>
      <div className={`text-xs ${CLASSES.c}`}>
        Display Options
      </div>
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
      <p className={CLASSES.b}>
        Off hides inbreeding percentage, band and blocker banner.
      </p>

      <label htmlFor={privacySwitchId} className={CLASSES.c}>
        Privacy Blur
      </label>
      <button
        id={privacySwitchId}
        type="button"
        role="switch"
        aria-checked={privacyBlur}
        onClick={handleTogglePrivacyBlur}
        className="min-h-11 rounded-xl border px-3 text-xs font-semibold"
      >
        {privacyBlur ? 'On' : 'Off'}
      </button>
      {privacyBlur && (
        <p
          role="status"
          aria-live="polite"
          className={`${CLASSES.n} ${CLASSES.a} inline-block p-1 text-[11px]`}
        >
          Privacy Blur is on
        </p>
      )}
    </div>

    {/* Fine-Grained Custom Colors */}
    <div className={`${CLASSES.f} pt-4 space-y-3`}>
      <div className={`text-xs ${CLASSES.c}`}>
        Color Controls
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {colorPickersForMode.map(({ key, label, hint }) => {
          const val = activeColorValue(key);
          return (
            <label
              key={key}
              className={`flex items-center gap-3 p-3 ${CLASSES.j} ${CLASSES.a} cursor-pointer hover:border-[var(--workspace-sage)] transition-colors`}
            >
              <input
                type="color"
                value={val}
                onChange={(e) => handleColorPick(key, e.target.value)}
                aria-label={label}
                style={{ colorScheme: isDark ? 'dark' : 'light' }}
                className={`w-11 h-11 rounded-xl ${CLASSES.a} bg-transparent cursor-pointer shrink-0 p-0.5 ${isDark ? 'ring-2 ring-[var(--workspace-muted)] ring-offset-2 ring-offset-[var(--workspace-canvas)]' : ''}`}
              />
              <div className="min-w-0 flex-1">
                <div className={`flex flex-wrap ${CLASSES.m} gap-x-1 gap-y-0.5`}>
                  <span className="text-xs font-medium truncate min-w-0">{label}</span>
                  <span className="text-[11px] font-mono text-[var(--workspace-muted)] shrink-0">
                    {val}
                  </span>
                </div>
                <div className="text-[10px] text-[var(--workspace-muted)] truncate">{hint}</div>
              </div>
            </label>
          );
        })}
      </div>
      {lowContrastThemePairs(customColors).length > 0 && (
        <p role="status" className="text-[11px] font-medium text-[var(--workspace-terracotta)]">
          Hard to read with these colours: {lowContrastThemePairs(customColors).join(', ')}.
          Darken the text colour or lighten the background until this note goes away.
        </p>
      )}
    </div>

            </SettingsSectionFrame>
    </>
  );
}
