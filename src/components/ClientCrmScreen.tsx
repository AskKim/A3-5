/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps track of buyers, waitlists, reservations and deposits for each species, on your own device.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Client CRM, Buyer Waitlist, Reservations & Deposit Reminders (`src/components/ClientCrmScreen.tsx`).
 *
 * Strictly species-isolated local-first breeder CRM powered by `src/domain/clientCrm.ts`
 * and persisted offline via SQLite/IndexedDB + delta outbox sync.
 */

import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  Check,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Download,
  Edit3,
  ExternalLink,
  FileBarChart2,
  ListChecks,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { evaluateAnimalActiveWithdrawal } from '../domain/alerts';
import {
  buildSuggestedAgreementNumber,
  CrmFollowUpReminder,
  evaluateCrmFollowUpReminders,
  evaluateReservationFinancials,
  findWaitlistMatches,
  formatClientKindLabel,
  formatClientsCsv,
  formatPreferredContactLabel,
  formatReservationsCsv,
  formatWaitlistCsv,
  generateSalesAgreementHtml,
  WaitlistMatchCandidate,
} from '../domain/clientCrm';
import {
  AnimalReservation,
  WorkspaceSettings,
  CLIENT_KINDS,
  ClientContact,
  ClientKind,
  formatCurrencyCents,
  formatReadableDate,
  isAnimalArchived,
  normalizeCurrencyCode,
  PREFERRED_CONTACT_METHODS,
  PreferredContactMethod,
  RESERVATION_STATUSES,
  ReservationStatus,
  todayDateIso,
  WAITLIST_INTENTS,
  WAITLIST_STATUSES,
  WaitlistEntry,
  WaitlistIntent,
  WaitlistStatus,
} from '../domain/models';
import type { ActiveSpeciesData } from '../hooks/workspaceStore/storeFacades';
import { useAccessibleDialog } from '../utils/useAccessibleDialog';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '../utils/useAsyncSubmitLock';
import { downloadTextFile } from '../utils/webFileActions';
import { PrintPreviewModal } from './PrintPreviewModal';
import { ClientCrmHeader } from './client-crm/ClientCrmHeader';
import { ClientsTab } from './client-crm/ClientsTab';
import { CompleteSaleDialog } from './client-crm/CompleteSaleDialog';
import { CrmWorkspace } from './client-crm/CrmWorkspace';
import { ClientFormDialog } from './client-crm/ClientFormDialog';
import { PaymentDialog } from './client-crm/PaymentDialog';
import { ReservationFormDialog } from './client-crm/ReservationFormDialog';
import { WaitlistFormDialog } from './client-crm/WaitlistFormDialog';

import type { CrmBindings, ClientCrmScreenProps } from './client-crm/crmTypes';
import {
  buildActiveBreedings,
  buildAvailableAnimals,
  buildClientMap,
  filterClients,
  filterReservations,
  filterWaitlist,
  nextWaitlistRank as nextWaitlistRankOf,
} from './client-crm/crmSelectors';

