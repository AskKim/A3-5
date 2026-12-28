/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads housing, breeding, task, care, show and photo records from a backup.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Herd record reader moved verbatim out of `src/domain/workspaceBackupParsing.ts` (R10(a)); the barrel re-exports it.
 */
import {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  BreedingStatus,
  CageLocation,
  CareLog,
  CareLogType,
  ShowEvent,
  TaskCategory,
  TaskPriority,
  WorkspaceSettings,
  WorkspaceTask,
  YMD_DATE,
  generateUuid,
  millisToDateIso,
  normalizeHousingUnitType,
  normalizeLitterWeightMilestones,
  normalizePalpationResult,
  normalizeServiceFeeDirection,
  normalizeUltrasoundResult,
} from '../models';
import { mergeEnteredAnimalIdsWithResults, normalizeShowResults } from '../showResults';
import { normalizeTaskZone } from '../taskZoneFilter';
import {
  isSafeRecordKey,
  sanitizePlainText,
  sanitizeSafeRasterImageDataUrl,
  sanitizeSingleLineText,
} from '../inputSanitization';
import { backupFiniteNonNeg, backupFiniteNum, isObj, safeId, stampOrFileStamp, validIsoDateOrBlank } from './shared';

/** Housing, breeding, task, care, show and photo records, linked through `animalById`. */
export function parseWorkspaceBackupHerdRecords(
  raw: Record<string, unknown>,
  ts: string,
  animalById: Map<string, Animal>,
  settings: WorkspaceSettings,
  warnings: string[] = []
): {
  cages: CageLocation[];
  breedings: BreedingRecord[];
  tasks: WorkspaceTask[];
  careLogs: CareLog[];
  shows: ShowEvent[];
  animalPhotos: AnimalPhoto[];
} {
  let invalidDates = 0;
  const readRestoredDate = (rawDate: unknown, millis: unknown): string => {
    const declared = validIsoDateOrBlank(rawDate);
    if (declared) return declared;
    if (typeof rawDate === 'string' && rawDate.trim()) invalidDates++;
    return validIsoDateOrBlank(millisToDateIso(backupFiniteNonNeg(millis, 0)));
  };
  const cages: CageLocation[] = (Array.isArray(raw.cages) ? raw.cages : [])
    .filter(isObj)
    .map((c: Record<string, unknown>) => {
      const unitType = normalizeHousingUnitType(c.unitType);
      const feedLotName = sanitizeSingleLineText(c.feedLotName || '', 120);
      const feedStockRemaining = backupFiniteNonNeg(c.feedStockRemaining, 0);
      const feedStockUnit = sanitizeSingleLineText(c.feedStockUnit || '', 30);
      const dailyRationNote = sanitizeSingleLineText(c.dailyRationNote || '', 120);
      const feedLowThreshold = backupFiniteNonNeg(c.feedLowThreshold, 0);
      const maintenanceIntervalDays = Math.min(
        3650,
        Math.round(backupFiniteNonNeg(c.maintenanceIntervalDays, 0))
      );
      const maintenanceTaskLabel = sanitizeSingleLineText(c.maintenanceTaskLabel || '', 120);
      const rawLastMaint =
        typeof c.lastMaintenanceDateIso === 'string' ? c.lastMaintenanceDateIso.trim() : '';
      const lastMaintenanceDateIso = YMD_DATE.test(rawLastMaint) ? rawLastMaint : '';

      return {
        id: safeId(c.id),
        species: sanitizeSingleLineText(c.species, 100) || 'Rabbit',
        label: sanitizeSingleLineText(c.label || '', 120),
        section: sanitizeSingleLineText(c.section || '', 120),
        capacity: Math.max(1, Math.round(backupFiniteNonNeg(c.capacity, 1))),
        notes: sanitizePlainText(c.notes || '', 10_000),
        ...(unitType ? { unitType } : {}),
        ...(feedLotName ? { feedLotName } : {}),
        ...(feedStockRemaining > 0 ? { feedStockRemaining } : {}),
        ...(feedStockUnit ? { feedStockUnit } : {}),
        ...(dailyRationNote ? { dailyRationNote } : {}),
        ...(feedLowThreshold > 0 ? { feedLowThreshold } : {}),
        ...(maintenanceIntervalDays > 0 ? { maintenanceIntervalDays } : {}),
        ...(maintenanceTaskLabel ? { maintenanceTaskLabel } : {}),
        ...(lastMaintenanceDateIso ? { lastMaintenanceDateIso } : {}),
        createdAt: stampOrFileStamp(c.createdAt, ts),
        updatedAt: stampOrFileStamp(c.updatedAt, ts),
      };
    });

  const mapLegacyBreedingStatus = (st: string): BreedingStatus => {
    if (st === 'Confirmed Pregnant' || st === 'Palpated Positive') return 'Palpated Positive';
    if (['Kindled', 'Kidded', 'Lambed', 'Farrowed', 'Calved', 'Born'].includes(st)) return 'Born';
    if (st === 'Planned' || st === 'Weaned' || st === 'Missed') return st;
    return 'Bred';
  };

  const breedings: BreedingRecord[] = (Array.isArray(raw.breedings) ? raw.breedings : [])
    .filter(isObj)
    .map((b: Record<string, unknown>) => {
      const sireId = typeof b.sireId === 'string' && isSafeRecordKey(b.sireId) ? b.sireId : '';
      const damId = typeof b.damId === 'string' && isSafeRecordKey(b.damId) ? b.damId : '';
      const inferredSpecies =
        sanitizeSingleLineText(b.species, 100) ||
        animalById.get(damId)?.species ||
        animalById.get(sireId)?.species ||
        'Rabbit';
      return {
        id: safeId(b.id),
        species: inferredSpecies,
        sireId,
        damId,
        sireName: sanitizeSingleLineText(b.sireName, 140) || animalById.get(sireId)?.name || '',
        damName: sanitizeSingleLineText(b.damName, 140) || animalById.get(damId)?.name || '',
        bredDateIso:
          (typeof b.bredDateIso === 'string' && b.bredDateIso) ||
          millisToDateIso(backupFiniteNonNeg(b.bredDateMillis, 0)),
        expectedDueDateIso: readRestoredDate(b.expectedDueDateIso, b.expectedDueDateMillis),
        actualBirthDateIso:
          (typeof b.actualBirthDateIso === 'string' && b.actualBirthDateIso) ||
          millisToDateIso(backupFiniteNonNeg(b.actualKindleDateMillis, 0)),
        projectedCoiPercent: backupFiniteNonNeg(b.projectedCoiPercent, 0),
        liveCount: Math.round(backupFiniteNonNeg(b.liveCount, 0)),
        stillbornCount: Math.round(backupFiniteNonNeg(b.stillbornCount, 0)),
        fosteredCount: Math.round(backupFiniteNum(b.fosteredCount, 0)),
        weanedCount: Math.round(backupFiniteNonNeg(b.weanedCount, 0)),
        weanedDateIso: sanitizeSingleLineText(b.weanedDateIso || '', 32),
        offspringCreated: Boolean(b.offspringCreated),
        status: mapLegacyBreedingStatus(String(b.status || 'Bred')),
        serviceFeeCents: Math.round(backupFiniteNonNeg(b.serviceFeeCents, 0)),
        serviceFeeDirection: normalizeServiceFeeDirection(b.serviceFeeDirection),
        ultrasoundDateIso: sanitizeSingleLineText(b.ultrasoundDateIso || '', 32),
        ultrasoundResult: normalizeUltrasoundResult(b.ultrasoundResult),
        ultrasoundFetalCount: Math.round(backupFiniteNonNeg(b.ultrasoundFetalCount, 0)),
        ultrasoundProjectedDueIso: sanitizeSingleLineText(b.ultrasoundProjectedDueIso || '', 32),
        palpationResult: normalizePalpationResult(b.palpationResult),
        palpationDateIso: sanitizeSingleLineText(b.palpationDateIso || '', 32),
        litterWeightMilestones: normalizeLitterWeightMilestones(b.litterWeightMilestones),
        notes: sanitizePlainText(b.notes || '', 20_000),
        createdAt: stampOrFileStamp(b.createdAt, ts),
        updatedAt: stampOrFileStamp(b.updatedAt, ts),
      };
    });

  const tasks: WorkspaceTask[] = (Array.isArray(raw.tasks) ? raw.tasks : [])
    .filter(isObj)
    .map((t: Record<string, unknown>) => {
      const linkedAnimalId =
        typeof t.linkedAnimalId === 'string' && isSafeRecordKey(t.linkedAnimalId)
          ? t.linkedAnimalId
          : '';
      const inferredSpecies =
        sanitizeSingleLineText(t.species, 100) ||
        animalById.get(linkedAnimalId)?.species ||
        settings.defaultSpecies ||
        'Rabbit';
      const startDateIso = validIsoDateOrBlank(t.startDateIso);
      const assigneeZone = normalizeTaskZone(t.assigneeZone);
      return {
        id: safeId(t.id),
        species: inferredSpecies,
        title: sanitizeSingleLineText(t.title, 200) || 'Task',
        category: (t.category as TaskCategory) || 'Care',
        priority: (t.priority as TaskPriority) || 'Normal',
        ...(startDateIso ? { startDateIso } : {}),
        dueDateIso: readRestoredDate(t.dueDateIso, t.dueDateMillis),
        linkedAnimalId,
        linkedAnimalName: sanitizeSingleLineText(t.linkedAnimalName || '', 140),
        linkedBreedingId:
          typeof t.linkedBreedingId === 'string' && isSafeRecordKey(t.linkedBreedingId)
            ? t.linkedBreedingId
            : '',
        ...(assigneeZone ? { assigneeZone } : {}),
        completed: Boolean(t.completed),
        createdAt: stampOrFileStamp(t.createdAt, ts),
        updatedAt: stampOrFileStamp(t.updatedAt, ts),
      };
    });

  const careLogs: CareLog[] = (Array.isArray(raw.careLogs) ? raw.careLogs : [])
    .filter(isObj)
    .map((l: Record<string, unknown>) => {
      const animalId =
        typeof l.animalId === 'string' && isSafeRecordKey(l.animalId) ? l.animalId : '';
      const rawScale = l.bodyConditionScale;
      const bodyConditionScale =
        rawScale === 5 || rawScale === '5' || rawScale === '1-5' || rawScale === '1–5'
          ? 5
          : rawScale === 9 || rawScale === '9' || rawScale === '1-9' || rawScale === '1–9'
            ? 9
            : undefined;
      return {
        id: safeId(l.id),
        species:
          sanitizeSingleLineText(l.species, 100) || animalById.get(animalId)?.species || 'Rabbit',
        animalId,
        dateIso: readRestoredDate(l.dateIso, l.dateMillis),
        type: (l.type as CareLogType) || 'Weight Check',
        title: sanitizeSingleLineText(l.title || '', 200),
        weightGrams: Math.round(backupFiniteNonNeg(l.weightGrams, 0)),
        showLegEarned: Boolean(l.showLegEarned),
        medicationName: sanitizeSingleLineText(l.medicationName || '', 140),
        dosage: sanitizeSingleLineText(l.dosage || '', 100),
        administrationRoute: sanitizeSingleLineText(l.administrationRoute || '', 100),
        withdrawalDays: Math.round(backupFiniteNonNeg(l.withdrawalDays, 0)),
        withdrawalClearDateIso: sanitizeSingleLineText(l.withdrawalClearDateIso || '', 32),
        bodyConditionScore: backupFiniteNonNeg(l.bodyConditionScore, 0),
        ...(bodyConditionScale !== undefined ? { bodyConditionScale } : {}),
        famachaScore: Math.round(backupFiniteNonNeg(l.famachaScore, 0)),
        fecalEggCount: Math.round(backupFiniteNonNeg(l.fecalEggCount, 0)),
        ultrasoundResult: normalizeUltrasoundResult(l.ultrasoundResult),
        ultrasoundFetalCount: Math.round(backupFiniteNonNeg(l.ultrasoundFetalCount, 0)),
        notes: sanitizePlainText(l.notes || '', 20_000),
        createdAt: stampOrFileStamp(l.createdAt, ts),
        updatedAt: stampOrFileStamp(l.updatedAt, ts),
      };
    });

  const shows: ShowEvent[] = (Array.isArray(raw.shows) ? raw.shows : [])
    .filter(isObj)
    .map((s: Record<string, unknown>) => {
      const enteredIds = Array.isArray(s.enteredAnimalIds)
        ? s.enteredAnimalIds
            .filter((enteredId: unknown): enteredId is string => typeof enteredId === 'string' && isSafeRecordKey(enteredId))
            .map((enteredId: string) => sanitizeSingleLineText(enteredId, 140))
            .filter(Boolean)
        : [];
      const firstEntered = enteredIds[0];
      const cleanResults = normalizeShowResults(s.results, { dropEmpty: false });
      return {
        id: safeId(s.id),
        species:
          sanitizeSingleLineText(s.species, 100) ||
          (firstEntered ? animalById.get(firstEntered)?.species : '') ||
          'Rabbit',
        name: sanitizeSingleLineText(s.name, 180) || 'Show Event',
        location: sanitizeSingleLineText(s.location || '', 200),
        sanctioningBody: sanitizeSingleLineText(s.sanctioningBody || 'ARBA', 80) || 'ARBA',
        eventDateIso:
          (typeof s.eventDateIso === 'string' && s.eventDateIso) ||
          millisToDateIso(backupFiniteNonNeg(s.eventDateMillis, 0)),
        entryDeadlineIso:
          (typeof s.entryDeadlineIso === 'string' && s.entryDeadlineIso) ||
          millisToDateIso(backupFiniteNonNeg(s.entryDeadlineMillis, 0)),
        enteredAnimalIds: mergeEnteredAnimalIdsWithResults(enteredIds, cleanResults),
        results: cleanResults.length > 0 ? cleanResults : undefined,
        notes: sanitizePlainText(s.notes || '', 20_000),
        createdAt: stampOrFileStamp(s.createdAt, ts),
        updatedAt: stampOrFileStamp(s.updatedAt, ts),
      };
    });

  const animalPhotos: AnimalPhoto[] = (
    Array.isArray(raw.animalPhotos) ? raw.animalPhotos : []
  )
    .map((rawPhoto: unknown, idx: number) => {
      if (!isObj(rawPhoto) || typeof rawPhoto.animalId !== 'string' || !isSafeRecordKey(rawPhoto.animalId) || /[/\\]|\.\./.test(rawPhoto.animalId)) return null;
      const p = rawPhoto;
      const safeDataUrl = sanitizeSafeRasterImageDataUrl(p.dataUrl);
      if (!safeDataUrl) return null;
      const safeThumbUrl = sanitizeSafeRasterImageDataUrl(p.thumbnailDataUrl) || safeDataUrl;
      const photoAnimalId = sanitizeSingleLineText(p.animalId, 120);
      return {
        id: typeof p.id === 'string' && isSafeRecordKey(p.id) && !/[/\\]|\.\./.test(p.id) ? p.id : generateUuid(),
        species:
          sanitizeSingleLineText(p.species || animalById.get(photoAnimalId)?.species || 'Rabbit', 100) ||
          'Rabbit',
        animalId: photoAnimalId,
        isPrimary: Boolean(p.isPrimary),
        sortOrder: typeof p.sortOrder === 'number' && Number.isFinite(p.sortOrder) ? p.sortOrder : idx,
        caption: sanitizePlainText(p.caption || '', 2000),
        originalFileName: sanitizeSingleLineText(p.originalFileName || '', 260),
        mimeType: sanitizeSingleLineText(p.mimeType || 'image/webp', 80) || 'image/webp',
        width: Math.max(0, Number(p.width) || 0),
        height: Math.max(0, Number(p.height) || 0),
        originalBytes: Math.max(0, Number(p.originalBytes) || 0),
        storedBytes: Math.max(0, Number(p.storedBytes) || 0),
        thumbnailDataUrl: safeThumbUrl,
        dataUrl: safeDataUrl,
        createdAt: sanitizeSingleLineText(p.createdAt || ts, 64) || ts,
        updatedAt: sanitizeSingleLineText(p.updatedAt || ts, 64) || ts,
      } satisfies AnimalPhoto;
    })
    .filter((p: AnimalPhoto | null): p is AnimalPhoto => Boolean(p));

  if (invalidDates > 0) {
    warnings.push(`${invalidDates} invalid date(s).`);
  }

  return { cages, breedings, tasks, careLogs, shows, animalPhotos };
}
