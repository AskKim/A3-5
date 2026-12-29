/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's genetics section: genotype, locus builder, variety helper and carrier disclosures.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exports the section component and its small state hook, and composes the `genetics/` part files.
 */
import { useState } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import type { AnimalEditorGeneticsSectionProps, H } from './genetics/shared';
import { SECTION_DIVIDER_CLASS } from './animalEditorClasses';

export function useAnimalEditorGeneticsSection() {
  const [varietyHelperOpen, setVarietyHelperOpen] = useState(false);
  const geneticsEnabled = isAppRouteEnabled('genetics');
  return { varietyHelperOpen, setVarietyHelperOpen, geneticsEnabled };
}

import { GeneticsGenotypePart } from './genetics/GeneticsGenotypePart';
import { GeneticsLocusBuilderPart } from './genetics/GeneticsLocusBuilderPart';
import { GeneticsCarriersPart } from './genetics/GeneticsCarriersPart';

export type { AnimalEditorGeneticsSectionProps } from '../../domain/animalEditorGeneticsSectionTypes';

export function AnimalEditorGeneticsSection(props: AnimalEditorGeneticsSectionProps) {
  const hook = useAnimalEditorGeneticsSection();
  return (
    <div className={SECTION_DIVIDER_CLASS}>
      <GeneticsGenotypePart {...props} {...hook} />
      <GeneticsLocusBuilderPart {...props} {...hook} />
      <GeneticsCarriersPart {...props} {...hook} />
    </div>
  );
}
