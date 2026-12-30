/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One-tap buyer messages. Pick a buyer record and a template, edit the
 * wording if needed, then Copy the text or open an SMS or email draft. Nothing sends by itself.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-94 buyer message templates panel for the Client CRM screen. Pure fill/link/storage logic
 * lives in `src/domain/buyerMessageTemplates.ts`; this file only wires the keeper-facing UI.
 */

import { useId, useMemo, useState } from 'react';
import type { AnimalReservation, ClientContact, WaitlistEntry } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { evaluateReservationFinancials } from '@askkim/pedigree-crm/clientCrm';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { Copy, Mail, MessageSquareText, Save, X } from 'lucide-react';
import { DialogShell } from '../DialogShell';
import {
  DEFAULT_BUYER_MESSAGE_TEMPLATES,
  buildBuyerMailtoHref,
  buildBuyerSmsHref,
  readBuyerMessageTemplates,
  renderBuyerMessage,
  updateBuyerMessageTemplate,
  writeBuyerMessageTemplates,
  type BuyerMessageContext,
  type BuyerMessageTemplate,
  type BuyerMessageTemplateId,
} from '../../domain/buyerMessageTemplates';

interface BuyerMessagesPanelProps {
  clientById: Map<string, ClientContact>;
  herdById: ActiveSpeciesData['herdById'];
  animalReservations: AnimalReservation[];
  waitlistEntries: WaitlistEntry[];
  currencyCode: string;
}

function buildSourceContext(
  sourceKey: string,
  clientById: Map<string, ClientContact>,
  herdById: ActiveSpeciesData['herdById'],
  animalReservations: AnimalReservation[],
  waitlistEntries: WaitlistEntry[],
  currencyCode: string
): { context: BuyerMessageContext; phone: string; email: string } {
  if (sourceKey.startsWith('res:')) {
    const res = animalReservations.find((r) => r.id === sourceKey.slice(4));
    if (!res) return { context: { currencyCode }, phone: '', email: '' };
    const client = clientById.get(res.clientId);
    const animal = res.animalId ? herdById.get(res.animalId) : undefined;
    const fin = evaluateReservationFinancials(res);
    return {
      context: {
        buyerName: client?.fullName || res.clientName,
        animalName: animal?.name || res.itemLabel,
        animalTattoo: animal?.tattoo || '',
        balanceDueCents: fin.balanceRemainingCents,
        currencyCode,
        pickupDateIso: res.pickupScheduledDateIso,
      },
      phone: client?.phone || '',
      email: client?.email || '',
    };
  }
  if (sourceKey.startsWith('wait:')) {
    const entry = waitlistEntries.find((w) => w.id === sourceKey.slice(5));
    if (!entry) return { context: { currencyCode }, phone: '', email: '' };
    const client = clientById.get(entry.clientId);
    const wanted = [
      entry.desiredBreed,
      entry.desiredVariety,
      entry.preferredSex !== 'Any' ? entry.preferredSex : '',
    ]
      .filter(Boolean)
      .join(' ');
    return {
      context: {
        buyerName: client?.fullName || entry.clientName,
        animalName: wanted,
        animalTattoo: '',
        balanceDueCents: null,
        currencyCode,
        pickupDateIso: '',
      },
      phone: client?.phone || '',
      email: client?.email || '',
    };
  }
  return { context: { currencyCode }, phone: '', email: '' };
}

