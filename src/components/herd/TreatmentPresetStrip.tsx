/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useRef, useState } from 'react';
import {
  deleteTreatmentPreset,
  loadTreatmentPresets,
  saveTreatmentPreset,
  type TreatmentPreset,
} from '../../domain/treatmentPresets';

interface Props {
  species: string;
  currentMedication: string;
  currentDoseGuide: string;
  currentRoute: string;
  currentWithdrawalDays: string;
  setMedication: (v: string) => void;
  setDoseGuide: (v: string) => void;
  setRoute: (v: string) => void;
  setWithdrawalDays: (v: string) => void;
  onAnnounce: (msg: string) => void;
}

export function TreatmentPresetStrip({
  species,
  currentMedication,
  currentDoseGuide,
  currentRoute,
  currentWithdrawalDays,
  setMedication,
  setDoseGuide,
  setRoute,
  setWithdrawalDays,
  onAnnounce,
}: Props) {
  const [presets, setPresets] = useState<TreatmentPreset[]>([]);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setPresets(loadTreatmentPresets(species));
  }, [species]);

  useEffect(() => {
    if (!pendingDeleteId) return;
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setPendingDeleteId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDeleteId]);

  const apply = (preset: TreatmentPreset) => {
    setMedication(preset.medication);
    setDoseGuide(preset.doseGuide);
    setRoute(preset.route);
    setWithdrawalDays(String(preset.withdrawalDays ?? ''));
    onAnnounce(`Applied preset ${preset.label}.`);
  };

  const saveCurrent = () => {
    const label = currentMedication.trim() || 'Preset';
    const ok = saveTreatmentPreset(species, {
      id: '',
      label,
      medication: currentMedication.trim(),
      doseGuide: currentDoseGuide.trim(),
      route: currentRoute.trim(),
      withdrawalDays: Number(currentWithdrawalDays) || 0,
    });
    if (ok) {
      setPresets(loadTreatmentPresets(species));
      onAnnounce(`Saved preset ${label}.`);
    } else {
      onAnnounce('Could not save preset (limit reached or invalid).');
    }
  };

  const confirmDelete = (id: string) => {
    deleteTreatmentPreset(species, id);
    setPresets(loadTreatmentPresets(species));
    setPendingDeleteId(null);
    onAnnounce('Preset deleted.');
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-[var(--workspace-muted)]">Apply preset:</span>
      {presets.length === 0 && (
        <span className="text-[11px] text-[var(--workspace-muted)]">None saved yet.</span>
      )}
      {presets.map((preset) =>
        pendingDeleteId === preset.id ? (
          <div
            key={preset.id}
            className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--workspace-danger)]/60 bg-[var(--workspace-terracotta-tint)]/40 p-2"
          >
            <span className="text-[11px] font-medium text-[var(--workspace-danger)]">
              Delete preset {preset.label}?
            </span>
            <button
              type="button"
              onClick={() => confirmDelete(preset.id)}
              className="min-h-[44px] px-2.5 py-1 rounded-md bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-semibold"
            >
              Yes, delete
            </button>
            <button
              ref={cancelRef}
              autoFocus
              type="button"
              onClick={() => setPendingDeleteId(null)}
              className="min-h-[44px] px-2.5 py-1 rounded-md border border-[var(--workspace-border)] text-[11px]"
            >
              Cancel
            </button>
          </div>
        ) : (
          <span key={preset.id} className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => apply(preset)}
              className="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
            >
              {preset.label}
            </button>
            <button
              type="button"
              aria-label={`Delete preset ${preset.label}`}
              onClick={() => setPendingDeleteId(preset.id)}
              className="min-h-11 min-w-11 rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
            >
              ×
            </button>
          </span>
        )
      )}
      <button
        type="button"
        onClick={saveCurrent}
        className="min-h-11 px-3 py-1.5 rounded-lg border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-xs font-medium"
      >
        Save current as preset
      </button>
    </div>
  );
}

export function BenchTreatmentPresetChips({
  species,
  onApply,
}: {
  species: string;
  onApply: (joined: string) => void;
}) {
  const [presets, setPresets] = useState<TreatmentPreset[]>([]);
  useEffect(() => {
    setPresets(loadTreatmentPresets(species));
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
            const parts = [
              preset.medication,
              preset.doseGuide,
              preset.route,
              preset.withdrawalDays ? `Withdrawal ${preset.withdrawalDays}d` : '',
            ].filter(Boolean);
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
