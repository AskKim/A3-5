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
  Check,
  Edit3,
  Plus,
  RotateCcw,
  Scale,
  Search,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react';
import {
  buildComparativeGrowthChartModel,
  buildWorkspaceCohortBenchmarkCurve,
  evaluateLitterSurvivalAndMilestones,
  formatCompactWeightAxisTick,
  formatRateOfGain,
  GROWTH_CHART_COLORS,
  ParentSurvivalPerformanceSummary,
} from '../domain/growthAnalytics';
import {
  addDaysIso,
  Animal,
  chartXAt,
  WorkspaceSettings,
  BreedingRecord,
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  isAnimalArchived,
  isAnimalInHerd,
  normalizeTargetWeightCurve,
  resolveSpeciesWeightUnit,
  TargetWeightPoint,
  todayDateIso,
  WeightUnit,
  getSpeciesParentLabels,
  nowEpochMs,
} from '../domain/models';
import {
  formatWeightInputValue,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../domain/models/weightInput';
import type { ActiveSpeciesData } from '../hooks/workspaceStore/storeFacades';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { WeightField } from './WeightUnitSelect';
import { useSpeciesReset } from '../hooks/useSpeciesReset';
import {
  GrowthAdgSummaryTable,
  SurvivalParentPerformancePanel,
  type GrowthSort,
} from './breeding/GrowthSurvivalPanels';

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
}

type LabTab = 'growth' | 'survival';
type ChartMetricMode = 'weight' | 'adg';
type SurvivalRole = 'dam' | 'sire';

interface InspectedChartPoint {
  animalId: string;
  animalName: string;
  color: string;
  ageDays: number;
  dateIso: string;
  weightGrams: number;
  segmentAdgGramsPerDay: number | null;
  label: string;
  source: 'care_log' | 'profile_weight';
}

interface InspectedSeasonPoint {
  seasonKey: string;
  littersBornCount: number;
  missedCount: number;
  liveBirthRatePct: number | null;
  weaningSurvivalRatePct: number | null;
  avg3WeekGrams: number | null;
  avg6WeekGrams: number | null;
  avg8WeekGrams: number | null;
}

/** Resolve a pointer tap inside overlapping 44 px chart targets to the nearest point. */
function nearestChartHit<T extends { leftPct: number; topPct: number }>(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  hits: readonly T[]
): T | null {
  if (rect.width === 0 || rect.height === 0) return null;
  let best: T | null = null;
  let bestDistance = 22 * 22;
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  for (const hit of hits) {
    const dx = (hit.leftPct / 100) * rect.width - x;
    const dy = (hit.topPct / 100) * rect.height - y;
    const distance = dx * dx + dy * dy;
    if (distance <= bestDistance) {
      best = hit;
      bestDistance = distance;
    }
  }
  return best;
}

const CHART_HIT_MIN_SIZE_PX = 44;
const CHART_HIT_GAP_PX = 2;

/**
 * Spread chart point buttons that would overlap in the rendered layout so each keeps its own
 * 44 x 44 px box. Points in the same vertical band are separated along the x axis by the minimum
 * amount and centred on their original mean; the whole set is then kept inside the viewport when
 * it fits. The drawn SVG dots are not moved.
 */
function spreadChartHitPoints<T extends { leftPct: number; topPct: number }>(
  hits: readonly T[],
  box: { left: number; top: number; width: number; height: number },
  viewportWidth: number
): T[] {
  if (hits.length <= 1 || box.width <= 0 || box.height <= 0) return [...hits];
  const minGap = CHART_HIT_MIN_SIZE_PX + CHART_HIT_GAP_PX;
  const half = CHART_HIT_MIN_SIZE_PX / 2;
  const points = hits.map((hit, index) => ({
    index,
    x: box.left + (hit.leftPct / 100) * box.width,
    y: box.top + (hit.topPct / 100) * box.height,
  }));
  const parent = points.map((_, index) => index);
  const find = (index: number): number =>
    parent[index] === index ? index : (parent[index] = find(parent[index]));
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      if (Math.abs(points[i].y - points[j].y) < minGap) union(i, j);
    }
  }
  const groups = new Map<number, typeof points>();
  for (const point of points) {
    const root = find(point.index);
    const group = groups.get(root);
    if (group) group.push(point);
    else groups.set(root, [point]);
  }
  const placedX = new Map<number, number>();
  for (const group of groups.values()) {
    const ordered = [...group].sort((a, b) => a.x - b.x || a.y - b.y);
    const xs = ordered.map((point) => point.x);
    for (let i = 1; i < xs.length; i += 1) {
      xs[i] = Math.max(xs[i], xs[i - 1] + minGap);
    }
    const desiredMean = ordered.reduce((sum, point) => sum + point.x, 0) / ordered.length;
    const currentMean = xs.reduce((sum, x) => sum + x, 0) / xs.length;
    const shift = desiredMean - currentMean;
    ordered.forEach((point, i) => placedX.set(point.index, xs[i] + shift));
  }
  const xs = [...placedX.values()];
  const leftEdge = Math.min(...xs) - half;
  const rightEdge = Math.max(...xs) + half;
  const span = rightEdge - leftEdge;
  let clampShift = 0;
  if (viewportWidth >= span) {
    if (leftEdge < 0) clampShift = -leftEdge;
    else if (rightEdge > viewportWidth) clampShift = viewportWidth - rightEdge;
  }
  return hits.map((hit, index) => {
    const placed = placedX.get(index);
    if (placed === undefined) return hit;
    return {
      ...hit,
      leftPct: ((placed + clampShift - box.left) / box.width) * 100,
    };
  });
}

