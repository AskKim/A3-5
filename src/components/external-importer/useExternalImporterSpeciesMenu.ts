/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The importer's default-species picker: its options, filtering, keyboard index and refs.
 * PART 2 — FOR AI / DEVELOPERS: Species-menu concern split out of `useExternalImporterBindings`.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { clampComboboxIndex } from '@utils/comboboxNav';
import { isSameSpecies, PREDEFINED_SPECIES_PRESETS } from '../../domain/models';
import type { ExternalImporterPanelProps } from './externalImporterTypes';

export function useExternalImporterSpeciesMenu(
  snapshot: ExternalImporterPanelProps['snapshot'],
  activeSpeciesName: string
) {
  const [fallbackSpecies, setFallbackSpecies] = useState<string>(
    activeSpeciesName || snapshot.settings.defaultSpecies || 'Rabbit'
  );
  const [speciesMenuOpen, setSpeciesMenuOpen] = useState<boolean>(false);
  const [isFilteringSpecies, setIsFilteringSpecies] = useState<boolean>(false);
  const [speciesActiveIndex, setSpeciesActiveIndex] = useState<number>(-1);

  const speciesComboRef = useRef<HTMLDivElement | null>(null);
  const speciesInputRef = useRef<HTMLInputElement | null>(null);
  const speciesOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);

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

  return {
    dropdownSpeciesOptions,
    fallbackSpecies,
    isFilteringSpecies,
    setFallbackSpecies,
    setIsFilteringSpecies,
    setSpeciesActiveIndex,
    setSpeciesMenuOpen,
    speciesActiveIndex,
    speciesComboRef,
    speciesDisplayOptions,
    speciesInputRef,
    speciesMenuOpen,
    speciesOptionRefs,
    typedSpeciesIsBrandNew,
  };
}
