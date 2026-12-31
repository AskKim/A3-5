/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Charts weight gain and litter survival over time for one species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species-Isolated Rate of Gain, Comparative Weight Charts & Litter Survival Curves Lab.
 *
 * Consumes pure domain math from `src/domain/growthAnalytics.ts` to chart:
 * 1. Multi-select animal weight-at-age & Rate of Gain (ADG) on an age-in-days X-axis
 *    with user-configured target/goal weight overlays and native Cohort Benchmarks.
 * 2. Maternal & sire litter survival rates (Live Birth %, Weaning Survival %) and seasonal
 *    3-week / 6-week / 8-week weight-gain milestones.
 */

import {
  Activity,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  buildComparativeGrowthChartModel,
  buildWorkspaceCohortBenchmarkCurve,
  GROWTH_CHART_COLORS,
} from '@askkim/pedigree-growth/growthAnalytics';
import {
  addDaysIso,
  Animal,
  WorkspaceSettings,
  BreedingRecord,
  formatWeight,
  isAnimalArchived,
  isAnimalInHerd,
  normalizeTargetWeightCurve,
  resolveSpeciesWeightUnit,
  TargetWeightPoint,
  todayDateIso,
  WeightUnit,
} from '../domain/models';
import {
  formatWeightInputValue,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../domain/models/weightInput';
import { foldSearchText } from '../domain/inputSanitization';
import type { ActiveSpeciesData } from '../hooks/workspaceStore/storeFacades';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useSpeciesReset } from '../hooks/useSpeciesReset';
import { useTabListKeyboard } from '../hooks/useTabListKeyboard';
import {
  GrowthAdgSummaryTable,
  type GrowthSort,
} from './breeding/GrowthSurvivalPanels';
import { useSpreadChartHits } from './breeding/growthChartHits';
import {
  GrowthChartPlot,
  type ChartMetricMode,
  type InspectedChartPoint,
} from './breeding/GrowthChartPlot';
import { GrowthTargetCurveEditor } from './breeding/GrowthTargetCurveEditor';
import { growthTargetStatus } from '../domain/growthTargetStatus';
import { GrowthAnimalPicker } from './breeding/GrowthAnimalPicker';
import {
  GrowthSurvivalTab,
  type InspectedSeasonPoint,
  type SurvivalRole,
} from './breeding/GrowthSurvivalTab';

interface GrowthAndSurvivalLabProps {
  activeData: ActiveSpeciesData;
  settings?: WorkspaceSettings;
  preselectedAnimalIds?: string[] | null;
  onConsumePreselectedAnimalIds?: () => void;
  onSaveTargetWeightCurve?: (
    speciesId: string,
    curve: TargetWeightPoint[]
  ) => Promise<boolean> | boolean;
  onOpenBreedingOutcome?: (record: BreedingRecord) => void;
  onGoToHerd?: () => void;
  onOpenHerd?: () => void;
}

type LabTab = 'growth' | 'survival';
const LAB_TABS: readonly LabTab[] = ['growth', 'survival'];