export function BuyerMessagesPanel({
  clientById,
  herdById,
  animalReservations,
  waitlistEntries,
  currencyCode,
}: BuyerMessagesPanelProps) {
  const idPrefix = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [sourceKey, setSourceKey] = useState('');
  const [templates, setTemplates] = useState<BuyerMessageTemplate[]>(() =>
    readBuyerMessageTemplates()
  );
  const [selectedTemplateId, setSelectedTemplateId] =
    useState<BuyerMessageTemplateId>('waitlist_match_found');
  const [draftBody, setDraftBody] = useState(
    () =>
      readBuyerMessageTemplates().find((t) => t.id === 'waitlist_match_found')?.body ??
      DEFAULT_BUYER_MESSAGE_TEMPLATES[0].body
  );
  const [statusMessage, setStatusMessage] = useState('');

  const dialogRef = useAccessibleDialog({
    isOpen,
    onClose: () => setIsOpen(false),
  });

  const selectedTemplate =
    templates.find((t) => t.id === selectedTemplateId) ?? templates[0];

  const sourceOptions = useMemo(
    () => ({
      reservations: animalReservations.map((res) => ({
        key: `res:${res.id}`,
        label: `${clientById.get(res.clientId)?.fullName || res.clientName} — ${res.itemLabel} (Reservation)`,
      })),
      waitlist: waitlistEntries.map((entry) => ({
        key: `wait:${entry.id}`,
        label: `${clientById.get(entry.clientId)?.fullName || entry.clientName} — ${
          [entry.desiredBreed, entry.desiredVariety].filter(Boolean).join(' ') || 'Any breed'
        } (Waitlist)`,
      })),
    }),
    [animalReservations, waitlistEntries, clientById]
  );

  const { context, phone, email } = useMemo(
    () =>
      buildSourceContext(
        sourceKey,
        clientById,
        herdById,
        animalReservations,
        waitlistEntries,
        currencyCode
      ),
    [sourceKey, clientById, herdById, animalReservations, waitlistEntries, currencyCode]
  );

  const activeTemplate: BuyerMessageTemplate = {
    ...selectedTemplate,
    id: selectedTemplate.id,
    body: draftBody,
  };
  const rendered = renderBuyerMessage(activeTemplate, context);
  const smsHref = buildBuyerSmsHref(phone, rendered.body);
  const mailtoHref = buildBuyerMailtoHref(email, rendered.subject, rendered.body);

  const selectTemplate = (id: BuyerMessageTemplateId) => {
    setSelectedTemplateId(id);
    const found = templates.find((t) => t.id === id);
    setDraftBody(found?.body ?? '');
    setStatusMessage('');
  };

  const handleSaveTemplate = () => {
    const next = updateBuyerMessageTemplate(templates, selectedTemplateId, draftBody);
    if (!draftBody.trim()) {
      setStatusMessage('Template text cannot be blank. Nothing was saved.');
      return;
    }
    setTemplates(next);
    writeBuyerMessageTemplates(next);
    setStatusMessage(`Saved "${selectedTemplate.label}" template on this device.`);
  };

  const handleResetTemplate = () => {
    const defaultBody =
      DEFAULT_BUYER_MESSAGE_TEMPLATES.find((t) => t.id === selectedTemplateId)?.body ?? '';
    setDraftBody(defaultBody);
    const next = updateBuyerMessageTemplate(templates, selectedTemplateId, defaultBody);
    setTemplates(next);
    writeBuyerMessageTemplates(next);
    setStatusMessage(`Reset "${selectedTemplate.label}" to the default wording.`);
  };

  const handleCopy = async () => {
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        setStatusMessage('Clipboard is not available here. Select the preview text and copy it.');
        return;
      }
      await navigator.clipboard.writeText(rendered.body);
      setStatusMessage('Message copied. Paste it into your messages app.');
    } catch {
      // Clipboard permission can be denied on some hosts; show the manual-copy hint instead.
      setStatusMessage('Could not copy. Select the preview text and copy it yourself.');
    }
  };

  return (
    <section
      aria-label="Buyer message templates"
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="min-w-0 space-y-0.5">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <MessageSquareText className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
          Buyer Message Templates
        </h2>
        <p className="text-xs text-[var(--workspace-muted)]">
          Fill Waitlist Match Found, Deposit Received, Pickup Ready and Post-Sale Check-In with the buyer,
          animal, balance and pickup date. Copy or open a draft — nothing sends by itself.
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          setStatusMessage('');
          setIsOpen(true);
        }}
        className="min-h-11 px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
      >
        <MessageSquareText className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
        Open Buyer Messages
      </button>

      {isOpen && (
        <DialogShell
          dialogRef={dialogRef}
          ariaLabelledBy={`${idPrefix}-title`}
          onBackdropDismiss={() => setIsOpen(false)}
          className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center p-3"
        >
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id={`${idPrefix}-title`} className="font-display text-lg font-semibold">
                  Buyer Messages
                </h2>
                <p className="text-xs text-[var(--workspace-muted)]">
                  Editable offline templates. Copy the text or tap SMS / Email to open a draft.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close buyer messages"
                className="min-h-11 min-w-11 rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label htmlFor={`${idPrefix}-source`} className="block font-semibold">
                  Buyer record
                </label>
                <select
                  id={`${idPrefix}-source`}
                  value={sourceKey}
                  onChange={(e) => {
                    setSourceKey(e.target.value);
                    setStatusMessage('');
                  }}
                  className="w-full min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                >
                  <option value="">Manual / no record selected</option>
                  {sourceOptions.reservations.length > 0 && (
                    <optgroup label="Reservations">
                      {sourceOptions.reservations.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {sourceOptions.waitlist.length > 0 && (
                    <optgroup label="Waitlist">
                      {sourceOptions.waitlist.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
                <p className="text-[11px] text-[var(--workspace-muted)]">
                  {phone ? `SMS ready: ${phone}` : 'No phone saved for SMS.'} ·{' '}
                  {email ? `Email ready: ${email}` : 'No email saved for email.'}
                </p>
              </div>

              <div className="space-y-1">
                <label htmlFor={`${idPrefix}-template`} className="block font-semibold">
                  Template
                </label>
                <select
                  id={`${idPrefix}-template`}
                  value={selectedTemplateId}
                  onChange={(e) => selectTemplate(e.target.value as BuyerMessageTemplateId)}
                  className="w-full min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor={`${idPrefix}-body`} className="block font-semibold">
                  Template text (editable)
                </label>
                <textarea
                  id={`${idPrefix}-body`}
                  value={draftBody}
                  onChange={(e) => {
                    setDraftBody(e.target.value);
                    setStatusMessage('');
                  }}
                  rows={5}
                  className="w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono"
                />
                <p className="text-[11px] text-[var(--workspace-muted)]">
                  Tokens: {'{buyerName}'}, {'{animal}'}, {'{balanceDue}'}, {'{pickupDate}'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSaveTemplate}
                    className="min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    Save Template
                  </button>
                  <button
                    type="button"
                    onClick={handleResetTemplate}
                    className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold"
                  >
                    Reset to Default
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor={`${idPrefix}-preview`} className="block font-semibold">
                  Filled message preview
                </label>
                <textarea
                  id={`${idPrefix}-preview`}
                  value={rendered.body}
                  readOnly
                  rows={6}
                  className="w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-subtle)] border border-[var(--workspace-border)] text-xs whitespace-pre-wrap break-words"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="min-h-11 px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy
                </button>
                {smsHref ? (
                  <a
                    href={smsHref}
                    className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <MessageSquareText className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                    Open SMS Draft
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold inline-flex items-center gap-1.5 opacity-60"
                  >
                    <MessageSquareText className="w-3.5 h-3.5" aria-hidden="true" />
                    No Phone Saved
                  </button>
                )}
                {mailtoHref ? (
                  <a
                    href={mailtoHref}
                    className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                    Open Email Draft
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold inline-flex items-center gap-1.5 opacity-60"
                  >
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    No Email Saved
                  </button>
                )}
              </div>

              <p role="status" aria-live="polite" className="text-xs font-medium min-h-4">
                {statusMessage}
              </p>
            </div>
          </div>
        </DialogShell>
      )}
    </section>
  );
}