interface RemovedProps {
  activeData: ActiveSpeciesData;
  settings: WorkspaceSettings;
  onBackToHub: () => void;
  onOpenAnimal: (animalId: string) => void;
  onOpenReports: () => void;
  onSaveClient: (
    draft: Omit<ClientContact, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<string | null>;
  onDeleteClient: (id: string) => Promise<void> | void;
  onSaveWaitlistEntry: (
    draft: Omit<WaitlistEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<string | null>;
  onDeleteWaitlistEntry: (id: string) => Promise<void> | void;
  onSaveReservation: (
    draft: Omit<AnimalReservation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<string | null>;
  onDeleteReservation: (id: string) => Promise<void> | void;
  onCompleteReservationSale: (params: {
    reservationId: string;
    completedDateIso?: string;
    markAnimalSold?: boolean;
    recordLedgerIncome?: boolean;
  }) => Promise<boolean>;
  onCreateReminderTask: (speciesName: string, reminder: CrmFollowUpReminder) => Promise<boolean>;
}

type CrmTab = 'reservations' | 'waitlist' | 'clients';
type ReservationFilter = 'all' | 'active' | 'pending_deposit' | 'paid_ready' | 'completed' | 'cancelled';
type WaitlistFilter = 'all' | 'active_matched' | 'deposited' | 'fulfilled' | 'paused_cancelled';

interface ClientFormDraft {
  id?: string;
  fullName: string;
  ranchOrHerdName: string;
  email: string;
  phone: string;
  preferredContact: PreferredContactMethod;
  clientKind: ClientKind;
  cityState: string;
  shippingAddress: string;
  tagsText: string;
  notes: string;
}

interface WaitlistFormDraft {
  id?: string;
  clientId: string;
  clientName: string;
  priorityRank: string;
  status: WaitlistStatus;
  intent: WaitlistIntent;
  desiredBreed: string;
  desiredVariety: string;
  preferredSex: 'Any' | 'Male' | 'Female';
  preferredBreedingId: string;
  requestedByDateIso: string;
  inquiryDateIso: string;
  followUpDateIso: string;
  lastContactedDateIso: string;
  maxBudget: string;
  notes: string;
}

interface ReservationFormDraft {
  id?: string;
  agreementNumber: string;
  clientId: string;
  clientName: string;
  waitlistEntryId: string;
  animalId: string;
  breedingId: string;
  pickOrder: string;
  itemLabel: string;
  status: ReservationStatus;
  reservedDateIso: string;
  holdExpiresDateIso: string;
  totalPrice: string;
  depositRequired: string;
  depositPaid: string;
  depositDueDateIso: string;
  depositPaidDateIso: string;
  pickupScheduledDateIso: string;
  balanceReminderDateIso: string;
  paymentMethod: string;
  termsSummary: string;
  healthGuaranteeNotes: string;
  notes: string;
}

function centsToInputString(cents: number | undefined): string {
  if (!cents || !Number.isFinite(cents) || cents <= 0) return '';
  return (cents / 100).toFixed(2);
}

function parseInputToCents(raw: string): number {
  const clean = raw.replace(/[^0-9.-]/g, '').trim();
  if (!clean) return 0;
  const num = Number(clean);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

function buildEmptyClientDraft(): ClientFormDraft {
  return {
    fullName: '',
    ranchOrHerdName: '',
    email: '',
    phone: '',
    preferredContact: 'sms',
    clientKind: 'pet_buyer',
    cityState: '',
    shippingAddress: '',
    tagsText: '',
    notes: '',
  };
}

export function ClientCrmScreen({
  activeData,
  settings,
  onBackToHub,
  onOpenAnimal,
  onOpenReports,
  onSaveClient,
  onDeleteClient,
  onSaveWaitlistEntry,
  onDeleteWaitlistEntry,
  onSaveReservation,
  onDeleteReservation,
  onCompleteReservationSale,
  onCreateReminderTask,
}: ClientCrmScreenProps) {
  const {
    speciesProfile,
    animals,
    breedings,
    careLogs,
    herdById,
    clientContacts,
    waitlistEntries,
    animalReservations,
  } = activeData;
  const speciesName = speciesProfile.name;
  const currencyCode = normalizeCurrencyCode(settings.currencyCode, 'USD');
  const todayIso = todayDateIso();

  const [activeTab, setActiveTab] = useState<CrmTab>('reservations');
  const [searchQuery, setSearchQuery] = useState('');
  const [reservationFilter, setReservationFilter] = useState<ReservationFilter>('all');
  const [waitlistFilter, setWaitlistFilter] = useState<WaitlistFilter>('all');
  const [clientKindFilter, setClientKindFilter] = useState<'all' | ClientKind>('all');
  const [expandedMatchWaitlistId, setExpandedMatchWaitlistId] = useState<string | null>(null);
  const [pendingDeleteKey, setPendingDeleteKey] = useState<string | null>(null);

  // Modal state
  const [clientDraft, setClientDraft] = useState<ClientFormDraft | null>(null);
  const [waitlistDraft, setWaitlistDraft] = useState<WaitlistFormDraft | null>(null);
  const [reservationDraft, setReservationDraft] = useState<ReservationFormDraft | null>(null);
  const [paymentModalRes, setPaymentModalRes] = useState<AnimalReservation | null>(null);
  const [paymentAmountInput, setPaymentAmountInput] = useState('');
  const [paymentDateInput, setPaymentDateInput] = useState(todayIso);
  const [paymentMethodInput, setPaymentMethodInput] = useState('');

  const [completeSaleRes, setCompleteSaleRes] = useState<AnimalReservation | null>(null);
  const [completeSaleDate, setCompleteSaleDate] = useState(todayIso);
  const [completeMarkAnimalSold, setCompleteMarkAnimalSold] = useState(true);
  const [completeRecordLedger, setCompleteRecordLedger] = useState(true);

  const [printAgreementRes, setPrintAgreementRes] = useState<AnimalReservation | null>(null);

  // Submit & action locks
  const clientSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const waitlistSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const reservationSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const paymentSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const completeSaleSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const reminderActionLock = useAsyncKeyedLock();
  const quickActionLock = useAsyncKeyedLock();

  // Accessible dialogs
  const clientDialogRef = useAccessibleDialog({
    isOpen: Boolean(clientDraft),
    onClose: () => {
      if (!clientSubmitLock.isSubmitting) setClientDraft(null);
    },
  });
  const waitlistDialogRef = useAccessibleDialog({
    isOpen: Boolean(waitlistDraft),
    onClose: () => {
      if (!waitlistSubmitLock.isSubmitting) setWaitlistDraft(null);
    },
  });
  const reservationDialogRef = useAccessibleDialog({
    isOpen: Boolean(reservationDraft),
    onClose: () => {
      if (!reservationSubmitLock.isSubmitting) setReservationDraft(null);
    },
  });
  const paymentDialogRef = useAccessibleDialog({
    isOpen: Boolean(paymentModalRes),
    onClose: () => {
      if (!paymentSubmitLock.isSubmitting) setPaymentModalRes(null);
    },
  });
  const completeSaleDialogRef = useAccessibleDialog({
    isOpen: Boolean(completeSaleRes),
    onClose: () => {
      if (!completeSaleSubmitLock.isSubmitting) setCompleteSaleRes(null);
    },
  });

  const clientById = useMemo(() => buildClientMap(clientContacts), [clientContacts]);

  const crmSummary = useMemo(
    () =>
      evaluateCrmFollowUpReminders({
        clients: clientContacts,
        waitlistEntries,
        reservations: animalReservations,
        currencyCode,
        todayIso,
      }),
    [clientContacts, waitlistEntries, animalReservations, currencyCode, todayIso]
  );

  const availableAnimals = useMemo(() => buildAvailableAnimals(animals), [animals]);

  const activeBreedings = useMemo(() => buildActiveBreedings(breedings), [breedings]);

  const queryLower = searchQuery.trim().toLowerCase();

  const filteredReservations = useMemo(() => filterReservations(animalReservations, reservationFilter, queryLower, clientById), [animalReservations, reservationFilter, queryLower, clientById]);

  const filteredWaitlist = useMemo(() => filterWaitlist(waitlistEntries, waitlistFilter, queryLower, clientById), [waitlistEntries, waitlistFilter, queryLower, clientById]);

  const filteredClients = useMemo(() => filterClients(clientContacts, clientKindFilter, queryLower), [clientContacts, clientKindFilter, queryLower]);

  const nextWaitlistRank = useMemo(() => nextWaitlistRankOf(waitlistEntries), [waitlistEntries]);

  const openNewClientModal = () => {
    setClientDraft(buildEmptyClientDraft());
  };

  const openEditClientModal = (c: ClientContact) => {
    setClientDraft({
      id: c.id,
      fullName: c.fullName,
      ranchOrHerdName: c.ranchOrHerdName,
      email: c.email,
      phone: c.phone,
      preferredContact: c.preferredContact,
      clientKind: c.clientKind,
      cityState: c.cityState,
      shippingAddress: c.shippingAddress,
      tagsText: (c.tags ?? []).join(', '),
      notes: c.notes,
    });
  };

  const openNewWaitlistModal = (prefillClient?: ClientContact) => {
    setWaitlistDraft({
      clientId: prefillClient?.id || '',
      clientName: prefillClient?.fullName || '',
      priorityRank: nextWaitlistRank,
      status: 'Active',
      intent: prefillClient?.clientKind === 'show_breeder'
        ? 'Show / Breeding'
        : prefillClient?.clientKind === 'youth_4h_ffa'
          ? '4-H / FFA Youth'
          : prefillClient?.clientKind === 'commercial_meat'
            ? 'Meat / Commercial'
            : 'Pet / Companion',
      desiredBreed: '',
      desiredVariety: '',
      preferredSex: 'Any',
      preferredBreedingId: '',
      requestedByDateIso: '',
      inquiryDateIso: todayIso,
      followUpDateIso: '',
      lastContactedDateIso: todayIso,
      maxBudget: '',
      notes: '',
    });
  };

  const openEditWaitlistModal = (w: WaitlistEntry) => {
    setWaitlistDraft({
      id: w.id,
      clientId: w.clientId,
      clientName: w.clientName,
      priorityRank: String(w.priorityRank || 1),
      status: w.status,
      intent: w.intent,
      desiredBreed: w.desiredBreed,
      desiredVariety: w.desiredVariety,
      preferredSex: w.preferredSex,
      preferredBreedingId: w.preferredBreedingId || '',
      requestedByDateIso: w.requestedByDateIso,
      inquiryDateIso: w.inquiryDateIso,
      followUpDateIso: w.followUpDateIso,
      lastContactedDateIso: w.lastContactedDateIso,
      maxBudget: centsToInputString(w.maxBudgetCents),
      notes: w.notes,
    });
  };

  const openNewReservationModal = (opts?: {
    client?: ClientContact;
    waitlistEntry?: WaitlistEntry;
    matchCandidate?: WaitlistMatchCandidate;
  }) => {
    const clientId = opts?.client?.id || opts?.waitlistEntry?.clientId || '';
    const clientName =
      opts?.client?.fullName ||
      opts?.waitlistEntry?.clientName ||
      (clientId ? clientById.get(clientId)?.fullName || '' : '');
    const animalId = opts?.matchCandidate?.kind === 'animal' ? opts.matchCandidate.id : '';
    const breedingId =
      opts?.matchCandidate?.kind === 'breeding'
        ? opts.matchCandidate.id
        : opts?.waitlistEntry?.preferredBreedingId || '';
    const linkedAnimal = animalId ? herdById.get(animalId) : undefined;
    const itemLabel = opts?.matchCandidate
      ? opts.matchCandidate.label
      : linkedAnimal
        ? `${linkedAnimal.name}${linkedAnimal.tattoo ? ` (#${linkedAnimal.tattoo})` : ''}`
        : opts?.waitlistEntry
          ? [
              opts.waitlistEntry.desiredBreed,
              opts.waitlistEntry.desiredVariety,
              opts.waitlistEntry.preferredSex !== 'Any' ? opts.waitlistEntry.preferredSex : '',
              'Pick',
            ]
              .filter(Boolean)
              .join(' ')
          : '';

    setReservationDraft({
      agreementNumber: buildSuggestedAgreementNumber(animalReservations),
      clientId,
      clientName,
      waitlistEntryId: opts?.waitlistEntry?.id || '',
      animalId,
      breedingId,
      pickOrder: '',
      itemLabel,
      status: 'Pending Deposit',
      reservedDateIso: todayIso,
      holdExpiresDateIso: '',
      totalPrice: opts?.waitlistEntry?.maxBudgetCents
        ? centsToInputString(opts.waitlistEntry.maxBudgetCents)
        : '',
      depositRequired: '',
      depositPaid: '',
      depositDueDateIso: '',
      depositPaidDateIso: '',
      pickupScheduledDateIso: '',
      balanceReminderDateIso: '',
      paymentMethod: '',
      termsSummary: '',
      healthGuaranteeNotes: '',
      notes: opts?.waitlistEntry?.notes || '',
    });
  };

  const openEditReservationModal = (r: AnimalReservation) => {
    setReservationDraft({
      id: r.id,
      agreementNumber: r.agreementNumber,
      clientId: r.clientId,
      clientName: r.clientName,
      waitlistEntryId: r.waitlistEntryId || '',
      animalId: r.animalId || '',
      breedingId: r.breedingId || '',
      pickOrder: r.pickOrder ? String(r.pickOrder) : '',
      itemLabel: r.itemLabel,
      status: r.status,
      reservedDateIso: r.reservedDateIso,
      holdExpiresDateIso: r.holdExpiresDateIso,
      totalPrice: centsToInputString(r.totalPriceCents),
      depositRequired: centsToInputString(r.depositRequiredCents),
      depositPaid: centsToInputString(r.depositPaidCents),
      depositDueDateIso: r.depositDueDateIso,
      depositPaidDateIso: r.depositPaidDateIso,
      pickupScheduledDateIso: r.pickupScheduledDateIso,
      balanceReminderDateIso: r.balanceReminderDateIso,
      paymentMethod: r.paymentMethod,
      termsSummary: r.termsSummary,
      healthGuaranteeNotes: r.healthGuaranteeNotes,
      notes: r.notes,
    });
  };

  const handleSaveClientForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!clientDraft) return;
    await clientSubmitLock.runLocked(async () => {
      const tags = clientDraft.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const savedId = await onSaveClient({
        id: clientDraft.id,
        species: speciesName,
        fullName: clientDraft.fullName,
        ranchOrHerdName: clientDraft.ranchOrHerdName,
        email: clientDraft.email,
        phone: clientDraft.phone,
        preferredContact: clientDraft.preferredContact,
        clientKind: clientDraft.clientKind,
        cityState: clientDraft.cityState,
        shippingAddress: clientDraft.shippingAddress,
        tags,
        notes: clientDraft.notes,
      });
      if (savedId) {
        setClientDraft(null);
      }
    });
  };

  const handleSaveWaitlistForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!waitlistDraft) return;
    await waitlistSubmitLock.runLocked(async () => {
      const maxBudgetCents = parseInputToCents(waitlistDraft.maxBudget);
      const savedId = await onSaveWaitlistEntry({
        id: waitlistDraft.id,
        species: speciesName,
        clientId: waitlistDraft.clientId,
        clientName: waitlistDraft.clientName,
        priorityRank: Math.max(1, Math.round(Number(waitlistDraft.priorityRank) || 1)),
        status: waitlistDraft.status,
        intent: waitlistDraft.intent,
        desiredBreed: waitlistDraft.desiredBreed,
        desiredVariety: waitlistDraft.desiredVariety,
        preferredSex: waitlistDraft.preferredSex,
        preferredBreedingId: waitlistDraft.preferredBreedingId || undefined,
        requestedByDateIso: waitlistDraft.requestedByDateIso,
        inquiryDateIso: waitlistDraft.inquiryDateIso || todayIso,
        followUpDateIso: waitlistDraft.followUpDateIso,
        lastContactedDateIso: waitlistDraft.lastContactedDateIso,
        maxBudgetCents: maxBudgetCents > 0 ? maxBudgetCents : undefined,
        notes: waitlistDraft.notes,
      });
      if (savedId) {
        setWaitlistDraft(null);
      }
    });
  };

  const handleSaveReservationForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!reservationDraft) return;
    await reservationSubmitLock.runLocked(async () => {
      const savedId = await onSaveReservation({
        id: reservationDraft.id,
        species: speciesName,
        agreementNumber: reservationDraft.agreementNumber,
        clientId: reservationDraft.clientId,
        clientName: reservationDraft.clientName,
        waitlistEntryId: reservationDraft.waitlistEntryId || undefined,
        animalId: reservationDraft.animalId || undefined,
        breedingId: reservationDraft.breedingId || undefined,
        pickOrder: reservationDraft.pickOrder
          ? Math.max(1, Math.round(Number(reservationDraft.pickOrder)))
          : undefined,
        itemLabel: reservationDraft.itemLabel,
        status: reservationDraft.status,
        reservedDateIso: reservationDraft.reservedDateIso || todayIso,
        holdExpiresDateIso: reservationDraft.holdExpiresDateIso,
        totalPriceCents: parseInputToCents(reservationDraft.totalPrice),
        depositRequiredCents: parseInputToCents(reservationDraft.depositRequired),
        depositPaidCents: parseInputToCents(reservationDraft.depositPaid),
        depositDueDateIso: reservationDraft.depositDueDateIso,
        depositPaidDateIso: reservationDraft.depositPaidDateIso,
        pickupScheduledDateIso: reservationDraft.pickupScheduledDateIso,
        completedDateIso:
          reservationDraft.status === 'Picked Up / Completed' ? todayIso : '',
        balanceReminderDateIso: reservationDraft.balanceReminderDateIso,
        paymentMethod: reservationDraft.paymentMethod,
        termsSummary: reservationDraft.termsSummary,
        healthGuaranteeNotes: reservationDraft.healthGuaranteeNotes,
        notes: reservationDraft.notes,
      });
      if (savedId) {
        setReservationDraft(null);
      }
    });
  };

  const openRecordPaymentModal = (res: AnimalReservation) => {
    const fin = evaluateReservationFinancials(res);
    const defaultPaymentCents =
      fin.depositRemainingCents > 0
        ? fin.depositRemainingCents
        : fin.balanceRemainingCents > 0
          ? fin.balanceRemainingCents
          : 0;
    setPaymentModalRes(res);
    setPaymentAmountInput(centsToInputString(defaultPaymentCents));
    setPaymentDateInput(todayIso);
    setPaymentMethodInput(res.paymentMethod || '');
  };

  const handleRecordPaymentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!paymentModalRes) return;
    const addCents = parseInputToCents(paymentAmountInput);
    if (addCents <= 0) return;

    await paymentSubmitLock.runLocked(async () => {
      const nextPaidCents = paymentModalRes.depositPaidCents + addCents;
      const fin = evaluateReservationFinancials({
        status: paymentModalRes.status,
        totalPriceCents: paymentModalRes.totalPriceCents,
        depositRequiredCents: paymentModalRes.depositRequiredCents,
        depositPaidCents: nextPaidCents,
      });
      const savedId = await onSaveReservation({
        ...paymentModalRes,
        depositPaidCents: nextPaidCents,
        depositPaidDateIso: paymentDateInput || todayIso,
        paymentMethod: paymentMethodInput.trim() || paymentModalRes.paymentMethod,
        status: fin.suggestedStatus,
      });
      if (savedId) {
        setPaymentModalRes(null);
      }
    });
  };

  const openCompleteSaleModal = (res: AnimalReservation) => {
    setCompleteSaleRes(res);
    setCompleteSaleDate(todayIso);
    setCompleteMarkAnimalSold(Boolean(res.animalId));
    setCompleteRecordLedger(true);
  };

  const handleCompleteSaleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!completeSaleRes) return;
    await completeSaleSubmitLock.runLocked(async () => {
      const ok = await onCompleteReservationSale({
        reservationId: completeSaleRes.id,
        completedDateIso: completeSaleDate || todayIso,
        markAnimalSold: completeMarkAnimalSold,
        recordLedgerIncome: completeRecordLedger,
      });
      if (ok) {
        setCompleteSaleRes(null);
      }
    });
  };

  const handleDeleteWithConfirm = (key: string, onConfirm: () => Promise<void> | void) => {
    if (pendingDeleteKey !== key) {
      setPendingDeleteKey(key);
      return;
    }
    setPendingDeleteKey(null);
    void quickActionLock.runKeyLocked(key, async () => {
      await onConfirm();
    });
  };

  const printAgreementHtml = useMemo(() => {
    if (!printAgreementRes) return '';
    const client = clientById.get(printAgreementRes.clientId) ?? null;
    const animal = printAgreementRes.animalId ? herdById.get(printAgreementRes.animalId) ?? null : null;
    const breeding = printAgreementRes.breedingId
      ? breedings.find((b) => b.id === printAgreementRes.breedingId) ?? null
      : null;
    const sire = animal?.sireId
      ? herdById.get(animal.sireId) ?? null
      : breeding?.sireId
        ? herdById.get(breeding.sireId) ?? null
        : null;
    const dam = animal?.damId
      ? herdById.get(animal.damId) ?? null
      : breeding?.damId
        ? herdById.get(breeding.damId) ?? null
        : null;
    const activeWithdrawal = animal
      ? evaluateAnimalActiveWithdrawal(careLogs, animal.id, { todayIso })
      : null;

    return generateSalesAgreementHtml({
      reservation: printAgreementRes,
      client,
      animal,
      breeding,
      sire,
      dam,
      settings,
      speciesProfile,
      activeWithdrawal,
      generatedDateIso: todayIso,
    });
  }, [printAgreementRes, clientById, herdById, breedings, careLogs, settings, speciesProfile, todayIso]);

  const completeSaleWithdrawal = useMemo(() => {
    if (!completeSaleRes?.animalId) return null;
    const ev = evaluateAnimalActiveWithdrawal(careLogs, completeSaleRes.animalId, { todayIso });
    return ev.isActive ? ev : null;
  }, [completeSaleRes, careLogs, todayIso]);

  const handleExportCsv = () => {
    const slug = speciesName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (activeTab === 'clients') {
      downloadTextFile(
        `${slug}-clients-${todayIso}.csv`,
        formatClientsCsv(filteredClients),
        'text/csv;charset=utf-8'
      );
      return;
    }
    if (activeTab === 'waitlist') {
      downloadTextFile(
        `${slug}-waitlist-${todayIso}.csv`,
        formatWaitlistCsv(filteredWaitlist, currencyCode),
        'text/csv;charset=utf-8'
      );
      return;
    }
    downloadTextFile(
      `${slug}-reservations-${todayIso}.csv`,
      formatReservationsCsv(filteredReservations, currencyCode),
      'text/csv;charset=utf-8'
    );
  };
  const bindings: CrmBindings = {
    activeData,
    settings,
    onBackToHub,
    onOpenAnimal,
    onOpenReports,
    onSaveClient,
    onDeleteClient,
    onSaveWaitlistEntry,
    onDeleteWaitlistEntry,
    onSaveReservation,
    onDeleteReservation,
    onCompleteReservationSale,
    onCreateReminderTask,
    speciesName,
    speciesProfile,
    currencyCode,
    todayIso,
    animals,
    breedings,
    herdById,
    clientContacts,
    waitlistEntries,
    animalReservations,
    clientById,
    crmSummary,
    availableAnimals,
    activeBreedings,
    filteredReservations,
    filteredWaitlist,
    filteredClients,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    reservationFilter,
    setReservationFilter,
    waitlistFilter,
    setWaitlistFilter,
    clientKindFilter,
    setClientKindFilter,
    expandedMatchWaitlistId,
    setExpandedMatchWaitlistId,
    pendingDeleteKey,
    setPendingDeleteKey,
    clientDraft,
    setClientDraft,
    waitlistDraft,
    setWaitlistDraft,
    reservationDraft,
    setReservationDraft,
    paymentModalRes,
    setPaymentModalRes,
    paymentAmountInput,
    setPaymentAmountInput,
    paymentDateInput,
    setPaymentDateInput,
    paymentMethodInput,
    setPaymentMethodInput,
    completeSaleRes,
    setCompleteSaleRes,
    completeSaleDate,
    setCompleteSaleDate,
    completeMarkAnimalSold,
    setCompleteMarkAnimalSold,
    completeRecordLedger,
    setCompleteRecordLedger,
    printAgreementRes,
    setPrintAgreementRes,
    printAgreementHtml,
    completeSaleWithdrawal,
    clientSubmitLock,
    waitlistSubmitLock,
    reservationSubmitLock,
    paymentSubmitLock,
    completeSaleSubmitLock,
    reminderActionLock,
    quickActionLock,
    clientDialogRef,
    waitlistDialogRef,
    reservationDialogRef,
    paymentDialogRef,
    completeSaleDialogRef,
    openNewClientModal,
    openEditClientModal,
    openNewWaitlistModal,
    openEditWaitlistModal,
    openNewReservationModal,
    openEditReservationModal,
    handleSaveClientForm,
    handleSaveWaitlistForm,
    handleSaveReservationForm,
    openRecordPaymentModal,
    handleRecordPaymentSubmit,
    openCompleteSaleModal,
    handleCompleteSaleSubmit,
    handleDeleteWithConfirm,
    handleExportCsv,
  };

  return (
    <div className="space-y-5">
      <ClientCrmHeader bindings={bindings} />
      <CrmWorkspace bindings={bindings} />
      <ClientFormDialog bindings={bindings} />
      <WaitlistFormDialog bindings={bindings} />
      <ReservationFormDialog bindings={bindings} />
      <PaymentDialog bindings={bindings} />
      <CompleteSaleDialog bindings={bindings} />
      {/* SALES AGREEMENT PRINT PREVIEW MODAL */}
      {printAgreementRes && (
        <PrintPreviewModal
          title={`Sales Agreement — ${printAgreementRes.agreementNumber || printAgreementRes.clientName}`}
          filename={`${(printAgreementRes.agreementNumber || 'sales-agreement').toLowerCase()}.htm`}
          htmlContent={printAgreementHtml}
          onClose={() => setPrintAgreementRes(null)}
        />
      )}
    </div>
  );
}
