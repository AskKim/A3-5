import { useState } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import type { AnimalEditorGeneticsSectionProps, H } from '../../domain/animalEditorGeneticsSectionTypes';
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
