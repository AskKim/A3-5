/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Platform, species and CSV date-window state for the external importer.
 * PART 2 — FOR AI / DEVELOPERS: Extracted module; see parent panel/hook for wiring.
 */

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  getPlatformImporterById,
  PLATFORM_IMPORTERS,
} from '../../domain/importers/registry';
import {
  isSameSpecies,
  PREDEFINED_SPECIES_PRESETS,
  todayDateIso,
  type WorkspaceSnapshot,
} from '../../domain/models';
import type { CustomSpeciesImportOverride } from '../../domain/importers/importerTypes';
import {
  csvDateWindowPreset as csvDateWindowPresetBounds,
  type CsvDateWindow,
  type CsvDateWindowChoice,
} from '../../domain/importers/csvDateWindow';
import { clampComboboxIndex } from '@utils/comboboxNav';

export function useExternalImporterSetup(
  snapshot: WorkspaceSnapshot,
  activeSpeciesName: string,
  availablePlatformIds?: readonly string[]
) {
  const baseId = useId();
  const platformImporters = availablePlatformIds
    ? PLATFORM_IMPORTERS.filter((entry) => availablePlatformIds.includes(entry.id))
    : PLATFORM_IMPORTERS;
  const fallbackPlatformId = platformImporters[0]?.id ?? PLATFORM_IMPORTERS[0].id;
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>(fallbackPlatformId);
  const [fallbackSpecies, setFallbackSpecies] = useState<string>(
    activeSpeciesName || snapshot.settings.defaultSpecies || 'Rabbit'
  );
  const [speciesMenuOpen, setSpeciesMenuOpen] = useState<boolean>(false);
  const [isFilteringSpecies, setIsFilteringSpecies] = useState<boolean>(false);
  const [speciesActiveIndex, setSpeciesActiveIndex] = useState<number>(-1);

  const [customSpeciesOverrides, setCustomSpeciesOverrides] = useState<
    Record<string, CustomSpeciesImportOverride>
  >({});
  const [csvDateWindowPreset, setCsvDateWindowPresetState] = useState<CsvDateWindowChoice>(
    'all'
  );
  const [csvDateWindowFromIso, setCsvDateWindowFromIso] = useState<string>('');
  const [csvDateWindowToIso, setCsvDateWindowToIso] = useState<string>('');
  const setCsvDateWindowPreset = (preset: CsvDateWindowChoice) => {
    if (preset === 'custom' && !csvDateWindowFromIso && !csvDateWindowToIso) {
      const recent = csvDateWindowPresetBounds('recent', todayDateIso());
      setCsvDateWindowFromIso(recent.fromIso);
      setCsvDateWindowToIso(recent.toIso);
    }
    setCsvDateWindowPresetState(preset);
  };
  const csvDateWindowTodayIso = todayDateIso();
  const csvDateWindow = useMemo<CsvDateWindow | null>(() => {
    if (csvDateWindowPreset === 'all') return null;
    if (csvDateWindowPreset === 'custom') {
      if (!csvDateWindowFromIso && !csvDateWindowToIso) return null;
      return { fromIso: csvDateWindowFromIso, toIso: csvDateWindowToIso };
    }
    return csvDateWindowPresetBounds(csvDateWindowPreset, csvDateWindowTodayIso);
  }, [csvDateWindowPreset, csvDateWindowFromIso, csvDateWindowToIso, csvDateWindowTodayIso]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const speciesComboRef = useRef<HTMLDivElement | null>(null);
  const speciesInputRef = useRef<HTMLInputElement | null>(null);
  const speciesOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // A hidden platform leaves the selector without a stale value: the first visible one takes over.
  const activePlatformId = platformImporters.some((entry) => entry.id === selectedPlatformId)
    ? selectedPlatformId
    : fallbackPlatformId;
  const importer = getPlatformImporterById(activePlatformId);

  // Close Default Species dropdown when clicking outside
  useEffect(() => {
    if (!speciesMenuOpen) return;
    const handleSpeciesComboOutsidePointerDown = (e: PointerEvent) => {
      if (
        speciesComboRef.current &&
        e.target instanceof Node &&
        !speciesComboRef.current.contains(e.target)
      ) {
        setSpeciesMenuOpen(false);
        setIsFilteringSpecies(false);
      }
    };
    document.addEventListener('pointerdown', handleSpeciesComboOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleSpeciesComboOutsidePointerDown);
  }, [speciesMenuOpen]);

  // Build combined list of configured species + any predefined presets not currently in snapshot
  const dropdownSpeciesOptions = useMemo(() => {
    const list: Array<{
      name: string;
      subtitle: string;
      isCustomConfigured: boolean;
    }> = [];
    const seen = new Set<string>();

    for (const sp of snapshot.speciesProfiles) {
      const key = sp.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const isPreset = PREDEFINED_SPECIES_PRESETS.some((p) => isSameSpecies(p.name, sp.name));
      list.push({
        name: sp.name,
        subtitle: `${sp.maleLabel} · ${sp.femaleLabel} · ${sp.offspringLabel} · ${sp.gestationDays}d`,
        isCustomConfigured: !isPreset,
      });
    }

    for (const preset of PREDEFINED_SPECIES_PRESETS) {
      const key = preset.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({
        name: preset.name,
        subtitle: `${preset.maleLabel} · ${preset.femaleLabel} · ${preset.offspringLabel} · ${preset.gestationDays}d`,
        isCustomConfigured: false,
      });
    }

    if (!isFilteringSpecies || !fallbackSpecies.trim()) {
      return list;
    }

    const q = fallbackSpecies.trim().toLowerCase();
    const matching = list.filter(
      (item) =>
        item.name.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q)
    );
    const others = list.filter(
      (item) =>
        !item.name.toLowerCase().includes(q) && !item.subtitle.toLowerCase().includes(q)
    );
    return [...matching, ...others];
  }, [snapshot.speciesProfiles, fallbackSpecies, isFilteringSpecies]);

  const typedSpeciesIsBrandNew = useMemo(() => {
    const clean = fallbackSpecies.trim();
    if (!clean) return false;
    const inConfigured = snapshot.speciesProfiles.some((sp) => isSameSpecies(sp.name, clean));
    const inPresets = PREDEFINED_SPECIES_PRESETS.some((p) => isSameSpecies(p.name, clean));
    return !inConfigured && !inPresets;
  }, [fallbackSpecies, snapshot.speciesProfiles]);

  const speciesDisplayOptions = useMemo(() => {
    const items: Array<
      | { kind: 'custom'; name: string }
      | { kind: 'preset'; name: string; subtitle: string; isCustomConfigured: boolean }
    > = [];
    if (typedSpeciesIsBrandNew && fallbackSpecies.trim()) {
      items.push({ kind: 'custom', name: fallbackSpecies.trim() });
    }
    for (const opt of dropdownSpeciesOptions) {
      items.push({ kind: 'preset', ...opt });
    }
    return items;
  }, [typedSpeciesIsBrandNew, fallbackSpecies, dropdownSpeciesOptions]);

  useEffect(() => {
    if (!speciesMenuOpen) {
      setSpeciesActiveIndex(-1);
      return;
    }
    setSpeciesActiveIndex((prev) => clampComboboxIndex(prev, speciesDisplayOptions.length));
  }, [speciesMenuOpen, speciesDisplayOptions.length]);

  useEffect(() => {
    if (!speciesMenuOpen || speciesActiveIndex < 0) return;
    speciesOptionRefs.current[speciesActiveIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [speciesMenuOpen, speciesActiveIndex]);

  return [
    baseId,
    platformImporters,
    fallbackPlatformId,
    selectedPlatformId,
    setSelectedPlatformId,
    fallbackSpecies,
    setFallbackSpecies,
    speciesMenuOpen,
    setSpeciesMenuOpen,
    isFilteringSpecies,
    setIsFilteringSpecies,
    speciesActiveIndex,
    setSpeciesActiveIndex,
    customSpeciesOverrides,
    setCustomSpeciesOverrides,
    csvDateWindowPreset,
    setCsvDateWindowPreset,
    csvDateWindowFromIso,
    setCsvDateWindowFromIso,
    csvDateWindowToIso,
    setCsvDateWindowToIso,
    csvDateWindow,
    activePlatformId,
    importer,
    dropdownSpeciesOptions,
    typedSpeciesIsBrandNew,
    speciesDisplayOptions,
    fileInputRef,
    speciesComboRef,
    speciesInputRef,
    speciesOptionRefs,
  ] as const;
}
