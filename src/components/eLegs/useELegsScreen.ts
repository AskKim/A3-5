/** @license SPDX-License-Identifier: AGPL-3.0-or-later
 * E-Legs screen state, refs and handlers, moved from ELegsScreen.tsx.
 *
 * PART 1 — FOR HUMANS: E-Legs screen state, refs and handlers, moved from ELegsScreen.tsx.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Owns the screen state and returns the model object its parts receive.
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { getImageOptimizerPort } from '@app/ports/imageOptimizer';
import { isImageFileLike, sanitizeFileName } from '../../domain/inputSanitization';
import { randomHexToken } from '@engine/primitives/randomToken';
import { nowEpochMs } from '../../domain/models/helpers';
import type { Animal, CareLog, ShowELegAttachment, ShowEvent, SpeciesProfile, WorkspaceSettings } from '../../domain/models';
import { computeAnimalShowSummary, MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT } from '@askkim/pedigree-shows/showResults';
import { countELegVaultFilterRows, rowMatchesELegVaultFilter, type ELegVaultFilter } from '@askkim/pedigree-elegs/eLegFilters';
import {
  buildGcApplicationPacket,
  type GcApplicationInput,
  type GcApplicationLegInput,
  type GcApplicationPacket,
} from '../../domain/gcApplicationPacket';
import { buildLegRows, splitJudgeOrCertificate, type LegRow } from './eLegsRows';

/**
 * Turns one animal row into the pure GC packet input: registration fields plus up to three leg
 * slots read from show results and logged legs. Nothing is invented; missing details stay blank.
 */
function buildGcPacketInput(row: LegRow, shows: ShowEvent[], careLogs: CareLog[]): GcApplicationInput {
  const animal = row.animal;
  const summary = computeAnimalShowSummary(animal, shows, careLogs);
  const legs: GcApplicationLegInput[] = [];

  for (const entry of summary.entries) {
    const result = entry.result;
    if (!result || !(result.legsEarned > 0)) continue;
    const slotCount = Math.max(1, Math.floor(result.legsEarned));
    const photos = (result.eLegAttachments ?? [])
      .map((att) => att.dataUrl || att.thumbnailDataUrl)
      .filter(Boolean);
    for (let slot = 0; slot < slotCount; slot += 1) {
      const slotPhotos = slotCount === 1 ? photos : photos[slot] ? [photos[slot]] : [];
      legs.push({
        showDateIso: entry.eventDateIso,
        judgeName: result.judgeName ?? '',
        certificateNumber: result.legCertificateNumber ?? '',
        certificatePhotos: slotPhotos,
      });
    }
  }

  for (const log of careLogs) {
    if (log.animalId !== animal.id || !log.showLegEarned || log.type !== 'Show / Leg') continue;
    const label = (log.title || '').trim();
    let judgeName = '';
    let certificateNumber = '';
    if (label && label !== 'Show leg' && label !== `Show leg \u2014 ${animal.name}`) {
      const parsed = splitJudgeOrCertificate(label);
      judgeName = parsed.judgeName;
      certificateNumber = parsed.certificateNumbers[0] ?? '';
    }
    legs.push({
      showDateIso: log.dateIso,
      judgeName,
      certificateNumber,
      certificatePhotos: [],
    });
  }

  legs.sort((a, b) => {
    const left = (a.showDateIso || '').trim();
    const right = (b.showDateIso || '').trim();
    if (!left) return right ? 1 : 0;
    if (!right) return -1;
    return left.localeCompare(right);
  });

  return {
    animal: {
      registeredName: animal.name,
      earNumber: animal.tattoo,
      sex: animal.sex,
      variety: animal.variety,
      dateOfBirthIso: animal.birthDateIso,
      breeder: animal.breederName,
    },
    legs: legs.slice(0, 3),
  };
}

