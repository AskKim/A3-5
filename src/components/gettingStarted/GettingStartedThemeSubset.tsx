/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Compact theme mode and color preset picker shown on the third Quick Start
 * card so you can pick a comfortable look right away, with a note pointing to Settings for more.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reuses `WARM_THEME_PRESETS` and `resolveActiveThemeName` from `../../domain/themePalette` and
 * writes through the existing `onApplyLowMemorySettings` (`store.updateSettings`) callback so no
 * new shell prop is required in boot-locked `src/App.tsx`.
 */
import { Moon, Palette, Sun } from 'lucide-react';
import type { WorkspaceSettings } from '../../domain/models';
import {
  resolveActiveThemeName,
  WARM_THEME_PRESETS,
  type CustomThemeColors,
} from '../../domain/themePalette';

const QUICK_START_PRESET_IDS: readonly string[] = [
  'original-woodland',
  'nz-red-heritage',
  'harvest-ochre',
  'accessible-high-contrast',
];

const QUICK_START_THEME_PRESETS = WARM_THEME_PRESETS.filter((preset) =>
  QUICK_START_PRESET_IDS.includes(preset.id)
);

interface GettingStartedThemeSubsetProps {
  settings: WorkspaceSettings;
  disabled?: boolean;
  onUpdateSettings?: (patch: Partial<WorkspaceSettings>) => void;
}

export function GettingStartedThemeSubset({
  settings,
  disabled = false,
  onUpdateSettings,
}: GettingStartedThemeSubsetProps) {
  if (!onUpdateSettings) return null;

  const isDark = settings.themeMode === 'dark';
  const customColors: CustomThemeColors = settings.customColors || {};
  const activeThemeName = resolveActiveThemeName(customColors);

  const handleModeChange = (mode: 'light' | 'dark') => {
    if (disabled || settings.themeMode === mode) return;
    onUpdateSettings({ themeMode: mode });
  };

  const handlePresetSelect = (colors: CustomThemeColors) => {
    if (disabled) return;
    onUpdateSettings({ customColors: { ...colors } });
  };

  return (
    <div className="pt-3 border-t border-[var(--workspace-border)] space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--workspace-ink)]">
          <Palette className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
          Quick theme &amp; colors
        </span>
        <span className="text-[11px] text-[var(--workspace-muted)]">
          Optional
        </span>
      </div>

      <div
        role="group"
        aria-label="Display mode"
        className="grid grid-cols-2 gap-2 p-1 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)]"
      >
        <button
          type="button"
          disabled={disabled}
          aria-pressed={!isDark}
          onClick={() => handleModeChange('light')}
          className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-55 ${
            !isDark
              ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
              : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
          }`}
        >
          <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Light</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          aria-pressed={isDark}
          onClick={() => handleModeChange('dark')}
          className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-55 ${
            isDark
              ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
              : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
          }`}
        >
          <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Dark</span>
        </button>
      </div>

      <div
        role="group"
        aria-label="Color theme presets"
        className="grid grid-cols-1 sm:grid-cols-2 gap-2"
      >
        {QUICK_START_THEME_PRESETS.map((preset) => {
          const isActive = activeThemeName === preset.name;
          const pBg = isDark ? preset.colors.darkSurface : preset.colors.lightSurface;
          const pPrimary = isDark ? preset.colors.darkPrimary : preset.colors.lightPrimary;
          const pAccent = isDark ? preset.colors.darkAccent : preset.colors.lightAccent;
          return (
            <button
              key={preset.id}
              type="button"
              disabled={disabled}
              aria-pressed={isActive}
              onClick={() => handlePresetSelect(preset.colors)}
              className={`min-h-11 px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors disabled:opacity-55 ${
                isActive
                  ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] ring-1 ring-[var(--workspace-sage)]'
                  : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:border-[var(--workspace-sage)]'
              }`}
            >
              <span className="text-xs font-medium text-[var(--workspace-ink)] truncate min-w-0">
                {preset.name}
              </span>
              <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                {[pBg, pPrimary, pAccent].map((hex, i) => (
                  <span
                    key={i}
                    style={{ backgroundColor: hex }}
                    className="w-3 h-3 rounded-full border border-black/20"
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-[var(--workspace-muted)]">
        Find more palettes, custom color pickers, text size, and Barn Sunlight high contrast in Settings anytime.
      </p>
    </div>
  );
}
