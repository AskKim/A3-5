/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads every animal record from a backup, including legacy fields and names.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Animal reader moved verbatim out of `src/domain/workspaceBackupParsing.ts` (R10(a)); the barrel re-exports it.
 */
import { reconcileCarrierTraitLists } from '../carrierGenetics';
import { formatGenotypeArray, parseGenotypeString } from '../geneticsEngine';
import {
  Animal,
  isAnimalArchived,
  millisToDateIso,
  normalizeAnimalStatus,
  normalizeBiologicalSex,
  normalizeCullKind,
  normalizeIgnoredConflicts,
  normalizeOwnershipType,
  normalizeRufusLevel,
} from '../models';
import {
  isSafeRecordKey,
  sanitizeColdKey,
  sanitizePlainText,
  sanitizeSingleLineText,
} from '../inputSanitization';
import { backupFiniteNonNeg, isObj, safeId, stampOrFileStamp, validIsoDateOrBlank } from './shared';

/** The longest animal name a restore keeps; longer than any name the app itself can show. */
const MAX_RESTORED_NAME_CHARS = 20_000;

/** Read-only legacy field name from an older backup; it is never written back. */
const LEGACY_OFFLOADED_KEY_FIELD = ['offloaded', 'ArchiveKey'].join('');

/** Normalizes every animal record, upgrading legacy `earTag`, epoch dates and `Buck`/`Doe`. */
export function parseWorkspaceBackupAnimals(
  raw: Record<string, unknown>,
  ts: string,
  warnings: string[] = []
): Animal[] {
  const fileStamp = stampOrFileStamp(raw.exportedAtIsoUtc, ts);
  let unreadableWeights = 0;
  let invalidDates = 0;
  let shortenedNames = 0;
  /**
   * The editor keeps whatever name it is given and the spreadsheet reader keeps a name cell whole,
   * so the restore is the only door that cut one: a 195-character name came back at 140 with the
   * keeper's trailing emoji gone. The cap stays (a file may hold anything), and a name past it is
   * counted so the restore can say what it shortened.
   */
  const readName = (value: unknown): string => {
    if (typeof value === 'string' && value.length > MAX_RESTORED_NAME_CHARS) shortenedNames++;
    return sanitizeSingleLineText(value, MAX_RESTORED_NAME_CHARS);
  };
  const readWeight = (v: unknown): number => {
    if (v === null || v === undefined || v === '') return 0;
    const n = Number(v);
    if (Number.isFinite(n) && n >= 0) return n;
    unreadableWeights++;
    return 0;
  };
  const animals: Animal[] = (Array.isArray(raw.animals) ? raw.animals : [])
    .filter(isObj)
    .map((a: Record<string, unknown>) => {
      const speciesName = sanitizeSingleLineText(a.species, 100) || 'Rabbit';
      const genoArray = Array.isArray(a.genotype)
        ? a.genotype.filter(isObj).flatMap((g) => {
            const locus = sanitizeSingleLineText(g.locus, 24);
            const allele1 = sanitizeSingleLineText(g.allele1, 24);
            const allele2 = sanitizeSingleLineText(g.allele2, 24);
            return locus && allele1 && allele2 &&
              String(g.locus).length <= 24 && String(g.allele1).length <= 24 && String(g.allele2).length <= 24
              ? [{ locus, allele1, allele2 }] : [];
          }).slice(0, 64)
        : parseGenotypeString(
            typeof a.genotype === 'string' ? a.genotype : typeof a.genotypeRaw === 'string' ? a.genotypeRaw : '',
            speciesName
          );
      const genoStr =
        typeof a.genotypeRaw === 'string' && a.genotypeRaw
          ? sanitizeSingleLineText(a.genotypeRaw, 200)
          : typeof a.genotype === 'string'
          ? sanitizeSingleLineText(a.genotype, 200)
          : formatGenotypeArray(genoArray);

      const carriers = reconcileCarrierTraitLists(
        a.suspectedCarrierOf,
        a.confirmedCarrierOf,
        a.clearedCarrierOf
      );

      const status = normalizeAnimalStatus(
        typeof a.status === 'string' ? a.status : undefined,
        typeof a.archived === 'boolean' ? a.archived : undefined
      );
      const birthMillis = backupFiniteNonNeg(a.birthDateMillis, 0);

      const animal: Animal = {
        id: safeId(a.id),
        tattoo: sanitizeSingleLineText(a.tattoo ?? a.earTag ?? '', 80),
        // A missing name stays empty on purpose: the import gate needs to see that the record
        // names no animal, and "Unnamed" hid exactly that from it.
        name: readName(a.name),
        species: speciesName,
        breed: sanitizeSingleLineText(a.breed || '', 120),
        variety: sanitizeSingleLineText(a.variety || '', 120),
        sex: normalizeBiologicalSex(typeof a.sex === 'string' && a.sex ? a.sex : 'Unknown'),
        status,
        archived:
          typeof a.archived === 'boolean' ? a.archived : isAnimalArchived({ status }),
        needsAttention: Boolean(a.needsAttention),
        // Fields this reader did not know about used to vanish on the way back with no warning. The
        // every-field check (backup-keeps-every-field) now names any such field.
        needsFixLater: Boolean(a.needsFixLater),
        ignoredConflicts: normalizeIgnoredConflicts(a.ignoredConflicts),
        birthDateIso: (() => {
          const declared = validIsoDateOrBlank(a.birthDateIso);
          if (declared) return declared;
          if (typeof a.birthDateIso === 'string' && a.birthDateIso.trim()) invalidDates++;
          return validIsoDateOrBlank(millisToDateIso(birthMillis));
        })(),
        weanedDateIso: validIsoDateOrBlank(a.weanedDateIso) || undefined,
        weightGrams: readWeight(a.weightGrams),
        genotype: genoArray,
        genotypeRaw: genoStr,
        rufusLevel: normalizeRufusLevel(a.rufusLevel),
        suspectedCarrierOf: carriers.suspectedCarrierOf,
        confirmedCarrierOf: carriers.confirmedCarrierOf,
        clearedCarrierOf: carriers.clearedCarrierOf,
        registrationNumber: sanitizeSingleLineText(a.registrationNumber || '', 100),
        grandChampionNumber: sanitizeSingleLineText(a.grandChampionNumber || '', 100),
        legsCount: Math.round(backupFiniteNonNeg(a.legsCount, 0)),
        cageLocation: sanitizeSingleLineText(a.cageLocation || '', 120),
        breederName: sanitizeSingleLineText(a.breederName || '', 160),
        ownerName: sanitizeSingleLineText(a.ownerName || '', 140),
        ownershipType: normalizeOwnershipType(a.ownershipType, 'Owned'),
        culled: Boolean(a.culled),
        cullKind: a.culled
          ? normalizeCullKind(typeof a.cullKind === 'string' ? a.cullKind : '')
          : undefined,
        cullDateIso: sanitizeSingleLineText(a.cullDateIso || '', 32),
        cullReason: sanitizeSingleLineText(a.cullReason || '', 300),
        deceasedDateIso: sanitizeSingleLineText(a.deceasedDateIso || '', 32),
        deathCause: sanitizeSingleLineText(a.deathCause || '', 300),
        soldDateIso: sanitizeSingleLineText(a.soldDateIso || '', 32),
        salePriceCents: Math.round(backupFiniteNonNeg(a.salePriceCents, 0)),
        purchaseCostCents: Math.round(backupFiniteNonNeg(a.purchaseCostCents, 0)),
        buyerName: sanitizeSingleLineText(a.buyerName || '', 140),
        forSale:
          typeof a.forSale === 'boolean' &&
          status !== 'Sold' &&
          status !== 'Deceased' &&
          status !== 'Archived'
            ? a.forSale
            : false,
        askingPriceCents: Math.round(backupFiniteNonNeg(a.askingPriceCents, 0)),
        saleNotes: sanitizePlainText(a.saleNotes || '', 2_000),
        sireId: typeof a.sireId === 'string' && isSafeRecordKey(a.sireId) ? a.sireId : '',
        damId: typeof a.damId === 'string' && isSafeRecordKey(a.damId) ? a.damId : '',
        notes: sanitizePlainText(a.notes || '', 20_000),
        importShowName: sanitizeSingleLineText(a.importShowName || '', 160) || undefined,
        importShowAward: sanitizeSingleLineText(a.importShowAward || '', 160) || undefined,
        offloadedColdKey:
          sanitizeColdKey(a.offloadedColdKey) || sanitizeColdKey(a[LEGACY_OFFLOADED_KEY_FIELD]) || undefined,
        offloadedAtIso: sanitizeSingleLineText(a.offloadedAtIso || '', 64) || undefined,
        // DEF-DEL-INUSE (delete-marker-survives-restore): a restored file must keep the marker that a
        // delete left, or the certificate and the pedigree go back to reading a record that is gone.
        deletedAtIso: sanitizeSingleLineText(a.deletedAtIso || '', 64) || undefined,
        createdAt: stampOrFileStamp(a.createdAt, fileStamp),
        updatedAt: stampOrFileStamp(a.updatedAt, fileStamp),
      };
      // A field written by a newer build stays on the animal, so save and export keep it.
      for (const key of Object.keys(a)) {
        if (key in animal || key === '_rev' || key === 'status' || key === 'birthDateMillis' || key === 'earTag' || key === LEGACY_OFFLOADED_KEY_FIELD || key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
        if (a[key] !== undefined) (animal as unknown as Record<string, unknown>)[key] = a[key];
      }
      return animal;
    });

  if (invalidDates > 0) {
    warnings.push(
      `${invalidDates} birth date(s) could not be read and were left blank. Fill them in later.`
    );
  }
  if (shortenedNames > 0) {
    warnings.push(`${shortenedNames} long animal name(s) were shortened. Check them after restore.`);
  }
  if (unreadableWeights > 0) {
    warnings.push(`${unreadableWeights} weight(s) were not numbers and were set to 0. Type them again later.`);
  }

  return animals;
}
