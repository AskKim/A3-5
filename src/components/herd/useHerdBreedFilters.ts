/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the herd list's breed, sex and age filter state and the breed menu refs.
 * PART 2 — FOR AI / DEVELOPERS: The breed-filter concern split out of HerdScreen (R11 cluster A).
 */

import { useRef, useState } from 'react';
import type { HerdAgeFilter } from './herdSelectors';

export function useHerdBreedFilters() {
  const [breedFilter, setBreedFilter] = useState('');
  const [sexFilter, setSexFilter] = useState<'all' | 'Male' | 'Female'>('all');
  const [ageFilter, setAgeFilter] = useState<HerdAgeFilter>('all');
  const [breedMenuOpen, setBreedMenuOpen] = useState(false);
  const breedMenuRef = useRef<HTMLDivElement | null>(null);
  const breedMenuButtonRef = useRef<HTMLButtonElement | null>(null);
  return [
    breedFilter,
    setBreedFilter,
    sexFilter,
    setSexFilter,
    ageFilter,
    setAgeFilter,
    breedMenuOpen,
    setBreedMenuOpen,
    breedMenuRef,
    breedMenuButtonRef,
  ] as const;
}
