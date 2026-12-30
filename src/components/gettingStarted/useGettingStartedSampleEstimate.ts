/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { type Dispatch, type SetStateAction, useEffect, useRef, useState } from 'react';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { UI_YIELD_MS } from '@utils/timingConstants';
import { evaluateSampleSizeBudget } from '../../domain/onboarding';
import { type SampleEstimate, speciesKey } from './gettingStartedShared';
export function useGettingStartedSampleEstimate(
  snapshot: WorkspaceSnapshot, step: 1 | 2 | 3, deviceCapability: DeviceCapabilityController | undefined, selected: string[],
  setSelected: Dispatch<SetStateAction<string[]>>,
  setMode: Dispatch<SetStateAction<'sample' | 'empty' | 'import'>>
) {
const profiles = snapshot.speciesProfiles;
const [estimates, setEstimates] = useState<Record<string, SampleEstimate> | null>(null);
const [estimatesComplete, setEstimatesComplete] = useState(false);
const selectedRef = useRef(selected);
  selectedRef.current = selected;
const speciesSignature = profiles.map((sp) => sp.name).join('|');
const estimatesStartedRef = useRef(false);
  useEffect(() => {
    void import('../../domain/sampleData').catch(() => undefined);
  }, []);
const unmountedRef = useRef(false);
  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);
  useEffect(() => {
    if (step < 2 || estimatesStartedRef.current) return;
    estimatesStartedRef.current = true;
const speciesNames = speciesSignature.split('|').filter(Boolean);
const chosen = new Set(selectedRef.current.map(speciesKey));
const ordered = [ ...speciesNames.filter((name) => chosen.has(speciesKey(name))), ...speciesNames.filter((name) => !chosen.has(speciesKey(name))), ];
    void (async () => {
      try {
const { buildSampleDataForSpecies } = await import('../../domain/sampleData');
const next: Record<string, SampleEstimate> = {};
        for (const name of ordered) {
          if (unmountedRef.current) return;
const bundle = buildSampleDataForSpecies(name);
          next[speciesKey(name)] = bundle
            ? {
                speciesName: name, animals: bundle.animals.length,
                records:
                  bundle.animals.length +
                  bundle.animalPhotos.length +
                  bundle.cages.length +
                  bundle.breedings.length +
                  bundle.tasks.length +
                  bundle.careLogs.length +
                  bundle.shows.length +
                  bundle.woolHarvests.length +
                  (isAppRouteEnabled('feed')
                    ? bundle.feedBatches.length + bundle.feedAllocations.length
                    : 0),
              }
            : { speciesName: name, animals: 0, records: 0 };
          setEstimates({ ...next });
          await new Promise((resolve) => setTimeout(resolve, UI_YIELD_MS));
        }
        if (!unmountedRef.current) setEstimatesComplete(true);
      } catch {
        // Unreadable storage estimates show empty counts.
        if (!unmountedRef.current) {
          setEstimates({});
          setEstimatesComplete(true);
        }
      }
    })();
  }, [speciesSignature, step]);
const selectedEstimates = selected .map((name) => estimates?.[speciesKey(name)]) .filter((estimate): estimate is SampleEstimate => Boolean(estimate));
const sampleRecords = selectedEstimates.reduce((sum, estimate) => sum + estimate.records, 0);
const sampleAnimals = selectedEstimates.reduce((sum, estimate) => sum + estimate.animals, 0);
const estimatesPending = estimates === null || (!estimatesComplete && selected.some((name) => !estimates[speciesKey(name)]));
const maxRecommendedRecords = deviceCapability?.assessment.definition.maxRecommendedRecords ?? null;
const tier = deviceCapability?.assessment.tier;
const sampleBudget = evaluateSampleSizeBudget( estimatesPending ? 0 : sampleRecords, maxRecommendedRecords );
const sampleOverBudget = !estimatesPending && sampleBudget.overBudget;
  useEffect(() => {
    if (sampleOverBudget) setMode((prev) => (prev === 'sample' ? 'empty' : prev));
  }, [sampleOverBudget]);
const sampleUnmeasurable = estimatesComplete && selected.some((name) => !estimates?.[speciesKey(name)]);
  useEffect(() => {
    if (sampleUnmeasurable) setMode((prev) => (prev === 'sample' ? 'empty' : prev));
  }, [sampleUnmeasurable]);
  const toggleSpecies = (name: string) => {
    setSelected((prev) => {
      const key = speciesKey(name);
      if (prev.some((entry) => speciesKey(entry) === key)) {
        if (prev.length === 1) return prev;
        return prev.filter((entry) => speciesKey(entry) !== key);
      }
      return [...prev, name];
    });
  };
  const keepOnlySmallSample = () => {
    const sorted = [...selected].sort((a, b) => {
      const left = estimates?.[speciesKey(a)]?.records ?? Number.POSITIVE_INFINITY;
      const right = estimates?.[speciesKey(b)]?.records ?? Number.POSITIVE_INFINITY;
      return left - right;
    });
    const smallest = sorted[0];
    if (!smallest) return;
    setSelected([smallest]);
    const smallestRecords = estimates?.[speciesKey(smallest)]?.records;
    if (
      smallestRecords !== undefined &&
      !evaluateSampleSizeBudget(smallestRecords, maxRecommendedRecords).overBudget
    ) {
      setMode('sample');
    }
  };
return { profiles, estimates, estimatesPending, sampleRecords, sampleAnimals, sampleOverBudget, sampleBudget, sampleUnmeasurable, tier, toggleSpecies, keepOnlySmallSample };
}
