/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Certificate helpers and the E-Legs row builder, moved from ELegsScreen.tsx.
 *
 * PART 1 — FOR HUMANS: Certificate helpers and the E-Legs row builder, moved from ELegsScreen.tsx.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */

import { computeAnimalShowSummary, type AnimalELegVaultItem } from '@askkim/pedigree-shows/showResults';
import { validateELegAttachmentIntegrity, type ELegAttachmentCheckResult, type ELegCheckable } from '@askkim/pedigree-elegs/eLegFilters';
import type { Animal, CareLog, ShowELegAttachment, ShowEvent } from '../../domain/models';

export interface LegRow {
  animal: Animal;
  effectiveLegs: number;
  legsTarget: number;
  statusLabel: string;
  progressPercent: number;
  judgeNames: string[];
  certificateNumbers: string[];
  attachments: AnimalELegVaultItem[];
  legChecks: ELegCheckable[];
  attachmentChecks: Record<string, ELegAttachmentCheckResult>;
}

/** True for one word that looks like a certificate number (for example `E-48219`). */
function looksLikeCertificateNumber(token: string): boolean {
  return /^#?[A-Za-z]{0,4}-?\d{1,}(?:-\d+)*$/.test(token);
}

/** Splits the one "Judge, club or certificate number" field into its judge words and certificate numbers. */
export function splitJudgeOrCertificate(raw: string): {
  judgeName: string;
  certificateNumbers: string[];
} {
  const judgeWords: string[] = [];
  const certificateNumbers: string[] = [];
  for (const token of raw.trim().split(/\s+/).filter(Boolean)) {
    if (looksLikeCertificateNumber(token)) {
      certificateNumbers.push(token.replace(/^#/, ''));
    } else {
      judgeWords.push(token);
    }
  }
  return { judgeName: judgeWords.join(' '), certificateNumbers };
}

const attachmentCheckCache = new WeakMap<ShowELegAttachment, ELegAttachmentCheckResult>();

function checkAttachmentIntegrityOnce(att: ShowELegAttachment): ELegAttachmentCheckResult {
  const cached = attachmentCheckCache.get(att);
  if (cached) return cached;
  const result = validateELegAttachmentIntegrity(att);
  attachmentCheckCache.set(att, result);
  return result;
}

export function buildLegRows(
  animals: Animal[],
  shows: ShowEvent[],
  careLogs: CareLog[]
): LegRow[] {
  const showLegLogsByAnimal = new Map<string, CareLog[]>();
  for (const log of careLogs) {
    if (!log.showLegEarned || log.type !== 'Show / Leg') continue;
    const list = showLegLogsByAnimal.get(log.animalId);
    if (list) list.push(log);
    else showLegLogsByAnimal.set(log.animalId, [log]);
  }

  return animals.map((animal) => {
    const summary = computeAnimalShowSummary(animal, shows, careLogs);
    const judgeNames: string[] = [];
    const judgeSeen = new Set<string>();
    const certificateNumbers: string[] = [];
    const certSeen = new Set<string>();
    const legChecks: ELegCheckable[] = [];
    const attachmentChecks: Record<string, ELegAttachmentCheckResult> = {};
    for (const entry of summary.entries) {
      const judge = (entry.result?.judgeName || '').trim();
      if (judge) {
        const key = judge.toLowerCase();
        if (!judgeSeen.has(key)) {
          judgeSeen.add(key);
          judgeNames.push(judge);
        }
      }
      const rawCert = entry.result?.legCertificateNumber ?? '';
      const cert = rawCert.trim();
      if (cert && !certSeen.has(cert)) {
        certSeen.add(cert);
        certificateNumbers.push(cert);
      }
      if (entry.result) {
        const atts = entry.result.eLegAttachments ?? [];
        let validPhotoCount = 0;
        for (const att of atts) {
          const check = checkAttachmentIntegrityOnce(att);
          attachmentChecks[`${entry.showId}-${att.id}`] = check;
          if (check.valid) validPhotoCount += 1;
        }
        const isEarnedOrDocumented =
          entry.result.legsEarned > 0 || atts.length > 0 || Boolean(cert);
        if (isEarnedOrDocumented) {
          const slotCount = Math.max(1, Math.min(20, Math.floor(entry.result.legsEarned || 0)));
          for (let slot = 0; slot < slotCount; slot += 1) {
            legChecks.push({
              certificateNumber: rawCert,
              hasValidPhoto: slot < validPhotoCount,
            });
          }
        }
      }
    }
    // A leg logged on this screen keeps its typed judge or certificate number in the leg entry's
    // title, never its note; read that title here so the row shows it beside show-result values.
    const animalLegLogs = showLegLogsByAnimal.get(animal.id) ?? [];
    for (const log of animalLegLogs) {
      const label = (log.title || '').trim();
      let legCerts: string[] = [];
      if (label && label !== 'Show leg' && label !== `Show leg — ${animal.name}`) {
        const parsed = splitJudgeOrCertificate(label);
        legCerts = parsed.certificateNumbers;
        if (parsed.judgeName) {
          const key = parsed.judgeName.toLowerCase();
          if (!judgeSeen.has(key)) {
            judgeSeen.add(key);
            judgeNames.push(parsed.judgeName);
          }
        }
        for (const cert of legCerts) {
          if (cert && !certSeen.has(cert)) {
            certSeen.add(cert);
            certificateNumbers.push(cert);
          }
        }
      }
      legChecks.push({
        certificateNumber: legCerts[0] ?? '',
        hasValidPhoto: false,
      });
    }
    // Account for imported legs not yet backed by a show result or care log entry.
    for (let i = legChecks.length; i < summary.effectiveLegs; i += 1) {
      legChecks.push({
        certificateNumber: '',
        hasValidPhoto: false,
      });
    }
    return {
      animal,
      effectiveLegs: summary.effectiveLegs,
      legsTarget: summary.gcProgress.legsTarget,
      statusLabel: summary.gcProgress.statusLabel,
      progressPercent: summary.gcProgress.progressPercent,
      judgeNames,
      certificateNumbers,
      attachments: summary.eLegAttachments,
      legChecks,
      attachmentChecks,
    };
  });
}