/** Track a chart wrapper's rendered box and spread its point buttons so none overlap. */
function useSpreadChartHits<T extends { leftPct: number; topPct: number }>(hits: readonly T[]): {
  wrapperRef: RefObject<HTMLDivElement | null>;
  positionedHits: T[];
} {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState({ left: 0, top: 0, width: 0, height: 0, viewportWidth: 0 });
  useEffect(() => {
    const element = wrapperRef.current;
    if (!element) return;
    const update = () => {
      const rect = element.getBoundingClientRect();
      setBox((previous) =>
        previous.left === rect.left &&
        previous.top === rect.top &&
        previous.width === rect.width &&
        previous.height === rect.height &&
        previous.viewportWidth === window.innerWidth
          ? previous
          : {
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
              viewportWidth: window.innerWidth,
            }
      );
    };
    update();
    window.addEventListener('resize', update);
    if (typeof ResizeObserver === 'undefined') {
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);
  const positionedHits = useMemo(
    () => spreadChartHitPoints(hits, box, box.viewportWidth),
    [hits, box]
  );
  return { wrapperRef, positionedHits };
}

export function GrowthAndSurvivalLab({
  activeData,
  settings,
  preselectedAnimalIds,
  onConsumePreselectedAnimalIds,
  onSaveTargetWeightCurve,
  onOpenBreedingOutcome,
}: GrowthAndSurvivalLabProps) {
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
  const [chartMode, setChartMode] = useState<ChartMetricMode>('weight');
  const [animalSearch, setAnimalSearch] = useState<string>('');
  const [animalSexFilter, setAnimalSexFilter] = useState<'all' | 'Male' | 'Female'>('all');
  const [includeArchivedAnimals, setIncludeArchivedAnimals] = useState<boolean>(false);
  // The rate-of-gain filter and order live here so the phone cards and the desktop table cannot
  // disagree, and the choice survives a tab or chart-mode change.
  const [adgQuery, setAdgQuery] = useState<string>('');
  const [adgSort, setAdgSort] = useState<GrowthSort>('chart');
  const [inspectedPoint, setInspectedPoint] = useState<InspectedChartPoint | null>(null);

  // Survival tab controls
  const [survivalRole, setSurvivalRole] = useState<SurvivalRole>('dam');
  const [seasonFilter, setSeasonFilter] = useState<string>('all');
  const [expandedParentKey, setExpandedParentKey] = useState<string | null>(null);
  const [inspectedSeason, setInspectedSeason] = useState<InspectedSeasonPoint | null>(null);

  // Target Curve Inline Editor
  const [editingTargetCurve, setEditingTargetCurve] = useState<boolean>(false);
  const [draftTargetPoints, setDraftTargetPoints] = useState<
    Array<{ id: string; ageDaysInput: string; weightInput: string; weightUnit: WeightUnit; label: string }>
  >([]);
  const targetSaveLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });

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
    setSeasonFilter('all');
    setExpandedParentKey(null);
    setInspectedSeason(null);
    setEditingTargetCurve(false);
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
    const q = animalSearch.trim().toLowerCase();
    return animals
      .filter((a) => {
        if (!includeArchivedAnimals && isAnimalArchived(a) && !selectedIdSet.has(a.id)) {
          return false;
        }
        if (animalSexFilter !== 'all' && a.sex !== animalSexFilter) return false;
        if (!q) return true;
        return (
          a.name.toLowerCase().includes(q) ||
          (a.tattoo || '').toLowerCase().includes(q) ||
          (a.breed || '').toLowerCase().includes(q)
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
      const ids = animals
        .filter((a) => (weightLogCountByAnimalId.get(a.id) || 0) >= 2 && Boolean(a.birthDateIso))
        .sort(
          (a, b) =>
            (weightLogCountByAnimalId.get(b.id) || 0) -
            (weightLogCountByAnimalId.get(a.id) || 0)
        )
        .slice(0, 6)
        .map((a) => a.id);
      setSelectedAnimalIds(ids);
      return;
    }
    if (preset === 'juniors') {
      const ids = animals
        .filter((a) => !isAnimalArchived(a) && a.status === 'Junior' && Boolean(a.birthDateIso))
        .slice(0, 6)
        .map((a) => a.id);
      setSelectedAnimalIds(ids);
      return;
    }
    if (preset === 'littermates') {
      // Find largest group of animals sharing (damId + birthDateIso)
      const groups = new Map<string, Animal[]>();
      for (const a of animals) {
        if (!a.birthDateIso || !a.damId) continue;
        const key = `${a.damId}::${a.birthDateIso}`;
        const list = groups.get(key) || [];
        list.push(a);
        groups.set(key, list);
      }
      const best = Array.from(groups.values()).sort((a, b) => b.length - a.length)[0];
      if (best && best.length > 0) {
        setSelectedAnimalIds(best.slice(0, 8).map((a) => a.id));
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

  // Full survival evaluation (unfiltered first so seasonal dropdown has all seasons)
  const fullSurvivalEval = useMemo(
    () =>
      evaluateLitterSurvivalAndMilestones({
        speciesProfile,
        breedings,
        animals,
        careLogs,
      }),
    [speciesProfile, breedings, animals, careLogs]
  );

  const survivalEval = useMemo(() => {
    if (seasonFilter === 'all') return fullSurvivalEval;
    return evaluateLitterSurvivalAndMilestones({
      speciesProfile,
      breedings,
      animals,
      careLogs,
      seasonFilter,
    });
  }, [fullSurvivalEval, speciesProfile, breedings, animals, careLogs, seasonFilter]);

  const openTargetEditor = () => {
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
      const ok = await onSaveTargetWeightCurve(speciesProfile.id, points);
      if (ok) {
        setEditingTargetCurve(false);
        setShowTargetCurve(true);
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

  const parentSummaries: ParentSurvivalPerformanceSummary[] =
    survivalRole === 'dam' ? survivalEval.damSummaries : survivalEval.sireSummaries;
  const roleLabel =
    survivalRole === 'dam' ? speciesProfile.femaleLabel : speciesProfile.maleLabel;

  const activeParentSummary = useMemo(() => {
    if (!expandedParentKey) return parentSummaries[0] ?? null;
    return (
      parentSummaries.find((p) => `${p.role}-${p.parentId || p.parentName}` === expandedParentKey) ??
      parentSummaries[0] ??
      null
    );
  }, [parentSummaries, expandedParentKey]);

  const seasonChartGeom = useMemo(() => {
    const seasons = survivalEval.seasonalSummaries;
    const width = 760;
    const height = 240;
    const padL = 48;
    const padR = 48;
    const padT = 20;
    const padB = 42;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const count = Math.max(1, seasons.length);
    const yPct = (pct: number) => padT + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;
    return {
      seasons,
      width,
      height,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      xAt: (idx: number) => chartXAt(count, idx, padL, plotW),
      yPct,
    };
  }, [survivalEval.seasonalSummaries]);

  const seasonHitPoints = useMemo(
    () =>
      seasonChartGeom.seasons.flatMap((s, idx) => {
        const x = seasonChartGeom.xAt(idx);
        const info: InspectedSeasonPoint = {
          seasonKey: s.seasonKey,
          littersBornCount: s.littersBornCount,
          missedCount: s.missedCount,
          liveBirthRatePct: s.liveBirthRatePct,
          weaningSurvivalRatePct: s.weaningSurvivalRatePct,
          avg3WeekGrams: s.avg3WeekGrams,
          avg6WeekGrams: s.avg6WeekGrams,
          avg8WeekGrams: s.avg8WeekGrams,
        };
        const hits: Array<{
          key: string;
          label: string;
          leftPct: number;
          topPct: number;
          info: InspectedSeasonPoint;
        }> = [];
        if (s.liveBirthRatePct !== null) {
          hits.push({
            key: `${s.seasonKey}-live`,
            label: `${s.seasonKey} live birth rate ${s.liveBirthRatePct}%`,
            leftPct: (x / seasonChartGeom.width) * 100,
            topPct: (seasonChartGeom.yPct(s.liveBirthRatePct) / seasonChartGeom.height) * 100,
            info,
          });
        }
        if (s.weaningSurvivalRatePct !== null) {
          hits.push({
            key: `${s.seasonKey}-weaning`,
            label: `${s.seasonKey} weaning survival rate ${s.weaningSurvivalRatePct}%`,
            leftPct: (x / seasonChartGeom.width) * 100,
            topPct:
              (seasonChartGeom.yPct(s.weaningSurvivalRatePct) / seasonChartGeom.height) * 100,
            info,
          });
        }
        return hits;
      }),
    [seasonChartGeom]
  );

  const { wrapperRef: growthChartRef, positionedHits: growthHitTargets } =
    useSpreadChartHits(growthHitPoints);
  const { wrapperRef: seasonChartRef, positionedHits: seasonHitTargets } =
    useSpreadChartHits(seasonHitPoints);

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
            onClick={() => setActiveTab('growth')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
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
            onClick={() => setActiveTab('survival')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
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
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[var(--workspace-muted)]">
                  Select {speciesProfile.name}s to Compare ({selectedAnimalIds.length}/8)
                </h3>
                {selectedAnimalIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => applyPresetSelection('clear')}
                    className="text-[11px] font-medium text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] underline"
                  >
                    Clear Selection
                  </button>
                )}
              </div>

              {selectionCapNotice && (
                <p role="status" className="text-[11px] text-[var(--workspace-terracotta)]">
                  {selectionCapNotice}
                </p>
              )}

              {/* Quick selection presets */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  aria-describedby="growth-filter-help"
                  onClick={() => applyPresetSelection('multi')}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
                >
                  Multi-Weighed
                </button>
                <button
                  type="button"
                  aria-describedby="growth-filter-help"
                  onClick={() => applyPresetSelection('juniors')}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
                >
                  Active Juniors
                </button>
                <button
                  type="button"
                  aria-describedby="growth-filter-help"
                  onClick={() => applyPresetSelection('littermates')}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
                >
                  Largest Litter Cohort
                </button>
              </div>
              <p
                id="growth-filter-help"
                className="text-[11px] leading-relaxed text-[var(--workspace-muted)]"
              >
                Multi-Weighed: up to 6 animals with two or more weight logs. Active Juniors: up to 6
                animals with Junior status that are not archived. Largest Litter Cohort: the biggest
                group with the same dam and birth date, up to 8.{' '}
                All Sexes shows every animal; choose {speciesProfile.maleLabel} or{' '}
                {speciesProfile.femaleLabel} to narrow the list.
              </p>

              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label={`Search ${speciesProfile.name}s for growth chart`}
                    placeholder="Filter name, ID, breed..."
                    value={animalSearch}
                    onChange={(e) => setAnimalSearch(e.target.value)}
                    className="w-full min-h-[36px] pl-8 pr-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                  />
                </div>
                <select
                  aria-label="Filter comparison candidates by sex"
                  aria-describedby="growth-filter-help"
                  value={animalSexFilter}
                  onChange={(e) =>
                    setAnimalSexFilter(e.target.value as 'all' | 'Male' | 'Female')
                  }
                  className="min-h-[36px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                >
                  <option value="all">All Sexes</option>
                  <option value="Male">{speciesProfile.maleLabel}</option>
                  <option value="Female">{speciesProfile.femaleLabel}</option>
                </select>
              </div>

              <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--workspace-muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeArchivedAnimals}
                  onChange={(e) => setIncludeArchivedAnimals(e.target.checked)}
                  className="accent-[var(--workspace-sage)]"
                />
                Include Archived / Sold / Past Stock
              </label>

              <div className="max-h-64 overflow-y-auto divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)] scrollbar-themed">
                {candidateAnimals.length === 0 ? (
                  <div className="p-4 text-xs text-[var(--workspace-muted)] text-center">
                    {animals.length === 0
                      ? `No ${speciesProfile.name.toLowerCase()}s in your herd yet. Add one in the Herd Registry to compare growth.`
                      : growthPickerFilterActive
                        ? `No ${speciesProfile.name.toLowerCase()} records match this filter.`
                        : `No active ${speciesProfile.name.toLowerCase()} records to compare yet. Turn on Include Archived / Sold / Past Stock or add one in the Herd Registry.`}
                  </div>
                ) : (
                  candidateAnimals.map((a) => {
                    const isSelected = selectedIdSet.has(a.id);
                    const seriesIdx = selectedAnimalIds.indexOf(a.id);
                    const swatch =
                      seriesIdx >= 0
                        ? GROWTH_CHART_COLORS[seriesIdx % GROWTH_CHART_COLORS.length]
                        : undefined;
                    const logsCount = weightLogCountByAnimalId.get(a.id) || 0;
                    const hasData = logsCount > 0 || a.weightGrams > 0;
                    return (
                      <label
                        key={a.id}
                        className={`flex items-center justify-between gap-2 px-3 py-2 text-xs cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[var(--workspace-sage-tint)]/65'
                            : 'hover:bg-[var(--workspace-subtle)]/40'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleAnimalSelection(a.id)}
                            className="accent-[var(--workspace-sage)] shrink-0"
                          />
                          {swatch && (
                            <span
                              aria-hidden="true"
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: swatch }}
                            />
                          )}
                          <div className="min-w-0">
                            <div className="font-medium truncate">{a.name}</div>
                            <div className="text-[10.5px] text-[var(--workspace-muted)] truncate">
                              {a.tattoo ? `${a.tattoo} · ` : ''}
                              {formatSexForSpecies(a.sex, speciesProfile)}
                              {' · '}
                              {a.birthDateIso ? `Birth Date ${formatReadableDate(a.birthDateIso)}` : 'No Birth Date'}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums text-[10.5px] text-[var(--workspace-muted)] shrink-0">
                          {logsCount > 0
                            ? `${logsCount} log${logsCount === 1 ? '' : 's'}`
                            : hasData
                            ? formatWeight(a.weightGrams, unit)
                            : 'No wt'}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            {/* Overlay Controls & User-Defined Goal Curve Editor */}
            <div className="p-2 sm:p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">Reference Curve Overlays</span>
                {onSaveTargetWeightCurve && (
                  <button
                    type="button"
                    onClick={() =>
                      editingTargetCurve ? setEditingTargetCurve(false) : openTargetEditor()
                    }
                    className="text-[11px] font-medium text-[var(--workspace-sage)] hover:underline inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" aria-hidden="true" />
                    {editingTargetCurve ? 'Close Editor' : 'Edit Goal Curve'}
                  </button>
                )}
              </div>

              <div className="space-y-1">
                <label
                  className={`flex items-center justify-between gap-2 ${
                    cohortBenchmarkAvailable ? 'cursor-pointer' : 'cursor-not-allowed'
                  }`}
                >
                  <span>
                    Cohort Benchmark (7-day mean) ({cohortBenchmarkPointCount}{' '}
                    {cohortBenchmarkPointCount === 1 ? 'pt' : 'pts'}
                    {cohortBenchmarkAvailable ? '' : ', off'})
                  </span>
                  <input
                    type="checkbox"
                    disabled={!cohortBenchmarkAvailable}
                    checked={cohortBenchmarkOn}
                    onChange={(e) => setShowCohortBenchmark(e.target.checked)}
                    className="accent-[var(--workspace-sage)]"
                  />
                </label>
                {!cohortBenchmarkAvailable && (
                  <p className="text-[11px] text-[var(--workspace-muted)]">
                    No cohort data points yet — the cohort average needs at least one weight check
                    for {speciesProfile.name.toLowerCase()}s. Log a weight in Herd to see it.
                  </p>
                )}
              </div>

              <label
                className={`flex items-center justify-between gap-2 ${
                  targetCurveAvailable ? 'cursor-pointer' : 'cursor-not-allowed'
                }`}
              >
                <span>
                  {speciesProfile.name} Target / Goal Curve ({chartModel.targetCurve.length}{' '}
                  {chartModel.targetCurve.length === 1 ? 'pt' : 'pts'}
                  {targetCurveAvailable ? '' : ', off'})
                </span>
                <input
                  type="checkbox"
                  checked={targetCurveOn}
                  disabled={!targetCurveAvailable}
                  onChange={(e) => setShowTargetCurve(e.target.checked)}
                  className="accent-[var(--workspace-sage)] disabled:opacity-40"
                />
              </label>
              {!targetCurveAvailable && (
                <p className="text-[11px] text-[var(--workspace-muted)]">
                  No goal points yet, so no goal curve is drawn. Add a point with Edit Goal Curve,
                  and this turns on by itself.
                </p>
              )}

              {editingTargetCurve && (
                <div className="pt-2 border-t border-[var(--workspace-border)] space-y-2">
                  <p className="text-[11px] text-[var(--workspace-muted)]">
                    Define your own goal weight checkpoints ({weightMeta.shortUnit}) by age in days
                    for {speciesProfile.name}.
                  </p>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5 scrollbar-themed">
                    {draftTargetPoints.map((row, idx) => {
                      const rowWeightMeta = getWeightInputMeta(row.weightUnit);
                      return (
                      <div key={row.id} className="space-y-1.5">
                        <div className="grid grid-cols-12 gap-1.5 items-center">
                          <input
                            type="number"
                            min={0}
                            max={2000}
                            placeholder="Days"
                            aria-label={`Goal checkpoint ${idx + 1} age in days`}
                            value={row.ageDaysInput}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftTargetPoints((prev) =>
                                prev.map((r) => (r.id === row.id ? { ...r, ageDaysInput: val } : r))
                              );
                            }}
                            className="col-span-3 min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-xs tabular-nums"
                          />
                          <input
                            type="text"
                            placeholder="Label"
                            aria-label={`Goal checkpoint ${idx + 1} label`}
                            value={row.label}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftTargetPoints((prev) =>
                                prev.map((r) => (r.id === row.id ? { ...r, label: val } : r))
                              );
                            }}
                            className="col-span-8 min-h-[34px] px-2 py-1 rounded-md bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraftTargetPoints((prev) => prev.filter((r) => r.id !== row.id))
                            }
                            aria-label={`Remove checkpoint ${idx + 1}`}
                            className="col-span-1 min-h-[34px] flex items-center justify-center rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <WeightField
                          id={`${baseId}-goal-weight-${row.id}`}
                          value={row.weightInput}
                          unit={row.weightUnit}
                          placeholder={rowWeightMeta.placeholder}
                          ariaLabel={`Goal checkpoint ${idx + 1} weight in ${rowWeightMeta.shortUnit}`}
                          onValueChange={(val) =>
                            setDraftTargetPoints((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, weightInput: val } : r))
                            )
                          }
                          onUnitChange={(unit) =>
                            setDraftTargetPoints((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, weightUnit: unit } : r))
                            )
                          }
                        />
                      </div>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftTargetPoints((prev) => [
                          ...prev,
                          {
                            id: `tp-${nowEpochMs()}-${prev.length}`,
                            ageDaysInput: '',
                            weightInput: '',
                            weightUnit: unit,
                            label: '',
                          },
                        ])
                      }
                      className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      Add Age Point
                    </button>
                    <button
                      type="button"
                      disabled={targetSaveLock.isSubmitting}
                      onClick={() => void handleSaveTargetCurve()}
                      className="min-h-[32px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-55"
                    >
                      <Check className="w-3 h-3" aria-hidden="true" />
                      {targetSaveLock.isSubmitting ? 'Saving...' : 'Save Goal Curve'}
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
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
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
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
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
                    Farm Cohort Avg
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

            {/* Interactive SVG Plot */}
            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
              {plottedSeries.every((s) => s.points.length === 0) &&
              !(showTargetCurve && chartModel.targetCurve.length > 0 && chartMode === 'weight') &&
              !(cohortBenchmarkOn && chartModel.cohortCurve.length > 0 && chartMode === 'weight') ? (
                <div className="py-14 px-4 text-center space-y-2">
                  <Scale
                    className="w-7 h-7 mx-auto text-[var(--workspace-muted)]/70"
                    aria-hidden="true"
                  />
                  <div className="text-sm font-medium text-[var(--workspace-ink)]">
                    No weight-at-age data plotted yet
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] max-w-md mx-auto">
                    Select {speciesProfile.name.toLowerCase()}s with a Birth Date and logged Weight
                    Checks in Herd (or define a Target Goal Curve on the left) to chart growth rate
                    trajectories.
                  </p>
                </div>
              ) : (
                <div ref={growthChartRef} className="relative">
                <svg
                  viewBox={`0 0 ${chartGeom.width} ${chartGeom.height}`}
                  role="img"
                  aria-label={`${speciesProfile.name} ${
                    chartMode === 'weight' ? 'Comparative Weight at Age' : 'Rate of Gain ADG'
                  } chart`}
                  className="w-full h-auto overflow-visible select-none"
                >
                  {/* Horizontal Grid Lines + Y-Axis Labels */}
                  {chartGeom.yTicks.map((tick, idx) => {
                    const y = chartGeom.yOfVal(tick);
                    const tickText =
                      chartMode === 'weight'
                        ? formatCompactWeightAxisTick(tick, unit)
                        : `${tick.toFixed(1)} g/d`;
                    return (
                      <g key={`y-${idx}`}>
                        <line
                          x1={chartGeom.padL}
                          y1={y}
                          x2={chartGeom.width - chartGeom.padR}
                          y2={y}
                          stroke="var(--workspace-border)"
                          strokeWidth="1"
                          opacity="0.7"
                        />
                        <text
                          x={chartGeom.padL - 8}
                          y={y + 3.5}
                          textAnchor="end"
                          fontSize="10"
                          fontFamily="monospace"
                          fill="var(--workspace-muted)"
                        >
                          {tickText}
                        </text>
                      </g>
                    );
                  })}

                  {/* Zero reference line in ADG mode when negative gains occur */}
                  {chartMode === 'adg' && chartModel.minAdgGramsPerDay < 0 && (
                    <line
                      x1={chartGeom.padL}
                      y1={chartGeom.yOfVal(0)}
                      x2={chartGeom.width - chartGeom.padR}
                      y2={chartGeom.yOfVal(0)}
                      stroke="var(--workspace-muted)"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  )}

                  {/* Vertical Grid Lines + X-Axis Age-in-Days Labels */}
                  {chartGeom.xTicks.map((age) => {
                    const x = chartGeom.xOfAge(age);
                    return (
                      <g key={`x-${age}`}>
                        <line
                          x1={x}
                          y1={chartGeom.padT}
                          x2={x}
                          y2={chartGeom.height - chartGeom.padB}
                          stroke="var(--workspace-border)"
                          strokeWidth="1"
                          opacity="0.45"
                        />
                        <text
                          x={x}
                          y={chartGeom.height - chartGeom.padB + 16}
                          textAnchor="middle"
                          fontSize="10"
                          fontFamily="monospace"
                          fill="var(--workspace-muted)"
                        >
                          {age}d
                        </text>
                      </g>
                    );
                  })}

                  {/* X-Axis Caption */}
                  <text
                    x={chartGeom.padL + chartGeom.plotW / 2}
                    y={chartGeom.height - 6}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="var(--workspace-muted)"
                  >
                    Age (Days from Birth)
                  </text>

                  {/* Cohort Benchmark Overlay (Weight Mode) */}
                  {chartMode === 'weight' &&
                    cohortBenchmarkOn &&
                    chartModel.cohortCurve.length >= 1 && (
                      <g>
                        {chartModel.cohortCurve.length >= 2 && (
                          <polyline
                            fill="none"
                            stroke="var(--workspace-muted)"
                            strokeWidth="2"
                            strokeDasharray="2 4"
                            opacity="0.85"
                            points={chartModel.cohortCurve
                              .map(
                                (c) =>
                                  `${chartGeom.xOfAge(c.ageDays).toFixed(1)},${chartGeom
                                    .yOfVal(c.meanWeightGrams)
                                    .toFixed(1)}`
                              )
                              .join(' ')}
                          />
                        )}
                        {chartModel.cohortCurve.length === 1 && (
                          <circle
                            cx={chartGeom.xOfAge(chartModel.cohortCurve[0].ageDays)}
                            cy={chartGeom.yOfVal(chartModel.cohortCurve[0].meanWeightGrams)}
                            r="3.5"
                            fill="var(--workspace-muted)"
                          />
                        )}
                      </g>
                    )}

                  {/* Target / Goal Curve Overlay (Weight Mode) */}
                  {chartMode === 'weight' &&
                    showTargetCurve &&
                    chartModel.targetCurve.length >= 1 && (
                      <g>
                        {chartModel.targetCurve.length >= 2 && (
                          <polyline
                            fill="none"
                            stroke="#b85d3b"
                            strokeWidth="2.2"
                            strokeDasharray="6 4"
                            points={chartModel.targetCurve
                              .map(
                                (t) =>
                                  `${chartGeom.xOfAge(t.ageDays).toFixed(1)},${chartGeom
                                    .yOfVal(t.weightGrams)
                                    .toFixed(1)}`
                              )
                              .join(' ')}
                          />
                        )}
                        {chartModel.targetCurve.map((t) => (
                          <rect
                            key={`goal-${t.ageDays}`}
                            x={chartGeom.xOfAge(t.ageDays) - 3}
                            y={chartGeom.yOfVal(t.weightGrams) - 3}
                            width="6"
                            height="6"
                            fill="#b85d3b"
                          />
                        ))}
                      </g>
                    )}

                  {/* Animal Series Lines & Interactive Points */}
                  {plottedSeries.map((s) => {
                    const plotPts =
                      chartMode === 'weight'
                        ? s.points.map((pt) => ({
                            pt,
                            val: pt.weightGrams,
                          }))
                        : s.points
                            .filter((pt) => pt.segmentAdgGramsPerDay !== null)
                            .map((pt) => ({
                              pt,
                              val: pt.segmentAdgGramsPerDay ?? 0,
                            }));

                    if (plotPts.length === 0) return null;

                    return (
                      <g key={s.animal.id}>
                        {plotPts.length >= 2 && (
                          <polyline
                            fill="none"
                            stroke={s.color}
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            points={plotPts
                              .map(
                                ({ pt, val }) =>
                                  `${chartGeom.xOfAge(pt.ageDays).toFixed(1)},${chartGeom
                                    .yOfVal(val)
                                    .toFixed(1)}`
                              )
                              .join(' ')}
                          />
                        )}
                        {plotPts.map(({ pt, val }) => {
                          const cx = chartGeom.xOfAge(pt.ageDays);
                          const cy = chartGeom.yOfVal(val);
                          const isActive =
                            inspectedPoint?.animalId === s.animal.id &&
                            inspectedPoint.ageDays === pt.ageDays;
                          return (
                            <circle
                              key={`${s.animal.id}-${pt.ageDays}-${pt.dateIso}`}
                              cx={cx}
                              cy={cy}
                              r={isActive ? 6 : 4.2}
                              fill={s.color}
                              stroke="var(--workspace-surface)"
                              strokeWidth="1.5"
                              aria-hidden="true"
                              className="pointer-events-none"
                            />
                          );
                        })}
                      </g>
                    );
                  })}
                </svg>
                {growthHitTargets.map((hit) => (
                  <button
                    key={`hit-${hit.key}`}
                    type="button"
                    aria-label={hit.label}
                    style={{ left: `${hit.leftPct}%`, top: `${hit.topPct}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full border-0 bg-transparent p-0"
                    onMouseEnter={(e) => {
                      const wrapper = e.currentTarget.parentElement;
                      const nearest = wrapper
                        ? nearestChartHit(
                            e.clientX,
                            e.clientY,
                            wrapper.getBoundingClientRect(),
                            growthHitTargets
                          )
                        : null;
                      setInspectedPoint((nearest ?? hit).info);
                    }}
                    onFocus={() => setInspectedPoint(hit.info)}
                    onClick={(e) => {
                      const wrapper = e.currentTarget.parentElement;
                      const nearest = wrapper
                        ? nearestChartHit(
                            e.clientX,
                            e.clientY,
                            wrapper.getBoundingClientRect(),
                            growthHitTargets
                          )
                        : null;
                      setInspectedPoint((nearest ?? hit).info);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setInspectedPoint(hit.info);
                      }
                    }}
                  />
                ))}
                </div>
              )}

              {/* Point Inspection Readout */}
              {inspectedPoint ? (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: inspectedPoint.color }}
                        aria-hidden="true"
                      />
                      {inspectedPoint.animalName}
                    </span>
                    <span className="font-mono tabular-nums text-[var(--workspace-muted)]">
                      Day {inspectedPoint.ageDays} · {formatReadableDate(inspectedPoint.dateIso)}
                    </span>
                    <span className="font-mono tabular-nums font-semibold">
                      {formatWeight(inspectedPoint.weightGrams, unit)}
                    </span>
                    {inspectedPoint.segmentAdgGramsPerDay !== null && (
                      <span className="font-mono tabular-nums text-[var(--workspace-sage)]">
                        Segment ADG: {formatRateOfGain(inspectedPoint.segmentAdgGramsPerDay, unit)}
                      </span>
                    )}
                    <span className="text-[var(--workspace-muted)]">{inspectedPoint.label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedPoint(null)}
                    aria-label="Clear chart point inspection"
                    className="text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] inline-flex items-center justify-center min-h-[24px] min-w-[24px]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="text-[11px] text-[var(--workspace-muted)] px-1">
                  Hover, tap, or focus any plotted point to inspect exact age, date, weight, and
                  segment Rate of Gain.
                </div>
              )}
            </div>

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
        <div className="space-y-5">
          {/* Controls + KPI Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <button
                type="button"
                onClick={() => {
                  setSurvivalRole('dam');
                  setExpandedParentKey(null);
                }}
                // Same chip rule on the survival tab: the chosen parent role is announced.
                aria-pressed={survivalRole === 'dam'}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                  survivalRole === 'dam'
                    ? 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] border border-[var(--workspace-border)]'
                    : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                }`}
              >
                Maternal ({speciesProfile.femaleLabel}) Performance
              </button>
              <button
                type="button"
                onClick={() => {
                  setSurvivalRole('sire');
                  setExpandedParentKey(null);
                }}
                aria-pressed={survivalRole === 'sire'}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                  survivalRole === 'sire'
                    ? 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] border border-[var(--workspace-border)]'
                    : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                }`}
              >
                {getSpeciesParentLabels(speciesProfile).sire} Performance
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor={`${baseId}-season-filter`}
                className="text-xs font-medium text-[var(--workspace-muted)]"
              >
                Season:
              </label>
              <select
                id={`${baseId}-season-filter`}
                value={seasonFilter}
                onChange={(e) => setSeasonFilter(e.target.value)}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
              >
                <option value="all">
                  All Seasons ({fullSurvivalEval.seasonalSummaries.length})
                </option>
                {fullSurvivalEval.seasonalSummaries.map((s) => (
                  <option key={s.seasonKey} value={s.seasonKey}>
                    {s.seasonKey} ({s.littersBornCount} litter
                    {s.littersBornCount === 1 ? '' : 's'})
                  </option>
                ))}
              </select>
              {seasonFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSeasonFilter('all')}
                  aria-label="Reset season filter"
                  className="min-h-[34px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] text-xs hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  All
                </button>
              )}
            </div>
          </div>

          {/* 4-Card KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <div className="text-[11px] text-[var(--workspace-muted)]">
                Litters / Missed Pairings
              </div>
              <div className="font-mono tabular-nums text-xl font-semibold mt-0.5">
                {survivalEval.overallSummary.littersBornCount}{' '}
                <span className="text-xs font-normal text-[var(--workspace-muted)]">
                  / {survivalEval.overallSummary.missedCount} missed
                </span>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <div className="text-[11px] text-[var(--workspace-muted)]">Live Birth Survival</div>
              <div className="font-mono tabular-nums text-xl font-semibold mt-0.5 text-[var(--workspace-sage)]">
                {survivalEval.overallSummary.liveBirthRatePct !== null
                  ? `${survivalEval.overallSummary.liveBirthRatePct.toFixed(1)}%`
                  : '—'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <div className="text-[11px] text-[var(--workspace-muted)]">Weaning Survival</div>
              <div className="font-mono tabular-nums text-xl font-semibold mt-0.5 text-[var(--workspace-sage)]">
                {survivalEval.overallSummary.weaningSurvivalRatePct !== null
                  ? `${survivalEval.overallSummary.weaningSurvivalRatePct.toFixed(1)}%`
                  : '—'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              <div className="text-[11px] text-[var(--workspace-muted)]">Mean 3w · 6w · 8w Avg</div>
              <div className="font-mono tabular-nums text-xs font-semibold mt-1.5 space-x-1.5">
                <span>
                  {survivalEval.overallSummary.avg3WeekGrams !== null
                    ? formatWeight(survivalEval.overallSummary.avg3WeekGrams, unit)
                    : '—'}
                </span>
                <span className="text-[var(--workspace-muted)]">·</span>
                <span>
                  {survivalEval.overallSummary.avg6WeekGrams !== null
                    ? formatWeight(survivalEval.overallSummary.avg6WeekGrams, unit)
                    : '—'}
                </span>
                <span className="text-[var(--workspace-muted)]">·</span>
                <span>
                  {survivalEval.overallSummary.avg8WeekGrams !== null
                    ? formatWeight(survivalEval.overallSummary.avg8WeekGrams, unit)
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Seasonal Survival Curve SVG */}
          <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold">
                Seasonal Survival Rate Curve (Live Birth % vs. Weaning Survival %)
              </h3>
              <div className="flex items-center gap-4 text-[11px] text-[var(--workspace-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-0.5 bg-[#2d5a3d]" />
                  Live Birth %
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-0.5 bg-[#b85d3b]" />
                  Weaning Survival %
                </span>
              </div>
            </div>

            {seasonChartGeom.seasons.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--workspace-muted)]">
                Log litter birth/weaning outcomes in the Breeding Ledger below to chart seasonal
                survival trends.
              </div>
            ) : (
              <div ref={seasonChartRef} className="relative">
              <svg
                viewBox={`0 0 ${seasonChartGeom.width} ${seasonChartGeom.height}`}
                role="img"
                aria-label={`${speciesProfile.name} seasonal litter survival curves`}
                className="w-full h-auto overflow-visible select-none"
              >
                {[0, 25, 50, 75, 100].map((pct) => {
                  const y = seasonChartGeom.yPct(pct);
                  return (
                    <g key={`pct-${pct}`}>
                      <line
                        x1={seasonChartGeom.padL}
                        y1={y}
                        x2={seasonChartGeom.width - seasonChartGeom.padR}
                        y2={y}
                        stroke="var(--workspace-border)"
                        strokeWidth="1"
                        opacity="0.7"
                      />
                      <text
                        x={seasonChartGeom.padL - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        fontSize="10"
                        fontFamily="monospace"
                        fill="var(--workspace-muted)"
                      >
                        {pct}%
                      </text>
                    </g>
                  );
                })}

                {/* Live Birth % Line */}
                {seasonChartGeom.seasons.filter((s) => s.liveBirthRatePct !== null).length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#2d5a3d"
                    strokeWidth="2.5"
                    points={seasonChartGeom.seasons
                      .map((s, idx) =>
                        s.liveBirthRatePct !== null
                          ? `${seasonChartGeom.xAt(idx).toFixed(1)},${seasonChartGeom
                              .yPct(s.liveBirthRatePct)
                              .toFixed(1)}`
                          : null
                      )
                      .filter(Boolean)
                      .join(' ')}
                  />
                )}

                {/* Weaning Survival % Line */}
                {seasonChartGeom.seasons.filter((s) => s.weaningSurvivalRatePct !== null).length >=
                  2 && (
                  <polyline
                    fill="none"
                    stroke="#b85d3b"
                    strokeWidth="2.5"
                    points={seasonChartGeom.seasons
                      .map((s, idx) =>
                        s.weaningSurvivalRatePct !== null
                          ? `${seasonChartGeom.xAt(idx).toFixed(1)},${seasonChartGeom
                              .yPct(s.weaningSurvivalRatePct)
                              .toFixed(1)}`
                          : null
                      )
                      .filter(Boolean)
                      .join(' ')}
                  />
                )}

                {seasonChartGeom.seasons.map((s, idx) => {
                  const x = seasonChartGeom.xAt(idx);
                  return (
                    <g key={s.seasonKey}>
                      <text
                        x={x}
                        y={seasonChartGeom.height - 12}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="monospace"
                        fill="var(--workspace-muted)"
                      >
                        {s.seasonKey}
                      </text>
                      {s.liveBirthRatePct !== null && (
                        <circle
                          cx={x}
                          cy={seasonChartGeom.yPct(s.liveBirthRatePct)}
                          r="4.5"
                          fill="#2d5a3d"
                          stroke="var(--workspace-surface)"
                          strokeWidth="1.5"
                          aria-hidden="true"
                          className="pointer-events-none"
                        />
                      )}
                      {s.weaningSurvivalRatePct !== null && (
                        <circle
                          cx={x}
                          cy={seasonChartGeom.yPct(s.weaningSurvivalRatePct)}
                          r="4.5"
                          fill="#b85d3b"
                          stroke="var(--workspace-surface)"
                          strokeWidth="1.5"
                          aria-hidden="true"
                          className="pointer-events-none"
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
              {seasonHitTargets.map((hit) => (
                <button
                  key={`hit-${hit.key}`}
                  type="button"
                  aria-label={hit.label}
                  style={{ left: `${hit.leftPct}%`, top: `${hit.topPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full border-0 bg-transparent p-0"
                  onMouseEnter={(e) => {
                    const wrapper = e.currentTarget.parentElement;
                    const nearest = wrapper
                      ? nearestChartHit(
                          e.clientX,
                          e.clientY,
                          wrapper.getBoundingClientRect(),
                          seasonHitTargets
                        )
                      : null;
                    setInspectedSeason((nearest ?? hit).info);
                  }}
                  onFocus={() => setInspectedSeason(hit.info)}
                  onClick={(e) => {
                    const wrapper = e.currentTarget.parentElement;
                    const nearest = wrapper
                      ? nearestChartHit(
                          e.clientX,
                          e.clientY,
                          wrapper.getBoundingClientRect(),
                          seasonHitTargets
                        )
                      : null;
                    setInspectedSeason((nearest ?? hit).info);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setInspectedSeason(hit.info);
                    }
                  }}
                />
              ))}
              </div>
            )}

            {inspectedSeason && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-mono tabular-nums">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-sans font-semibold">{inspectedSeason.seasonKey}</span>
                  <span>
                    {inspectedSeason.littersBornCount} litter
                    {inspectedSeason.littersBornCount === 1 ? '' : 's'}
                  </span>
                  <span className="text-[var(--workspace-sage)]">
                    Live:{' '}
                    {inspectedSeason.liveBirthRatePct !== null
                      ? `${inspectedSeason.liveBirthRatePct}%`
                      : '—'}
                  </span>
                  <span className="text-[var(--workspace-terracotta)]">
                    Wean:{' '}
                    {inspectedSeason.weaningSurvivalRatePct !== null
                      ? `${inspectedSeason.weaningSurvivalRatePct}%`
                      : '—'}
                  </span>
                  {inspectedSeason.avg8WeekGrams !== null && (
                    <span>8w Avg: {formatWeight(inspectedSeason.avg8WeekGrams, unit)}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedSeason(null)}
                                      aria-label="Clear season readout"
                    className="text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] inline-flex items-center justify-center min-h-[24px] min-w-[24px]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Per-Dam / Per-Sire Performance Ranking Table + Drilldown */}
          {parentSummaries.length === 0 ? (
            <div className="p-6 text-center rounded-xl border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)]">
              No settled {speciesProfile.name.toLowerCase()} litters recorded yet for{' '}
              {roleLabel.toLowerCase()}s. A breeding settles once its status is past Planned in the
              Breeding Ledger — record an outcome there to see this ranking.
            </div>
          ) : (
            <SurvivalParentPerformancePanel
              parentSummaries={parentSummaries}
              activeParentSummary={activeParentSummary}
              setExpandedParentKey={setExpandedParentKey}
              roleLabel={roleLabel}
              unit={unit}
              onOpenBreedingOutcome={onOpenBreedingOutcome}
            />
          )}
        </div>
      )}
    </section>
  );
}