export function GrowthAndSurvivalLab({
  activeData,
  settings,
  preselectedAnimalIds,
  onConsumePreselectedAnimalIds,
  onSaveTargetWeightCurve,
  onOpenBreedingOutcome,
  onGoToHerd,
  onOpenHerd,
}: GrowthAndSurvivalLabProps) {
  const openHerd = onGoToHerd ?? onOpenHerd;
  const { speciesProfile, animals, breedings, careLogs } = activeData;
  const sectionRef = useRef<HTMLElement | null>(null);
  const baseId = useId();
  const unit = useMemo(
    () =>
      resolveSpeciesWeightUnit(
        speciesProfile,
        settings ?? { preferredUnit: speciesProfile.preferredUnit || 'lbs_oz' }
      ),
    [speciesProfile, settings]
  );
  const weightMeta = getWeightInputMeta(unit);

  const [activeTab, setActiveTab] = useState<LabTab>('growth');
  const onTabKeyDown = useTabListKeyboard();
  const selectTabAt = (index: number) => {
    const next = LAB_TABS[index];
    if (next) setActiveTab(next);
  };
  const [chartMode, setChartMode] = useState<ChartMetricMode>('weight');
  const [animalSearch, setAnimalSearch] = useState<string>('');
  const [animalSexFilter, setAnimalSexFilter] = useState<'all' | 'Male' | 'Female'>('all');
  const [includeArchivedAnimals, setIncludeArchivedAnimals] = useState<boolean>(false);
  // The rate-of-gain filter and order live here so the phone cards and the desktop table cannot
  // disagree, and the choice survives a tab or chart-mode change.
  const [adgQuery, setAdgQuery] = useState<string>('');
  const [adgSort, setAdgSort] = useState<GrowthSort>('chart');
  const [inspectedPoint, setInspectedPoint] = useState<InspectedChartPoint | null>(null);
  // Survival tab controls live here so they survive a tab or species-view change while the lab is
  // open; the species reset below still clears them, as the tab's own reset did.
  const [survivalRole, setSurvivalRole] = useState<SurvivalRole>('dam');
  const [seasonFilter, setSeasonFilter] = useState<string>('all');
  const [expandedParentKey, setExpandedParentKey] = useState<string | null>(null);
  const [inspectedSeason, setInspectedSeason] = useState<InspectedSeasonPoint | null>(null);

  // Target Curve Inline Editor
  const [editingTargetCurve, setEditingTargetCurve] = useState<boolean>(false);
  const [targetCurveSaveError, setTargetCurveSaveError] = useState<string | null>(null);
  const [draftTargetPoints, setDraftTargetPoints] = useState<
    Array<{ id: string; ageDaysInput: string; weightInput: string; weightUnit: WeightUnit; label: string }>
  >([]);
  const targetSaveLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });

  // Target weight check panel state
  const [showTargetCheck, setShowTargetCheck] = useState<boolean>(false);
  const [targetThresholdPercent, setTargetThresholdPercent] = useState<number>(5);
  const [exportFormat, setExportFormat] = useState<'svg' | 'png'>('svg');
  const targetCheckToggleRef = useRef<HTMLButtonElement | null>(null);

  // Index weight log counts per animal for quick picker badges/presets
  const weightLogCountByAnimalId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const log of careLogs) {
      if (log.weightGrams <= 0) continue;
      counts.set(log.animalId, (counts.get(log.animalId) || 0) + 1);
    }
    return counts;
  }, [careLogs]);

  // Default smart initial selection: up to 4 animals in the active species with birthDate & weigh-ins.
  // A once-weighed senior must not crowd out growing stock, so the pick runs in tiers: animals with
  // at least 2 weigh-ins in the last 180 days, then juniors under 180 days with a weigh-in, then any
  // eligible animal. Within a tier the ranking is the historical one (log count, newest DOB, name).
  const defaultAnimalIds = useMemo(() => {
    const referenceIso = todayDateIso();
    const recentCutoffIso = addDaysIso(referenceIso, -180);
    const recentWeightCountByAnimalId = new Map<string, number>();
    for (const log of careLogs) {
      if (log.weightGrams <= 0) continue;
      const logDateIso = log.dateIso.slice(0, 10);
      if (!logDateIso || logDateIso < recentCutoffIso) continue;
      recentWeightCountByAnimalId.set(
        log.animalId,
        (recentWeightCountByAnimalId.get(log.animalId) || 0) + 1
      );
    }

    const ranked = animals
      .filter((a) => isAnimalInHerd(a) && Boolean(a.birthDateIso))
      .map((a) => ({
        animal: a,
        logsCount: weightLogCountByAnimalId.get(a.id) || 0,
        hasWeight: a.weightGrams > 0,
        recentLogs: recentWeightCountByAnimalId.get(a.id) || 0,
        isGrowingJunior: (a.birthDateIso || '') >= recentCutoffIso,
      }))
      .filter((x) => x.logsCount > 0 || x.hasWeight)
      .sort(
        (a, b) =>
          b.logsCount - a.logsCount ||
          (b.animal.birthDateIso || '').localeCompare(a.animal.birthDateIso || '') ||
          a.animal.name.localeCompare(b.animal.name)
      );

    const picked: typeof ranked = [];
    const takeTier = (matches: (entry: (typeof ranked)[number]) => boolean) => {
      for (const entry of ranked) {
        if (picked.length >= 4) return;
        if (picked.includes(entry)) continue;
        if (matches(entry)) picked.push(entry);
      }
    };
    takeTier((entry) => entry.recentLogs >= 2);
    // A junior whose only growth data is the weight on its card still counts as growing stock: the
    // chart plots that weight at its age from birth, so it belongs in the opening pick.
    takeTier((entry) => entry.isGrowingJunior && (entry.logsCount > 0 || entry.hasWeight));
    // Only a species with no weighed growing stock falls back to the whole ranked list. Padding the
    // pick to four with an old once-weighed animal would stretch the axis to that animal's age and
    // squeeze the real curves into a corner of the plot, so a short pick is the better opening.
    if (picked.length === 0) takeTier(() => true);

    return picked.map((x) => x.animal.id);
  }, [animals, weightLogCountByAnimalId, careLogs]);

  // An overlay that holds no points must never start checked: a hidden overlay would still widen
  // the age axis, pushing the real curves into a corner of the plot.
  const targetCurvePointCount = useMemo(
    () => normalizeTargetWeightCurve(speciesProfile.targetWeightCurve).length,
    [speciesProfile.targetWeightCurve]
  );
  const cohortBenchmarkPointCount = useMemo(
    () =>
      buildWorkspaceCohortBenchmarkCurve({
        animals,
        careLogs,
        speciesName: speciesProfile.name,
      }).length,
    [animals, careLogs, speciesProfile.name]
  );
  const hasCohortBenchmark = cohortBenchmarkPointCount > 0;
  const [showTargetCurve, setShowTargetCurve] = useState<boolean>(() => targetCurvePointCount > 0);
  const [showCohortBenchmark, setShowCohortBenchmark] = useState<boolean>(() => hasCohortBenchmark);

  // A curve with no points is off, not a switch the breeder can flip into a blank overlay. The
  // moment a first point exists the overlay turns itself on, and the count is remembered so a
  // deliberate off stays off while points remain.
  const targetCurveAvailable = targetCurvePointCount > 0;
  const targetCurveOn = targetCurveAvailable && showTargetCurve;
  // The same rule for the cohort: no points means the switch is off and says why, never a
  // checked overlay that plots an empty (or flat zero) line.
  const cohortBenchmarkAvailable = cohortBenchmarkPointCount > 0;
  const cohortBenchmarkOn = cohortBenchmarkAvailable && showCohortBenchmark;
  const previousCohortPointCount = useRef(cohortBenchmarkPointCount);
  useEffect(() => {
    if (previousCohortPointCount.current === 0 && cohortBenchmarkPointCount > 0) {
      setShowCohortBenchmark(true);
    }
    previousCohortPointCount.current = cohortBenchmarkPointCount;
  }, [cohortBenchmarkPointCount]);
  const previousTargetPointCount = useRef(targetCurvePointCount);
  useEffect(() => {
    if (previousTargetPointCount.current === 0 && targetCurvePointCount > 0) {
      setShowTargetCurve(true);
    }
    previousTargetPointCount.current = targetCurvePointCount;
  }, [targetCurvePointCount]);

  const [selectedAnimalIds, setSelectedAnimalIds] = useState<string[]>(defaultAnimalIds);
  const [selectionCapNotice, setSelectionCapNotice] = useState<string | null>(null);

  // Re-initialize cleanly when switching species
  useSpeciesReset(speciesProfile.name, () => {
    setSelectedAnimalIds(defaultAnimalIds);
    setShowTargetCurve(targetCurvePointCount > 0);
    setShowCohortBenchmark(hasCohortBenchmark);
    setSelectionCapNotice(null);
    setAnimalSearch('');
    setAnimalSexFilter('all');
    setInspectedPoint(null);
    setEditingTargetCurve(false);
    setTargetCurveSaveError(null);
    setSeasonFilter('all');
    setExpandedParentKey(null);
    setInspectedSeason(null);
  });

  // Consume external pre-selection (e.g. from HerdScreen "Compare Rate of Gain")
  useEffect(() => {
    if (!preselectedAnimalIds || preselectedAnimalIds.length === 0) return;
    const validIds = preselectedAnimalIds.filter((id) => animals.some((a) => a.id === id));
    if (validIds.length > 0) {
      setActiveTab('growth');
      setSelectedAnimalIds(validIds.slice(0, 8));
      setInspectedPoint(null);
      if (sectionRef.current && typeof sectionRef.current.scrollIntoView === 'function') {
        sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    onConsumePreselectedAnimalIds?.();
  }, [preselectedAnimalIds, animals, onConsumePreselectedAnimalIds]);

  const selectedIdSet = useMemo(() => new Set(selectedAnimalIds), [selectedAnimalIds]);

  const candidateAnimals = useMemo(() => {
    const q = foldSearchText(animalSearch);
    return animals
      .filter((a) => {
        if (!includeArchivedAnimals && isAnimalArchived(a) && !selectedIdSet.has(a.id)) {
          return false;
        }
        if (animalSexFilter !== 'all' && a.sex !== animalSexFilter) return false;
        if (!q) return true;
        return (
          foldSearchText(a.name).includes(q) ||
          foldSearchText(a.tattoo).includes(q) ||
          foldSearchText(a.breed).includes(q)
        );
      })
      .sort((a, b) => {
        const aSel = selectedIdSet.has(a.id) ? 1 : 0;
        const bSel = selectedIdSet.has(b.id) ? 1 : 0;
        if (aSel !== bSel) return bSel - aSel;
        const aLogs = weightLogCountByAnimalId.get(a.id) || 0;
        const bLogs = weightLogCountByAnimalId.get(b.id) || 0;
        if (aLogs !== bLogs) return bLogs - aLogs;
        return a.name.localeCompare(b.name);
      });
  }, [
    animals,
    includeArchivedAnimals,
    selectedIdSet,
    animalSexFilter,
    animalSearch,
    weightLogCountByAnimalId,
  ]);

  const growthPickerFilterActive =
    animalSearch.trim() !== '' ||
    animalSexFilter !== 'all' ||
    includeArchivedAnimals;

  const toggleAnimalSelection = (animalId: string) => {
    setInspectedPoint(null);
    if (selectedAnimalIds.includes(animalId)) {
      setSelectionCapNotice(null);
      setSelectedAnimalIds(selectedAnimalIds.filter((id) => id !== animalId));
      return;
    }
    if (selectedAnimalIds.length >= 8) {
      // Refuse rather than evict: dropping the oldest series re-colors every other line and
      // changes a chart the user did not ask to change.
      setSelectionCapNotice('Compare up to 8 animals — remove one to add another.');
      return;
    }
    setSelectionCapNotice(null);
    setSelectedAnimalIds([...selectedAnimalIds, animalId]);
  };

  const applyPresetSelection = (preset: 'multi' | 'juniors' | 'littermates' | 'clear') => {
    setInspectedPoint(null);
    setSelectionCapNotice(null);
    if (preset === 'clear') {
      setSelectedAnimalIds([]);
      return;
    }
    if (preset === 'multi') {
      const ids = candidateAnimals
        .filter((a) => (weightLogCountByAnimalId.get(a.id) || 0) >= 2 && Boolean(a.birthDateIso))
        .sort(
          (a, b) =>
            (weightLogCountByAnimalId.get(b.id) || 0) -
            (weightLogCountByAnimalId.get(a.id) || 0)
        )
        .slice(0, 6)
        .map((a) => a.id);
      if (ids.length === 0) {
        setSelectionCapNotice(
          `No ${speciesProfile.name.toLowerCase()} has two or more weight logs yet.`
        );
        return;
      }
      setSelectedAnimalIds(ids);
      return;
    }
    if (preset === 'juniors') {
      const ids = candidateAnimals
        .filter((a) => !isAnimalArchived(a) && a.status === 'Junior' && Boolean(a.birthDateIso))
        .slice(0, 6)
        .map((a) => a.id);
      if (ids.length === 0) {
        setSelectionCapNotice(
          `No active junior ${speciesProfile.name.toLowerCase()}s match this preset.`
        );
        return;
      }
      setSelectedAnimalIds(ids);
      return;
    }
    if (preset === 'littermates') {
      // Find largest group of animals sharing (damId + birthDateIso)
      const groups = new Map<string, Animal[]>();
      for (const a of candidateAnimals) {
        if (!a.birthDateIso || !a.damId) continue;
        const key = `${a.damId}::${a.birthDateIso}`;
        const list = groups.get(key) || [];
        list.push(a);
        groups.set(key, list);
      }
      const best = Array.from(groups.values()).sort((a, b) => b.length - a.length)[0];
      if (best && best.length > 0) {
        setSelectedAnimalIds(best.slice(0, 8).map((a) => a.id));
      } else {
        setSelectionCapNotice(
          `No ${speciesProfile.name.toLowerCase()} group shares a dam and birth date yet.`
        );
      }
    }
  };

  const chartModel = useMemo(
    () =>
      buildComparativeGrowthChartModel({
        animals,
        selectedAnimalIds,
        careLogs,
        speciesProfile,
        includeCohortBenchmark: cohortBenchmarkOn,
        includeTargetCurve: targetCurveOn,
      }),
    [animals, selectedAnimalIds, careLogs, speciesProfile, cohortBenchmarkOn, targetCurveOn]
  );

  const openTargetEditor = () => {
    setTargetCurveSaveError(null);
    const existing = normalizeTargetWeightCurve(speciesProfile.targetWeightCurve);
    if (existing.length > 0) {
      setDraftTargetPoints(
        existing.map((pt, idx) => ({
          id: `tp-${idx}-${pt.ageDays}`,
          ageDaysInput: String(pt.ageDays),
          weightInput: formatWeightInputValue(pt.weightGrams, unit),
          weightUnit: unit,
          label: pt.label || '',
        }))
      );
    } else {
      const weanDay = Math.max(21, speciesProfile.weanDaysAfterBirth || 42);
      setDraftTargetPoints([
        { id: 'tp-new-1', ageDaysInput: '21', weightInput: '', weightUnit: unit, label: '3-Week Target' },
        {
          id: 'tp-new-2',
          ageDaysInput: String(weanDay),
          weightInput: '',
          weightUnit: unit,
          label: 'Weaning Target',
        },
        { id: 'tp-new-3', ageDaysInput: '56', weightInput: '', weightUnit: unit, label: '8-Week Target' },
      ]);
    }
    setEditingTargetCurve(true);
  };

  const handleSaveTargetCurve = async () => {
    if (!onSaveTargetWeightCurve) return;
    setTargetCurveSaveError(null);
    await targetSaveLock.runLocked(async () => {
      const points: TargetWeightPoint[] = [];
      for (const row of draftTargetPoints) {
        const ageDays = Number(row.ageDaysInput);
        const weightGrams = parseWeightInputToGrams(row.weightInput, row.weightUnit);
        if (!Number.isFinite(ageDays) || ageDays < 0 || weightGrams <= 0) continue;
        points.push({
          ageDays: Math.round(ageDays),
          weightGrams,
          ...(row.label.trim() ? { label: row.label.trim() } : {}),
        });
      }
      if (points.length === 0) {
        setTargetCurveSaveError(
          'Add at least one goal point with a weight above zero before saving.'
        );
        return;
      }
      const ok = await onSaveTargetWeightCurve(speciesProfile.id, points);
      if (ok) {
        setEditingTargetCurve(false);
        setShowTargetCurve(true);
      } else {
        setTargetCurveSaveError('Could not save the goal curve. Try again.');
      }
    });
  };

  // SVG Chart Geometry for Comparative Growth & ADG
  const chartGeom = useMemo(() => {
    const width = 760;
    const height = 310;
    const padL = 62;
    const padR = 24;
    const padT = 22;
    const padB = 42;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const minAge = chartModel.minAgeDays;
    const maxAge = Math.max(minAge + 7, chartModel.maxAgeDays);
    const xOfAge = (age: number) => padL + ((age - minAge) / Math.max(1, maxAge - minAge)) * plotW;

    const yMin = chartMode === 'weight' ? 0 : Math.min(0, chartModel.minAdgGramsPerDay * 1.1);
    const yMaxRaw =
      chartMode === 'weight'
        ? chartModel.maxWeightGrams * 1.12
        : Math.max(10, chartModel.maxAdgGramsPerDay * 1.15);
    const yMax = yMaxRaw > yMin ? yMaxRaw : yMin + 10;

    const yOfVal = (val: number) =>
      padT + plotH - ((val - yMin) / Math.max(0.001, yMax - yMin)) * plotH;

    const xTicks: number[] = [];
    const ageSpan = maxAge - minAge;
    const step = ageSpan <= 60 ? 14 : ageSpan <= 140 ? 21 : ageSpan <= 280 ? 30 : 60;
    for (let a = 0; a <= maxAge; a += step) {
      xTicks.push(a);
    }
    if (xTicks[xTicks.length - 1] !== maxAge) {
      xTicks.push(maxAge);
    }

    const yTicks: number[] = [];
    for (let i = 0; i <= 4; i += 1) {
      yTicks.push(yMin + ((yMax - yMin) * i) / 4);
    }

    return { width, height, padL, padR, padT, padB, plotW, plotH, xOfAge, yOfVal, xTicks, yTicks };
  }, [chartModel, chartMode]);

  const seriesWithoutBirthDate = useMemo(
    () => chartModel.series.filter((s) => !s.hasBirthDate),
    [chartModel.series]
  );
  const seriesWithNoWeights = useMemo(
    () => chartModel.series.filter((s) => s.hasBirthDate && s.points.length === 0),
    [chartModel.series]
  );

  const plottedSeries = useMemo(
    () =>
      chartModel.series.map((s, idx) => ({
        ...s,
        color: GROWTH_CHART_COLORS[idx % GROWTH_CHART_COLORS.length],
      })),
    [chartModel.series]
  );

  // Touch targets for the plotted points are HTML buttons laid over the SVG so each stays 44 x 44
  // CSS pixels at every chart width. The SVG circles keep their drawn radius and position.
  const growthHitPoints = useMemo(
    () =>
      plottedSeries.flatMap((s) => {
        const plotPts =
          chartMode === 'weight'
            ? s.points.map((pt) => ({ pt, val: pt.weightGrams }))
            : s.points
                .filter((pt) => pt.segmentAdgGramsPerDay !== null)
                .map((pt) => ({ pt, val: pt.segmentAdgGramsPerDay ?? 0 }));
        return plotPts.map(({ pt, val }) => {
          const cx = chartGeom.xOfAge(pt.ageDays);
          const cy = chartGeom.yOfVal(val);
          const info: InspectedChartPoint = {
            animalId: s.animal.id,
            animalName: s.animal.name,
            color: s.color,
            ageDays: pt.ageDays,
            dateIso: pt.dateIso,
            weightGrams: pt.weightGrams,
            segmentAdgGramsPerDay: pt.segmentAdgGramsPerDay,
            label: pt.label,
            source: pt.source,
          };
          return {
            key: `${s.animal.id}-${pt.ageDays}-${pt.dateIso}`,
            label: `${s.animal.name} at ${pt.ageDays} days: ${formatWeight(
              pt.weightGrams,
              unit
            )}`,
            leftPct: (cx / chartGeom.width) * 100,
            topPct: (cy / chartGeom.height) * 100,
            info,
          };
        });
      }),
    [plottedSeries, chartMode, chartGeom, unit]
  );

  const { wrapperRef: growthChartRef, positionedHits: growthHitTargets } =
    useSpreadChartHits(growthHitPoints, true);

  // Close the target weight check panel on Escape and restore focus.
  useEffect(() => {
    if (!showTargetCheck) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowTargetCheck(false);
        targetCheckToggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showTargetCheck]);

  const growoutAnimals = useMemo(
    () => animals.filter((a) => isAnimalInHerd(a) && !isAnimalArchived(a)),
    [animals]
  );

  const targetStatusRows = useMemo(
    () =>
      growoutAnimals.map((animal) => ({
        animal,
        result: growthTargetStatus({
          animal,
          targetCurve: speciesProfile.targetWeightCurve,
          asOfDate: todayDateIso(),
          thresholdPercent: targetThresholdPercent,
        }),
      })),
    [growoutAnimals, speciesProfile.targetWeightCurve, targetThresholdPercent]
  );

  const behindCount = useMemo(
    () => targetStatusRows.filter((row) => row.result.status === 'behind').length,
    [targetStatusRows]
  );

  const statusLabel = (status: string) => {
    if (status === 'on-track') return 'on track';
    if (status === 'behind') return 'behind';
    if (status === 'no-target') return 'no target';
    return 'no weight';
  };

  const handleExportChart = () => {
    const container = growthChartRef.current;
    const svg = container?.querySelector('svg');
    if (!svg) return;
    const svgString = new XMLSerializer().serializeToString(svg);
    const downloadBlob = (blob: Blob, filename: string) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    };
    if (exportFormat === 'png') {
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = chartGeom.width;
        canvas.height = chartGeom.height;
        const context = canvas.getContext('2d');
        if (context) {
          context.fillStyle = '#ffffff';
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0);
        }
        canvas.toBlob((blob) => {
          if (blob) downloadBlob(blob, 'growth-chart.png');
          URL.revokeObjectURL(url);
        }, 'image/png');
      };
      image.src = url;
    } else {
      downloadBlob(new Blob([svgString], { type: 'image/svg+xml' }), 'growth-chart.svg');
    }
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby={`${baseId}-heading`}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-2 sm:p-6 space-y-5"
    >
      {/* Header + Segmented View Switch */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--workspace-border)] pb-4">
        <div className="space-y-1">
          <h2 id={`${baseId}-heading`} className="font-display text-xl font-semibold">
            {speciesProfile.name} Rate of Gain &amp; Litter Survival Analytics
          </h2>
          <p className="text-xs text-[var(--workspace-muted)]">
            Compare individual growth curves against your workspace cohort or custom goal curve, and
            track seasonal {speciesProfile.femaleLabel.toLowerCase()} /{' '}
            {speciesProfile.maleLabel.toLowerCase()} litter survival &amp; weaning weights.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Growth and survival analytics tabs"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] self-start max-w-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'growth'}
            tabIndex={activeTab === 'growth' ? 0 : -1}
            onKeyDown={(event) => onTabKeyDown(event, selectTabAt)}
            onClick={() => setActiveTab('growth')}
            className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'growth'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
            Comparative Rate of Gain
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'survival'}
            tabIndex={activeTab === 'survival' ? 0 : -1}
            onKeyDown={(event) => onTabKeyDown(event, selectTabAt)}
            onClick={() => setActiveTab('survival')}
            className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'survival'
                ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
            }`}
          >
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            Litter Survival &amp; Parent Curves
          </button>
        </div>
      </div>

      {/* TAB 1: COMPARATIVE RATE OF GAIN & WEIGHT-AT-AGE */}
      {activeTab === 'growth' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 4 cols: Multi-Select Animal Picker & Curve Overlays */}
          <div className="lg:col-span-4 space-y-4">
            <GrowthAnimalPicker
              speciesProfile={speciesProfile}
              selectedAnimalIds={selectedAnimalIds}
              selectedIdSet={selectedIdSet}
              candidateAnimals={candidateAnimals}
              animals={animals}
              weightLogCountByAnimalId={weightLogCountByAnimalId}
              growthPickerFilterActive={growthPickerFilterActive}
              animalSearch={animalSearch}
              setAnimalSearch={setAnimalSearch}
              animalSexFilter={animalSexFilter}
              setAnimalSexFilter={setAnimalSexFilter}
              includeArchivedAnimals={includeArchivedAnimals}
              setIncludeArchivedAnimals={setIncludeArchivedAnimals}
              selectionCapNotice={selectionCapNotice}
              applyPresetSelection={applyPresetSelection}
              toggleAnimalSelection={toggleAnimalSelection}
              unit={unit}
              onGoToHerd={openHerd}
            />

            <GrowthTargetCurveEditor
              baseId={baseId}
              speciesProfile={speciesProfile}
              unit={unit}
              weightMeta={weightMeta}
              chartModel={chartModel}
              cohortBenchmarkPointCount={cohortBenchmarkPointCount}
              cohortBenchmarkAvailable={cohortBenchmarkAvailable}
              cohortBenchmarkOn={cohortBenchmarkOn}
              setShowCohortBenchmark={setShowCohortBenchmark}
              targetCurveAvailable={targetCurveAvailable}
              targetCurveOn={targetCurveOn}
              setShowTargetCurve={setShowTargetCurve}
              editingTargetCurve={editingTargetCurve}
              setEditingTargetCurve={setEditingTargetCurve}
              openTargetEditor={openTargetEditor}
              draftTargetPoints={draftTargetPoints}
              setDraftTargetPoints={setDraftTargetPoints}
              handleSaveTargetCurve={handleSaveTargetCurve}
              targetSaveLock={targetSaveLock}
              targetCurveSaveError={targetCurveSaveError}
              onSaveTargetWeightCurve={onSaveTargetWeightCurve}
            />

            {/* Target weight check panel */}
            <div className="space-y-2">
              <button
                ref={targetCheckToggleRef}
                type="button"
                onClick={() => setShowTargetCheck((value) => !value)}
                aria-expanded={showTargetCheck}
                aria-controls={`${baseId}-target-check-panel`}
                className="min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
              >
                Target weight check
              </button>

              {showTargetCheck && (
                <div
                  id={`${baseId}-target-check-panel`}
                  className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">Target weight check</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setShowTargetCheck(false);
                        targetCheckToggleRef.current?.focus();
                      }}
                      className="min-h-11 min-w-11 px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                    >
                      Close
                    </button>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`${baseId}-target-threshold`}
                      className="text-xs font-medium text-[var(--workspace-ink)]"
                    >
                      Threshold percent
                    </label>
                    <input
                      id={`${baseId}-target-threshold`}
                      type="number"
                      min={0}
                      value={targetThresholdPercent}
                      onChange={(event) => {
                        const next = Number(event.target.value);
                        setTargetThresholdPercent(Number.isFinite(next) ? next : 0);
                      }}
                      className="min-h-11 w-full max-w-[8rem] px-2 py-1 rounded-md bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                    />
                  </div>

                  <p role="status" aria-live="polite" className="text-xs text-[var(--workspace-ink)]">
                    {behindCount} {behindCount === 1 ? 'animal' : 'animals'} behind
                  </p>

                  {targetStatusRows.length === 0 ? (
                    <p className="text-xs text-[var(--workspace-muted)]">No growout animals.</p>
                  ) : (
                    <ul className="space-y-1">
                      {targetStatusRows.map(({ animal, result }) => (
                        <li
                          key={animal.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="min-w-0 truncate">{animal.name}</span>
                          <span className="shrink-0 text-[var(--workspace-muted)]">
                            {statusLabel(result.status)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor={`${baseId}-export-format`}
                      className="text-xs font-medium text-[var(--workspace-ink)]"
                    >
                      Export format
                    </label>
                    <select
                      id={`${baseId}-export-format`}
                      value={exportFormat}
                      onChange={(event) => setExportFormat(event.target.value as 'svg' | 'png')}
                      className="min-h-11 px-2 py-1 rounded-md bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                    >
                      <option value="svg">SVG</option>
                      <option value="png">PNG</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleExportChart}
                      className="min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                    >
                      Export chart
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right 8 cols: Interactive Age-in-Days Chart + Comparative Table */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                <button
                  type="button"
                  onClick={() => setChartMode('weight')}
                  // A filter chip: it says which chart is showing, so a screen reader hears the state.
                  aria-pressed={chartMode === 'weight'}
                  className={`min-h-[44px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                    chartMode === 'weight'
                      ? 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] border border-[var(--workspace-border)]'
                      : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  Weight at Age ({weightMeta.shortUnit})
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('adg')}
                  aria-pressed={chartMode === 'adg'}
                  className={`min-h-[44px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                    chartMode === 'adg'
                      ? 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] border border-[var(--workspace-border)]'
                      : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  Rate of Gain (ADG)
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--workspace-muted)]">
                {cohortBenchmarkOn && chartModel.cohortCurve.length > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-4 border-t-2 border-dotted border-[var(--workspace-muted)]" />
                    Workspace Cohort Avg
                  </span>
                )}
                {showTargetCurve && chartModel.targetCurve.length > 0 && chartMode === 'weight' && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-4 border-t-2 border-dashed border-[var(--workspace-terracotta)]" />
                    Target Curve
                  </span>
                )}
              </div>
            </div>

            <GrowthChartPlot
              chartModel={chartModel}
              chartMode={chartMode}
              speciesProfile={speciesProfile}
              unit={unit}
              chartGeom={chartGeom}
              plottedSeries={plottedSeries}
              inspectedPoint={inspectedPoint}
              setInspectedPoint={setInspectedPoint}
              growthChartRef={growthChartRef}
              growthHitTargets={growthHitTargets}
              showTargetCurve={showTargetCurve}
              cohortBenchmarkOn={cohortBenchmarkOn}
              onGoToHerd={openHerd}
            />

            {(seriesWithoutBirthDate.length > 0 || seriesWithNoWeights.length > 0) && (
              <div className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)]/50 border border-[var(--workspace-terracotta)]/50 text-xs space-y-1">
                {seriesWithoutBirthDate.length > 0 && (
                  <div>
                    <strong>Missing Birth Date:</strong>{' '}
                    {seriesWithoutBirthDate.map((s) => s.animal.name).join(', ')} — add a Birth
                    Date in Herd to align points on the Age (Days) axis.
                  </div>
                )}
                {seriesWithNoWeights.length > 0 && (
                  <div>
                    <strong>No Weight Recorded:</strong>{' '}
                    {seriesWithNoWeights.map((s) => s.animal.name).join(', ')} — log at least 1
                    Weight Check in Herd.
                  </div>
                )}
              </div>
            )}

            {/* Comparative ADG Summary Table */}
            {plottedSeries.length > 0 && (
              <GrowthAdgSummaryTable
                plottedSeries={plottedSeries}
                unit={unit}
                query={adgQuery}
                sort={adgSort}
                onQueryChange={setAdgQuery}
                onSortChange={setAdgSort}
              />
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LITTER SURVIVAL & PARENT PERFORMANCE CURVES */}
      {activeTab === 'survival' && (
        <GrowthSurvivalTab
          baseId={baseId}
          speciesProfile={speciesProfile}
          animals={animals}
          breedings={breedings}
          careLogs={careLogs}
          unit={unit}
          onOpenBreedingOutcome={onOpenBreedingOutcome}
          onGoToHerd={openHerd}
          survivalRole={survivalRole}
          setSurvivalRole={setSurvivalRole}
          seasonFilter={seasonFilter}
          setSeasonFilter={setSeasonFilter}
          expandedParentKey={expandedParentKey}
          setExpandedParentKey={setExpandedParentKey}
          inspectedSeason={inspectedSeason}
          setInspectedSeason={setInspectedSeason}
        />
      )}
    </section>
  );
}
