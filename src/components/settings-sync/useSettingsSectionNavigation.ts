/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Open/closed section state, the open-all toggle, and jump-to-section.
 * PART 2 — FOR AI / DEVELOPERS: Sub-hook of `useSettingsSyncBindings` (section navigation).
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  SETTINGS_SECTION_IDS,
  createDefaultSettingsSectionOpenMap,
  type SettingsAndSyncScreenProps,
  type SettingsSectionId,
  type SettingsSubunitId,
} from './settingsSyncTypes';

export function useSettingsSectionNavigation(input: {
  baseId: string;
  openAddSpeciesOnMount: boolean;
  onConsumedOpenAddSpecies: SettingsAndSyncScreenProps['onConsumedOpenAddSpecies'];
  setShowCustomSpeciesModal: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const { baseId, openAddSpeciesOnMount, onConsumedOpenAddSpecies, setShowCustomSpeciesModal } = input;
  // Collapsible subunit state: only top_overview is open by default
  const [subunitOpen, setSubunitOpen] = useState<Record<SettingsSubunitId, boolean>>(
    createDefaultSettingsSectionOpenMap
  );

  const toggleSubunit = useCallback((id: SettingsSubunitId) => {
    setSubunitOpen((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const openSectionCount = SETTINGS_SECTION_IDS.filter((id) => subunitOpen[id]).length;
  const allSettingsSectionsOpen = openSectionCount === SETTINGS_SECTION_IDS.length;
  const isEverythingOpen = subunitOpen.top_overview && allSettingsSectionsOpen;

  const handleToggleOpenAll = useCallback(() => {
    if (isEverythingOpen) {
      setSubunitOpen(createDefaultSettingsSectionOpenMap());
    } else {
      setSubunitOpen({
        top_overview: true,
        identity: true,
        species_standards: true,
        appearance: true,
        calendar: true,
        storage_memory: true,
        backup_install_shortcuts: true,
      });
    }
  }, [isEverythingOpen]);

  // The section the reader last jumped to. Exactly one jump item can be the current one, so a
  // screen reader hears `aria-current` on that item and on nothing else.
  const [activeJumpSection, setActiveJumpSection] = useState<SettingsSectionId | null>(null);

  const jumpToSection = useCallback(
    (sectionId: SettingsSectionId) => {
      setActiveJumpSection(sectionId);
      setSubunitOpen((prev) => ({ ...prev, [sectionId]: true }));
      if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        window.requestAnimationFrame(() => {
          const el = document.getElementById(`${baseId}-section-${sectionId}`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    },
    [baseId]
  );

  useEffect(() => {
    if (openAddSpeciesOnMount) {
      setSubunitOpen((prev) => ({ ...prev, species_standards: true }));
      setShowCustomSpeciesModal(true);
      onConsumedOpenAddSpecies();
    }
  }, [openAddSpeciesOnMount, onConsumedOpenAddSpecies]);

  return {
    baseId,
    subunitOpen,
    setSubunitOpen,
    toggleSubunit,
    openSectionCount,
    allSettingsSectionsOpen,
    isEverythingOpen,
    handleToggleOpenAll,
    jumpToSection,
    activeJumpSection,
  };
}
