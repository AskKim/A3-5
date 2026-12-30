/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Ready-to-edit buyer messages for waitlist matches, deposits, pickups and
 * post-sale check-ins. Each message fills in the buyer name, animal name or tattoo, balance due
 * and pickup date. Nothing is sent automatically; the keeper copies the text or taps a link.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helpers for WO-94 (`src/domain/buyerMessageTemplates.ts`). Zero DOM/React imports.
 * Deterministic placeholder filling, UTC `YYYY-MM-DD` date validation, `sms:`/`mailto:` link
 * builders, and safe localStorage reads/writes for the keeper's edited template bodies.
 */

import { formatCurrencyCents, formatReadableDate } from './models';

/** localStorage key for the keeper's edited template bodies. */
export const BUYER_MESSAGE_TEMPLATE_STORAGE_KEY = 'pedigree.buyerMessageTemplates.v1';

export type BuyerMessageTemplateId =
  | 'waitlist_match_found'
  | 'deposit_received'
  | 'pickup_ready'
  | 'post_sale_check_in';

export interface BuyerMessageTemplate {
  readonly id: BuyerMessageTemplateId;
  readonly label: string;
  readonly subject: string;
  body: string;
}

export interface BuyerMessageContext {
  buyerName?: string | null;
  animalName?: string | null;
  animalTattoo?: string | null;
  balanceDueCents?: number | null;
  currencyCode?: string | null;
  pickupDateIso?: string | null;
}

export interface RenderedBuyerMessage {
  readonly templateId: BuyerMessageTemplateId;
  readonly label: string;
  readonly subject: string;
  readonly body: string;
}

/** Tokens the template body may use. Unknown braces are left untouched. */
export const BUYER_MESSAGE_PLACEHOLDERS = [
  'buyerName',
  'animal',
  'balanceDue',
  'pickupDate',
] as const;

