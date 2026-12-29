/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads the saved diagnostics settings and tidies the support e-mail address.
 * PART 2 — FOR AI / DEVELOPERS: Stored diagnostic config read and support-email normalization.
 */

import type { DiagnosticConfig } from './shared';
import { CONFIG_STORAGE_KEY, DEFAULT_CONFIG, MAX_SUPPORT_EMAIL_LENGTH } from './shared';
import { getSafeLocalStorage } from '../storageProbes';

/** Reads the stored diagnostic config, falling back to defaults. */
export function getDiagnosticConfig(): DiagnosticConfig {
  const ls = getSafeLocalStorage();
  if (!ls) return { ...DEFAULT_CONFIG };
  try {
    const raw = ls.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    const parsed = JSON.parse(raw) as Partial<DiagnosticConfig>;
    const days = parsed.retentionDays === 3 || parsed.retentionDays === 7 || parsed.retentionDays === 14
      ? parsed.retentionDays
      : DEFAULT_CONFIG.retentionDays;
    return {
      verboseEnabled: parsed.verboseEnabled !== false,
      retentionDays: days,
      supportEmail: normalizeSupportEmail(parsed.supportEmail),
    };
  } catch {
    // Absence is the answer: unreadable crash-logger config falls back to defaults.
    return { ...DEFAULT_CONFIG };
  }
}

/**
 * Keeps the support recipient a single usable address, or nothing at all.
 *
 * The default stays empty while no support address exists (see `DEFAULT_SUPPORT_EMAIL`), so the
 * draft opens unaddressed; once the user types the address they were given it is persisted here
 * rather than edited into the code.
 */
export function normalizeSupportEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/\s+/g, '');
  if (!trimmed || trimmed.length > MAX_SUPPORT_EMAIL_LENGTH) return '';
  return trimmed.includes('@') ? trimmed : '';
}