type LegLightbox = { imageUrl: string; title: string; subtitle?: string };
interface PendingCertificate {
  attachment: ShowELegAttachment;
  showId: string;
}
type SaveShow = (draft: Omit<ShowEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<boolean>;
type LogCare = (draft: Omit<CareLog, 'id' | 'createdAt' | 'updatedAt'>) => Promise<boolean>;

export function useELegsScreen(
  animals: Animal[], shows: ShowEvent[], careLogs: CareLog[], speciesProfile: SpeciesProfile,
  settings: WorkspaceSettings, today: string, openHerd: (() => void) | undefined,
  addRabbit: (() => void) | undefined, onOpenAnimal: (animalId: string) => void,
  onSaveShow: SaveShow, onLogCareEntry: LogCare
) {
  const baseId = useId();
  const [vaultFilter, setVaultFilter] = useState<ELegVaultFilter>('all');
  const [filterAnnouncement, setFilterAnnouncement] = useState('');
  const [lightbox, setLightbox] = useState<LegLightbox | null>(null);
  const [loggingAnimalId, setLoggingAnimalId] = useState<string | null>(null);
  const [legDateIso, setLegDateIso] = useState<string | null>(null);
  const [legNote, setLegNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const logSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });

  const [gcPacketAnimalId, setGcPacketAnimalId] = useState<string | null>(null);
  const gcPacketButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [uploadAnimalId, setUploadAnimalId] = useState<string | null>(null);
  const [uploadShowId, setUploadShowId] = useState('');
  const [pendingCertificates, setPendingCertificates] = useState<PendingCertificate[]>([]);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadPanelRef = useRef<HTMLElement | null>(null);
  const uploadShowSelectRef = useRef<HTMLSelectElement | null>(null);
  const addCertButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // The upload panel renders after the whole ledger, so opening it must bring the panel into
  // view and put focus in its first field instead of leaving the keeper at the row.
  useEffect(() => {
    if (!uploadAnimalId) return;
    uploadShowSelectRef.current?.focus({ preventScroll: true });
    uploadPanelRef.current?.scrollIntoView?.({ block: 'center' });
  }, [uploadAnimalId]);

  const closeLightbox = useCallback(() => setLightbox(null), []);
  const lightboxRef = useAccessibleDialog({
    isOpen: Boolean(lightbox),
    onClose: closeLightbox,
  });

  const sortedShows = useMemo(
    () => [...shows].sort((a, b) => (b.eventDateIso || '').localeCompare(a.eventDateIso || '')),
    [shows]
  );

  const enteredShowsFor = useCallback(
    (animalId: string) =>
      sortedShows.filter(
        (show) =>
          (show.enteredAnimalIds ?? []).includes(animalId) ||
          (show.results ?? []).some((result) => result.animalId === animalId)
      ),
    [sortedShows]
  );

  const rows = useMemo(
    () =>
      buildLegRows(animals, shows, careLogs).sort(
        (a, b) =>
          b.effectiveLegs - a.effectiveLegs || a.animal.name.localeCompare(b.animal.name)
      ),
    [animals, shows, careLogs]
  );

  const gcPacket = useMemo<GcApplicationPacket | null>(() => {
    if (!gcPacketAnimalId) return null;
    const row = rows.find((item) => item.animal.id === gcPacketAnimalId);
    if (!row) return null;
    return buildGcApplicationPacket(buildGcPacketInput(row, shows, careLogs), today || undefined);
  }, [gcPacketAnimalId, rows, shows, careLogs, today]);

  const openGcPacket = useCallback((animalId: string) => setGcPacketAnimalId(animalId), []);
  const closeGcPacket = useCallback(() => {
    const closingId = gcPacketAnimalId;
    setGcPacketAnimalId(null);
    if (closingId) {
      const button = gcPacketButtonRefs.current[closingId];
      button?.focus({ preventScroll: true });
      button?.scrollIntoView?.({ block: 'center' });
    }
  }, [gcPacketAnimalId]);

  useEffect(() => {
    if (!gcPacketAnimalId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      closeGcPacket();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [gcPacketAnimalId, closeGcPacket]);

  const filterCounts = useMemo(
    () => countELegVaultFilterRows(rows.map((row) => row.legChecks)),
    [rows]
  );

  const filteredRows = useMemo(
    () => rows.filter((row) => rowMatchesELegVaultFilter(row.legChecks, vaultFilter)),
    [rows, vaultFilter]
  );

  const selectVaultFilter = useCallback(
    (next: ELegVaultFilter) => {
      setVaultFilter(next);
      const count =
        next === 'missing-photo'
          ? filterCounts.missingPhoto
          : next === 'missing-cert'
          ? filterCounts.missingCert
          : filterCounts.all;
      const label =
        next === 'missing-photo'
          ? 'missing a certificate photo'
          : next === 'missing-cert'
          ? 'missing a certificate number'
          : 'in total';
      setFilterAnnouncement(`Showing ${count} ${count === 1 ? 'animal' : 'animals'} ${label}.`);
    },
    [filterCounts]
  );

  const gcCount = rows.filter((row) => row.effectiveLegs >= row.legsTarget).length;
  const certificateCount = rows.reduce((sum, row) => sum + row.certificateNumbers.length, 0);

  const openLogForm = (animalId: string) => {
    setLoggingAnimalId(animalId);
    setLegDateIso(null);
    setLegNote('');
    setFormError(null);
  };

  const closeLogForm = () => {
    setLoggingAnimalId(null);
    setFormError(null);
  };

  const submitLeg = async (animal: Animal) => {
    const effectiveDate = legDateIso ?? today;
    if (!effectiveDate) {
      setFormError('Pick the show date first.');
      return;
    }
    const saved = await logSubmitLock.runLocked(() =>
      onLogCareEntry({
        species: speciesProfile.name,
        animalId: animal.id,
        dateIso: effectiveDate,
        type: 'Show / Leg',
        title: legNote.trim() || `Show leg — ${animal.name}`,
        weightGrams: 0,
        showLegEarned: true,
        notes: '',
      })
    );
    if (saved) {
      setLoggingAnimalId(null);
      setLegNote('');
      setFormError(null);
    } else {
      setFormError('The leg was not saved. Try again.');
    }
  };

  const openUpload = (row: LegRow) => {
    const enteredShows = enteredShowsFor(row.animal.id);
    if (enteredShows.length === 0) return;
    setUploadAnimalId(row.animal.id);
    setPendingCertificates([]);
    setUploadError(null);
    setUploadShowId(enteredShows[0].id);
  };

  const closeUpload = () => {
    setUploadAnimalId(null);
    setPendingCertificates([]);
    setUploadError(null);
  };

  const uploadShows = uploadAnimalId ? enteredShowsFor(uploadAnimalId) : [];
  const uploadShow = uploadShows.find((show) => show.id === uploadShowId);

  const remainingSlots = (() => {
    if (!uploadShow || !uploadAnimalId) return 0;
    const existing = (uploadShow.results ?? []).find(
      (result) => result.animalId === uploadAnimalId
    );
    return Math.max(
      0,
      MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT - (existing?.eLegAttachments.length ?? 0)
    );
  })();

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const free = Math.max(0, remainingSlots - pendingCertificates.length);
    if (free <= 0) {
      setUploadError(
        `Maximum ${MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT} E-Leg certificates per animal per show reached.`
      );
      return;
    }
    const selected = Array.from(files).filter(isImageFileLike).slice(0, free);
    if (selected.length === 0) {
      setUploadError('Please choose a certificate image (JPG, PNG, or WebP).');
      return;
    }
    setUploadBusy(true);
    setUploadError(null);
    const added: PendingCertificate[] = [];
    try {
      for (const file of selected) {
        const optimized = await getImageOptimizerPort().optimizeImageFile(
          file,
          settings.imageOptimizationPreset
        );
        added.push({
          showId: uploadShowId,
          attachment: {
            id: `eleg-${nowEpochMs().toString(36)}-${randomHexToken(3)}`,
            fileName: optimized.originalFileName || sanitizeFileName(file.name) || 'e-leg-certificate',
            mimeType: optimized.mimeType,
            width: optimized.width,
            height: optimized.height,
            storedBytes: optimized.storedBytes,
            thumbnailDataUrl: optimized.thumbnailDataUrl,
            dataUrl: optimized.dataUrl,
            addedAtIso: new Date().toISOString(),
          },
        });
      }
      if (added.length > 0) {
        setPendingCertificates((prev) => [...prev, ...added]);
      }
    } catch (err) {
      // Surfaced to the owner in the upload form's error line below, not swallowed.
      setUploadError(
        err instanceof Error ? err.message : 'Unable to process the certificate image.'
      );
    } finally {
      setUploadBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const saveCertificates = async () => {
    if (!uploadShow || !uploadAnimalId || pendingCertificates.length === 0) return;
    const show = uploadShow;
    const animalId = uploadAnimalId;
    const results = show.results ?? [];
    const existing = results.find((result) => result.animalId === animalId);
    const nextResult = {
      animalId,
      classPlacement: existing?.classPlacement ?? '',
      awards: existing?.awards ?? [],
      judgeName: existing?.judgeName ?? '',
      judgeNotes: existing?.judgeNotes ?? '',
      legsEarned: existing?.legsEarned ?? 0,
      pointsEarned: existing?.pointsEarned,
      legCertificateNumber: existing?.legCertificateNumber ?? '',
      eLegAttachments: [
        ...(existing?.eLegAttachments ?? []),
        ...pendingCertificates.map((entry) => entry.attachment),
      ].slice(0, MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT),
    };
    const nextResults = existing
      ? results.map((result) => (result.animalId === animalId ? nextResult : result))
      : [...results, nextResult];
    const saved = await onSaveShow({
      id: show.id,
      ...(show._rev !== undefined ? { _rev: show._rev } : {}),
      species: show.species,
      name: show.name,
      location: show.location,
      sanctioningBody: show.sanctioningBody,
      eventDateIso: show.eventDateIso,
      entryDeadlineIso: show.entryDeadlineIso,
      enteredAnimalIds: show.enteredAnimalIds,
      results: nextResults,
      notes: show.notes,
    });
    if (saved) {
      closeUpload();
      // Saving closes the panel at the bottom; return the keeper to this animal's row.
      const rowButton = addCertButtonRefs.current[animalId];
      rowButton?.focus({ preventScroll: true });
      rowButton?.scrollIntoView?.({ block: 'center' });
    } else {
      setUploadError('The certificate was not saved. Try again.');
    }
  };

  const vaultViewsOpen = isAppRouteEnabled('e-legs');
  return {
    animals, speciesProfile, openHerd, addRabbit, baseId, today, setLightbox, vaultFilter, filterAnnouncement, lightbox, loggingAnimalId, legDateIso, setLegDateIso, legNote, setLegNote, formError, logSubmitLock,
    gcPacketAnimalId, gcPacket, openGcPacket, closeGcPacket, gcPacketButtonRefs,
    uploadAnimalId, uploadShowId, setUploadShowId, pendingCertificates, setPendingCertificates, uploadBusy, uploadError, fileInputRef, uploadPanelRef, uploadShowSelectRef, addCertButtonRefs,
    closeLightbox, lightboxRef, enteredShowsFor, rows, filterCounts, filteredRows, selectVaultFilter, gcCount, certificateCount, openLogForm, closeLogForm, submitLeg,
    openUpload, closeUpload, uploadShows, uploadShow, remainingSlots, handleUploadFiles, saveCertificates, vaultViewsOpen, onOpenAnimal,
  };
}

export type ELegsScreenState = ReturnType<typeof useELegsScreen>;
