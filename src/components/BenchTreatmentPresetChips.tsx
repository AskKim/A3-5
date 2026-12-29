/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Quick-fill chips that apply a saved treatment preset to the Bench care form for the current species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Loads the species' saved treatment presets and joins the chosen preset's medication, dose, route and withdrawal days into the form text.
 */
import { useEffect, useState } from 'react';
import type { TreatmentPreset } from '../domain/treatmentPresets';

interface Props {
  species: string;
  onApply: (joined: string) => void;
}

export function BenchTreatmentPresetChips({ species, onApply }: Props) {
  const [presets, setPresets] = useState<TreatmentPreset[]>([]);
  useEffect(() => {
    let cancelled = false;
    void import('../domain/treatmentPresets').then((m) => {
      if (cancelled) return;
      setPresets(m.loadTreatmentPresets(species));
    });
    return () => {
      cancelled = true;
    };
  }, [species]);

  if (presets.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 px-1 pb-2">
      <span className="text-xs font-medium text-[var(--workspace-muted)]">Preset:</span>
      {presets.map((preset) => (
        <button
          key={preset.id}
          type="button"
          onClick={() => {
            const parts = [preset.medication, preset.doseGuide, preset.route, preset.withdrawalDays ? `Withdrawal ${preset.withdrawalDays}d` : ''].filter(Boolean);
            onApply(parts.join(' · '));
          }}
          className="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
        >
          {preset.label}
        </button>
      ))}
    </div>
  );
}