export const DEFAULT_BUYER_MESSAGE_TEMPLATES: readonly BuyerMessageTemplate[] = Object.freeze([
  Object.freeze({
    id: 'waitlist_match_found',
    label: 'Waitlist Match Found',
    subject: 'Your waitlist match',
    body:
      'Hi {buyerName}, good news! A match is ready for you: {animal}.\n' +
      'Balance due: {balanceDue}\n' +
      'Pickup date: {pickupDate}\n' +
      'Please reply when you are ready to confirm.',
  }),
  Object.freeze({
    id: 'deposit_received',
    label: 'Deposit Received',
    subject: 'Deposit received',
    body:
      'Hi {buyerName}, thank you for your deposit on {animal}.\n' +
      'Balance due: {balanceDue}\n' +
      'Pickup date: {pickupDate}\n' +
      'We will send another message when your animal is ready.',
  }),
  Object.freeze({
    id: 'pickup_ready',
    label: 'Pickup Ready',
    subject: 'Pickup ready',
    body:
      'Hi {buyerName}, {animal} is ready for pickup on {pickupDate}.\n' +
      'Balance due: {balanceDue}\n' +
      'Please bring a carrier and let us know what time works for you.',
  }),
  Object.freeze({
    id: 'post_sale_check_in',
    label: 'Post-Sale Check-In',
    subject: 'Post-sale check-in',
    body:
      'Hi {buyerName}, thank you for taking {animal} home on {pickupDate}.\n' +
      'Balance due: {balanceDue}\n' +
      'Please reach out if you have any questions or photos to share.',
  }),
]);

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Strict `YYYY-MM-DD` calendar date check using UTC math. */
export function isValidBuyerMessageDateIso(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

/** Animal label: `Name (#Tattoo)`, `Name`, `#Tattoo`, or the safe fallback `your animal`. */
export function formatBuyerAnimalLabel(
  animalName?: string | null,
  animalTattoo?: string | null
): string {
  const name = cleanText(animalName);
  const tattoo = cleanText(animalTattoo);
  if (name && tattoo) return `${name} (#${tattoo})`;
  if (name) return name;
  if (tattoo) return `#${tattoo}`;
  return 'your animal';
}

/** Balance due text, or `TBD` when the amount is missing or invalid. */
export function formatBuyerBalanceDue(
  cents?: number | null,
  currencyCode?: string | null
): string {
  if (typeof cents !== 'number' || !Number.isFinite(cents) || cents < 0) return 'TBD';
  const code = cleanText(currencyCode);
  return formatCurrencyCents(cents, code || 'USD');
}

/** Pickup date text in UTC calendar math, or `TBD` for an empty or invalid date. */
export function formatBuyerPickupDate(pickupDateIso?: string | null): string {
  if (!isValidBuyerMessageDateIso(pickupDateIso)) return 'TBD';
  return formatReadableDate(pickupDateIso.trim());
}

/**
 * Fills the four supported placeholders in a template body. Non-string bodies return `''`.
 */
export function fillBuyerMessageTemplate(
  body: string,
  context: BuyerMessageContext = {}
): string {
  if (typeof body !== 'string') return '';
  const values: Record<(typeof BUYER_MESSAGE_PLACEHOLDERS)[number], string> = {
    buyerName: cleanText(context.buyerName) || 'there',
    animal: formatBuyerAnimalLabel(context.animalName, context.animalTattoo),
    balanceDue: formatBuyerBalanceDue(context.balanceDueCents, context.currencyCode),
    pickupDate: formatBuyerPickupDate(context.pickupDateIso),
  };
  return body.replace(/\{(buyerName|animal|balanceDue|pickupDate)\}/g, (_match, key: string) => {
    return values[key as (typeof BUYER_MESSAGE_PLACEHOLDERS)[number]] ?? _match;
  });
}

/** Renders one template with the filled body and its fixed subject line. */
export function renderBuyerMessage(
  template: BuyerMessageTemplate,
  context: BuyerMessageContext = {}
): RenderedBuyerMessage {
  return {
    templateId: template.id,
    label: template.label,
    subject: template.subject,
    body: fillBuyerMessageTemplate(template.body, context),
  };
}

/** True when a template body has at least one non-space character. */
export function isBuyerMessageTemplateBodyValid(body: unknown): body is string {
  return typeof body === 'string' && body.trim().length > 0;
}

/**
 * Builds an `sms:` link with the message body. Returns `''` when the phone is empty, so the
 * caller can disable the control instead of opening a broken link.
 */
export function buildBuyerSmsHref(phone: string | null | undefined, body: string): string {
  if (typeof body !== 'string') return '';
  const digits = cleanText(phone).replace(/[^\d+]/g, '');
  if (!digits) return '';
  return `sms:${digits}?body=${encodeURIComponent(body)}`;
}

/**
 * Builds a `mailto:` link with subject and body (same encoding pattern as breederShowcase.ts).
 * Returns `''` when the email is empty.
 */
export function buildBuyerMailtoHref(
  email: string | null | undefined,
  subject: string,
  body: string
): string {
  if (typeof body !== 'string') return '';
  const address = cleanText(email);
  if (!address) return '';
  const subjectText = typeof subject === 'string' ? subject : '';
  return `mailto:${encodeURIComponent(address)}?subject=${encodeURIComponent(
    subjectText
  )}&body=${encodeURIComponent(body)}`;
}

/**
 * Applies a keeper edit to one template. Unknown ids or blank bodies leave the list unchanged.
 */
export function updateBuyerMessageTemplate(
  templates: readonly BuyerMessageTemplate[],
  id: BuyerMessageTemplateId,
  body: string
): BuyerMessageTemplate[] {
  if (!isBuyerMessageTemplateBodyValid(body)) {
    return templates.map((t) => ({ ...t }));
  }
  return templates.map((t) => (t.id === id ? { ...t, body } : { ...t }));
}

/**
 * Normalizes stored template bodies (array of `{id, body}` or an id→body record) onto the
 * defaults. Sparse, corrupt or unknown entries fall back to the default body.
 */
export function normalizeBuyerMessageTemplates(raw: unknown): BuyerMessageTemplate[] {
  const overrides = new Map<BuyerMessageTemplateId, string>();
  const knownIds = new Set<BuyerMessageTemplateId>(
    DEFAULT_BUYER_MESSAGE_TEMPLATES.map((t) => t.id)
  );
  const record = (id: unknown, body: unknown) => {
    if (typeof id !== 'string' || !knownIds.has(id as BuyerMessageTemplateId)) return;
    if (!isBuyerMessageTemplateBodyValid(body)) return;
    overrides.set(id as BuyerMessageTemplateId, body);
  };

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as { id?: unknown; body?: unknown };
      record(entry.id, entry.body);
    }
  } else if (raw && typeof raw === 'object') {
    for (const [id, body] of Object.entries(raw as Record<string, unknown>)) {
      record(id, body);
    }
  }

  return DEFAULT_BUYER_MESSAGE_TEMPLATES.map((t) => ({
    ...t,
    body: overrides.get(t.id) ?? t.body,
  }));
}

/** Reads saved template edits from localStorage safely; missing or corrupt data gives defaults. */
export function readBuyerMessageTemplates(): BuyerMessageTemplate[] {
  try {
    const g = globalThis as unknown as { localStorage?: Storage };
    const storage = g.localStorage;
    if (!storage) return normalizeBuyerMessageTemplates(null);
    const raw = storage.getItem(BUYER_MESSAGE_TEMPLATE_STORAGE_KEY);
    if (!raw) return normalizeBuyerMessageTemplates(null);
    const parsed: unknown = JSON.parse(raw);
    return normalizeBuyerMessageTemplates(parsed);
  } catch {
    // Blocked storage or corrupt JSON: fall back to the built-in default templates.
    return normalizeBuyerMessageTemplates(null);
  }
}

/** Saves template bodies in localStorage safely (private mode or quota errors never throw). */
export function writeBuyerMessageTemplates(templates: readonly BuyerMessageTemplate[]): void {
  try {
    const g = globalThis as unknown as { localStorage?: Storage };
    const storage = g.localStorage;
    if (!storage) return;
    const normalized = normalizeBuyerMessageTemplates(templates);
    storage.setItem(
      BUYER_MESSAGE_TEMPLATE_STORAGE_KEY,
      JSON.stringify(normalized.map((t) => ({ id: t.id, body: t.body })))
    );
  } catch {
    // Private browsing or quota full: keep edits in memory only.
  }
}
