// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The animal editor's photo strip and its save-failure arms. `animalEditor.deep.render.test.tsx`
 * covers the status transitions, the guards and the cross-tab conflict; this suite covers what that
 * one leaves dark: the optimizer batch (staged photos, the over-size and over-count reports, and a
 * decode failure), the variety preset the modal applies to the genotype, the medication-withdrawal
 * confirmation, and both ways a save can fail without losing the typed entries — a thrown error and
 * the `null` the store returns when browser storage is full.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import { AnimalEditorSexAndStatusFields } from '../herd/AnimalEditorSections';
import type { Animal, CareLog, WorkspaceSnapshot } from '../../domain/models';
import { addDaysIso, todayDateIso } from '../../domain/models';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import type { OptimizedImagePayload } from '../../domain/imageOptimizationSpec';
import { getSpeciesVarietyPresets } from '../../domain/geneticsEngine';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
  buildAnimalEditorFormState,
  getAnimalEditorSavedFields,
} from '../animalEditor/useAnimalEditorForm';

// Every icon in the editor is decorative; the cases assert text, roles and labels, never the SVG
// artwork. A null component keeps the same DOM hooks without building icon trees on each render.
vi.mock('lucide-react', () => {
  const Icon = () => null;
  const names = [
    'Activity', 'AlertCircle', 'AlertTriangle', 'Archive', 'ArchiveRestore', 'ArrowDown',
    'ArrowDownUp', 'ArrowLeft', 'ArrowLeftRight', 'ArrowRight', 'ArrowRightLeft', 'ArrowUp',
    'ArrowUpRight', 'ArrowUpToLine', 'Award', 'Baby', 'BarChart3', 'Bell', 'BellRing', 'Bold',
    'BookOpen', 'Bug', 'Building2', 'Calculator', 'Calendar', 'CalendarCheck', 'CalendarClock',
    'CalendarDays', 'CalendarPlus', 'Camera', 'Car', 'Check', 'CheckCircle2', 'CheckSquare',
    'ChevronDown', 'ChevronLeft', 'ChevronRight', 'ChevronUp', 'Circle', 'ClipboardCheck',
    'ClipboardList', 'Clock', 'Cloud', 'CloudOff', 'CloudSun', 'Code2', 'Columns2', 'Compass',
    'Copy', 'CornerDownLeft', 'Cpu', 'Database', 'Dna', 'DollarSign', 'Download', 'Edit3',
    'ExternalLink', 'Eye', 'EyeOff', 'FileArchive', 'FileBarChart2', 'FileCode2', 'FileDown',
    'FileJson2', 'FilePlus2', 'FileSpreadsheet', 'FileText', 'FileUp', 'Flag', 'FolderInput',
    'FolderOpen', 'FolderSearch', 'FolderSync', 'FolderUp', 'GanttChart', 'Gavel', 'GitBranch',
    'GitFork', 'Globe', 'GraduationCap', 'GripVertical', 'HardDrive', 'Hash', 'Heading2', 'Heart',
    'HeartPulse', 'HelpCircle', 'Home', 'Image', 'ImageOff', 'Images', 'Info', 'Italic',
    'KeyRound', 'Keyboard', 'Layers', 'LayoutGrid', 'Lightbulb', 'Link2', 'List', 'ListChecks',
    'ListFilter', 'ListOrdered', 'Loader2', 'Lock', 'LogOut', 'Mail', 'MapPin', 'Maximize2',
    'Menu', 'Monitor', 'Moon', 'Package', 'Palette', 'PawPrint', 'Pencil', 'Phone', 'Pin', 'Plus',
    'Printer', 'QrCode', 'Radio', 'Receipt', 'RefreshCw', 'RotateCcw', 'Save', 'Scale', 'ScanText',
    'Scissors', 'Search', 'Send', 'Settings', 'Share2', 'ShieldAlert', 'ShieldBan', 'ShieldCheck',
    'SkipForward', 'Sliders', 'SlidersHorizontal', 'Smartphone', 'Smile', 'Sparkles', 'Sprout',
    'Square', 'Star', 'Stethoscope', 'StickyNote', 'Sun', 'Tablet', 'Tag', 'Terminal', 'Trash2',
    'TrendingDown', 'TrendingUp', 'Trophy', 'Undo2', 'Unlock', 'Upload', 'UserPlus', 'Users',
    'Wifi', 'WifiOff', 'Wrench', 'X', 'Zap', 'ZoomIn', 'ZoomOut',
  ];
  return Object.fromEntries(names.map((name) => [name, Icon]));
});

// The optimizer is a module-level port, so the suite swaps it for a fake and never touches a canvas.
const optimizer = vi.hoisted(() => ({ optimizeImageFile: vi.fn() }));

vi.mock('../../app/ports/imageOptimizer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/imageOptimizer')>();
  return {
    ...actual,
    detectCurrentDeviceTierForPhotos: () => 5,
    getImageOptimizerPort: () => ({ optimizeImageFile: optimizer.optimizeImageFile }),
  };
});

// The genetics block is gated by the module-hider store, which ships it off; this suite drives the
// preset it owns.
vi.mock('../../app/moduleHiderIds', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/moduleHiderIds')>();
  return { ...actual, isModulePanelOn: () => true };
});

const TS = '2026-01-15T12:00:00.000Z';
const speciesProfile = makeSpeciesProfile('Rabbit');

const doe = makeAnimal('a-doe', {
  name: 'Willow',
  sex: 'Female',
  tattoo: 'WILLOW',
  breed: 'New Zealand',
  variety: 'Red',
  cageLocation: 'R-2',
  status: 'Active',
});

const deworming: CareLog = {
  id: 'log-deworming',
  species: 'Rabbit',
  animalId: 'a-doe',
  dateIso: todayDateIso(),
  type: 'Health / Vet',
  title: 'Deworming',
  medicationName: 'Ivermectin',
  weightGrams: 1600,
  withdrawalDays: 10,
  withdrawalClearDateIso: addDaysIso(todayDateIso(), 10),
  showLegEarned: false,
  notes: '',
  createdAt: TS,
  updatedAt: TS,
};

function optimizedPhoto(name: string): OptimizedImagePayload {
  return {
    originalFileName: name,
    mimeType: 'image/webp',
    width: 640,
    height: 480,
    originalBytes: 400_000,
    storedBytes: 120_000,
    savingsPercent: 70,
    thumbnailDataUrl: 'data:image/webp;base64,thumb',
    dataUrl: 'data:image/webp;base64,full',
  };
}

type SaveBehaviour =
  | { kind: 'ok' }
  | { kind: 'throws'; error: Error }
  | { kind: 'null' };

function renderEditor(options: {
  animal?: Animal | null;
  careLogs?: CareLog[];
  save?: SaveBehaviour;
  onRememberWeightUnit?: (unit: string) => void | Promise<void>;
  onOpenRecoveryBackups?: () => void;
  preferredUnit?: 'lbs_oz' | 'lbs_oz_hash' | 'lbs' | 'grams' | 'kg';
  workspaceRestoreAtIso?: string;
} = {}) {
  const onSave = vi.fn(async (_draft: AnimalSaveDraft, _pendingPhotos?: OptimizedImagePayload[]) => {
    const behaviour = options.save ?? { kind: 'ok' };
    if (behaviour.kind === 'throws') throw behaviour.error;
    if (behaviour.kind === 'null') return null;
    return options.animal?.id ?? 'a-new';
  });
  const onClose = vi.fn();
  const view = render(
    <AnimalEditorModal
      initialAnimal={options.animal ?? null}
      workspaceRestoreAtIso={options.workspaceRestoreAtIso}
      speciesProfile={speciesProfile}
      speciesAnimals={[doe]}
      speciesCages={[]}
      animalCareLogs={options.careLogs ?? []}
      preferredUnit={options.preferredUnit ?? 'lbs_oz'}
      currencyCode="USD"
      defaultBreederName="Breeder"
      defaultOwnerName="Owner"
      onSave={onSave}
      onRememberWeightUnit={options.onRememberWeightUnit}
      onOpenRecoveryBackups={options.onOpenRecoveryBackups}
      onDelete={vi.fn(async () => undefined)}
      onClose={onClose}
    />
  );
  return { onSave, onClose, view };
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
  optimizer.optimizeImageFile.mockReset();
});

/** A blank breed and variety/color save in one press, with the blanks unchanged. */
async function saveSkeleton(onSave: ReturnType<typeof renderEditor>['onSave']) {
  fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
  await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  expect(onSave.mock.calls[0]?.[0]).toMatchObject({ breed: '', variety: '' });
}

function photoInput(view: ReturnType<typeof render>): HTMLInputElement {
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error('the photo input did not render');
  return input;
}

function fileOf(name: string, bytes: number): File {
  const file = new File(['photo'], name, { type: 'image/jpeg' });
  Object.defineProperty(file, 'size', { value: bytes });
  return file;
}

/**
 * Pick files the way a real browser does: the input's FileList is live, so clearing
 * `input.value = ''` after the change event empties it while the optimizer is still running.
 */
function chooseLiveFiles(input: HTMLInputElement, files: File[]) {
  Object.defineProperty(input, 'files', {
    configurable: true,
    get: () => files,
  });
  const valueDescriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  Object.defineProperty(input, 'value', {
    configurable: true,
    get: () => '',
    set: (next: string) => {
      files.length = 0;
      valueDescriptor?.set?.call(input, next);
    },
  });
  fireEvent.change(input);
}

describe('AnimalEditorModal permanent delete', () => {
  function renderDeleteProbe(onDelete: () => Promise<boolean>, read: () => Animal[]) {
    const onClose = vi.fn();
    render(
      <AnimalEditorModal
        initialAnimal={doe}
        speciesProfile={speciesProfile}
        speciesAnimals={[doe]}
        speciesCages={[]}
        preferredUnit="lbs_oz"
        currencyCode="USD"
        defaultBreederName="Breeder"
        defaultOwnerName="Owner"
        onSave={vi.fn(async () => doe.id)}
        onDelete={onDelete}
        deleteSnapshot={() =>
          ({
            animals: read(),
            breedings: [{ id: 'br-1', sireId: doe.id, damId: 'other' }],
            careLogs: [{ id: 'cl-1', animalId: doe.id }],
            shows: [],
            animalPhotos: [{ id: 'ph-1', animalId: doe.id }],
            ledgerEntries: [{ id: 'le-1', linkedAnimalId: doe.id }],
          }) as unknown as WorkspaceSnapshot
        }
        onClose={onClose}
      />
    );
    return { onClose };
  }

  async function tapDeleteTwice() {
    fireEvent.click(screen.getByRole('button', { name: 'Delete Animal' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete its details' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete its details' }));
  }

  it('names the animal, what changed with it and where the backup is', async () => {
    const animals: Animal[] = [doe];
    renderDeleteProbe(async () => true, () => animals);

    await tapDeleteTwice();

    await waitFor(() => expect(screen.getByRole('status')).toBeTruthy());
    const text = screen.getByRole('status').textContent ?? '';
    expect(text).toContain(`${doe.name} moved to Deleted.`);
    expect(text).not.toMatch(/gone for good|permanent/i);
    expect(text).toContain('1 breeding record');
    expect(text).toContain('1 photo');
    expect(text).toContain('1 expense record');
    expect(text).toContain('1 care log');
    expect(text).toContain('Backups: Hub → System Backup.');
  });

  it('says the delete did not finish while the animal is still a full record', async () => {
    const animals: Animal[] = [doe];
    renderDeleteProbe(async () => false, () => animals);

    await tapDeleteTwice();

    await waitFor(() => expect(screen.getByRole('status')).toBeTruthy());
    expect(screen.getByRole('status').textContent).toContain('The delete did not finish.');
  });
});

describe('AnimalEditorModal accessible names (SR-1 to SR-4)', () => {
  it('names the weight unit options with full words while keeping the visible short labels (SR-1)', () => {
    renderEditor();
    const select = screen.getByLabelText('Weight unit');
    const grams = within(select).getByRole('option', { name: 'Grams (Metric)' });
    const kilograms = within(select).getByRole('option', { name: 'Kilograms (Metric)' });
    expect(grams.textContent).toBe('g');
    expect(kilograms.textContent).toBe('kg');
  });

  it('names each birth date field once and the picker button Choose a birth date (SR-2)', () => {
    renderEditor({ animal: { ...doe, birthDateIso: '2025-01-02' } });
    const month = screen.getByLabelText('Birth month') as HTMLInputElement;
    const day = screen.getByLabelText('Birth day') as HTMLInputElement;
    const year = screen.getByLabelText('Birth year') as HTMLInputElement;
    const picker = screen.getByRole('button', { name: 'Choose a birth date' });
    expect([month.value, day.value, year.value]).toEqual(['01', '02', '2025']);
    expect(screen.queryByRole('spinbutton', { name: /Month Month|Day Day|Year Year/ })).toBeNull();
    expect(picker).toBeTruthy();
  });

  it('uses one verb for the Add dialog and says what the submit saves (SR-3)', () => {
    renderEditor();
    expect(screen.getByRole('dialog', { name: 'Add Rabbit' })).toBeTruthy();
    const submit = screen.getByRole('button', { name: 'Save Rabbit' });
    expect(submit.textContent).toContain('Save Rabbit');
  });

  it('labels the rabbit identifier Ear Number with an Ear Number placeholder', () => {
    renderEditor();
    const earNumber = screen.getByLabelText('Ear Number') as HTMLInputElement;
    expect(earNumber.placeholder).toBe('Ear Number, e.g. NZR-301');
  });

  it('shows the chosen sex and ownership buttons with the active fill class', () => {
    renderEditor();
    const doe = screen.getByRole('button', { name: 'Doe' });
    expect(doe.getAttribute('aria-pressed')).toBe('true');
    expect(doe.className).toContain('bg-[var(--workspace-accent-fill)]');
    expect(doe.className).not.toContain('[object Object]');
    const owned = screen.getByRole('button', { name: 'Owned' });
    expect(owned.getAttribute('aria-pressed')).toBe('true');
    expect(owned.className).toContain('bg-[var(--workspace-accent-fill)]');
    expect(owned.className).not.toContain('[object Object]');
  });

  it('names the weight field in plain words for both pound-ounce units (SR-4)', () => {
    for (const preferredUnit of ['lbs_oz_hash', 'lbs_oz'] as const) {
      renderEditor({ preferredUnit });
      expect(screen.getByLabelText('Weight')).toBeTruthy();
      cleanup();
    }
  });
});

describe('AnimalEditorModal weight unit', () => {
  it('WEIGHT-UNITS-ENTRY-1: accepts # on a phone keyboard and shows examples for the active unit', async () => {
    const { onSave } = renderEditor();
    const input = screen.getByLabelText('Weight') as HTMLInputElement;
    expect(input.type).toBe('text');
    expect(input.getAttribute('inputmode')).toBe('decimal');
    expect(input.placeholder).toMatch(/10#5/);
    expect(input.placeholder).toMatch(/10\.5/);
    expect(input.placeholder).not.toContain('/');

    fireEvent.change(screen.getByLabelText(/Animal Name/), { target: { value: 'Hash Doe' } });
    fireEvent.change(input, { target: { value: '10#8' } });
    await saveSkeleton(onSave);
    expect(onSave.mock.calls[0][0].weightGrams).toBe(4763);
  });

  // Hints must stay slash-free: a dot is decimal, 10#5 means 10 lb 5 oz.
  it('reads 10.5 as decimal pounds in both pound-ounce units', async () => {
    const { onSave } = renderEditor({ preferredUnit: 'lbs_oz' });
    fireEvent.change(screen.getByLabelText(/Animal Name/), { target: { value: 'Dot Doe' } });
    fireEvent.change(screen.getByLabelText('Weight'), {
      target: { value: '10.5' },
    });
    await saveSkeleton(onSave);
    expect(onSave.mock.calls[0][0].weightGrams).toBe(4763);
    cleanup();

    const second = renderEditor({ preferredUnit: 'lbs_oz_hash' });
    const hashInput = screen.getByLabelText('Weight') as HTMLInputElement;
    expect(hashInput.placeholder).toMatch(/10#5/);
    expect(hashInput.placeholder).not.toContain('/');
    fireEvent.change(screen.getByLabelText(/Animal Name/), { target: { value: 'Hash Dot Doe' } });
    fireEvent.change(hashInput, { target: { value: '10.5' } });
    await saveSkeleton(second.onSave);
    expect(second.onSave.mock.calls[0][0].weightGrams).toBe(4763);
  });

  it('reads compound 4 lb 8 oz and saves 2,041 g', async () => {
    const { onSave } = renderEditor({ preferredUnit: 'lbs_oz' });
    fireEvent.change(screen.getByLabelText(/Animal Name/), { target: { value: 'Compound Doe' } });
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '4 lb 8 oz' } });
    await saveSkeleton(onSave);
    expect(onSave.mock.calls[0][0].weightGrams).toBe(2041);
  });

  it('WEIGHT-UNITS-ENTRY-1: reads a bare number in grams and shows the grams example', async () => {
    const { onSave } = renderEditor({ preferredUnit: 'grams' });
    const input = screen.getByLabelText('Weight') as HTMLInputElement;
    expect(input.getAttribute('inputmode')).toBe('decimal');
    expect(input.placeholder).toMatch(/450/);
    fireEvent.change(screen.getByLabelText(/Animal Name/), { target: { value: 'Gram Doe' } });
    fireEvent.change(input, { target: { value: '450' } });
    await saveSkeleton(onSave);
    expect(onSave.mock.calls[0][0].weightGrams).toBe(450);
  });

  it('WEIGHT-UNITS-ENTRY-1: refuses ounces 16 or more with a plain inline message', async () => {
    const { onSave } = renderEditor({ preferredUnit: 'lbs_oz' });
    fireEvent.change(screen.getByLabelText(/Animal Name/), { target: { value: 'Bad Ounce Doe' } });
    fireEvent.change(screen.getByLabelText('Weight'), {
      target: { value: '10#20' },
    });
    expect(screen.getByText(/15 or less/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() => expect(onSave).not.toHaveBeenCalled());
  });

  it('puts the caret on Weight and announces its refusal once with a linked message', async () => {
    const { onSave } = renderEditor({ preferredUnit: 'lbs_oz' });
    const name = screen.getByLabelText(/Animal Name/);
    await waitFor(() => expect(document.activeElement).toBe(name));
    fireEvent.change(screen.getByLabelText(/Animal Name/), { target: { value: 'Bad Ounce Doe' } });
    const weight = screen.getByLabelText('Weight') as HTMLInputElement;
    fireEvent.change(weight, { target: { value: '10#20' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(onSave).not.toHaveBeenCalled());
    expect(document.activeElement).toBe(weight);
    const alerts = screen.getAllByRole('alert');
    expect(alerts).toHaveLength(1);
    expect(alerts[0].textContent).toBe('Ounces must be 15 or less. Use 11#4.');
    expect(weight.getAttribute('aria-invalid')).toBe('true');
    expect(alerts[0].id).toBeTruthy();
    expect(weight.placeholder).toContain('10#5');
    const describedBy = (weight.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
    expect(describedBy).toContain(alerts[0].id);
  });

  it('saves the weight in the unit the keeper picks', async () => {
    const { onSave } = renderEditor();
    fireEvent.change(screen.getByLabelText(/Animal Name/), { target: { value: 'Unit Doe' } });
    // The unit is chosen before the number, so the typed 2 is two kilograms, not two pounds.
    fireEvent.change(screen.getByLabelText('Weight unit'), { target: { value: 'kg' } });
    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2' } });
    await saveSkeleton(onSave);
    expect(onSave.mock.calls[0][0].weightGrams).toBe(2000);
  });

  it('keeps the weight when the unit changes after the number is typed', async () => {
    const { onSave } = renderEditor();
    fireEvent.change(screen.getByLabelText(/Animal Name/), { target: { value: 'Unit Doe' } });
    fireEvent.change(screen.getByLabelText('Weight'), {
      target: { value: '2' },
    });
    fireEvent.change(screen.getByLabelText('Weight unit'), { target: { value: 'kg' } });
    await saveSkeleton(onSave);
    // Two pounds is about 907 g, and the field now reads it in kilograms.
    expect(onSave.mock.calls[0][0].weightGrams).toBeGreaterThan(900);
    expect(onSave.mock.calls[0][0].weightGrams).toBeLessThan(915);
  });

  it('remembers the unit the keeper picked as the species default', async () => {
    const onRememberWeightUnit = vi.fn();
    const { onSave } = renderEditor({ onRememberWeightUnit });
    fireEvent.change(screen.getByLabelText(/Animal Name/), { target: { value: 'Unit Doe' } });
    fireEvent.change(screen.getByLabelText('Weight unit'), { target: { value: 'kg' } });
    await saveSkeleton(onSave);
    await waitFor(() => expect(onRememberWeightUnit).toHaveBeenCalledWith('kg'));
  });

  it('leaves the species default alone when the keeper keeps it', async () => {
    const onRememberWeightUnit = vi.fn();
    const { onSave } = renderEditor({ onRememberWeightUnit });
    fireEvent.change(screen.getByLabelText(/Animal Name/), { target: { value: 'Unit Doe' } });
    await saveSkeleton(onSave);
    expect(onRememberWeightUnit).not.toHaveBeenCalled();
  });
});

describe('AnimalEditorModal breed picker', () => {
  it('saves a custom breed typed into the Breed field', async () => {
    const { onSave } = renderEditor();
    fireEvent.change(screen.getByLabelText(/Animal Name/), { target: { value: 'Custom Kit' } });
    const breed = screen.getByRole('combobox', { name: 'Breed' });
    fireEvent.change(breed, { target: { value: 'Silver Fox Cross' } });
    expect(breed.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].breed).toBe('Silver Fox Cross');
  });
});

describe('AnimalEditorModal draft recovery', () => {
  const DRAFT_KEY = 'pedigree.formDraft.animal-editor:initial|Rabbit|a-doe';

  it('drafts every saved field, guards a new-field change, and restores it later', async () => {
    const { view, onClose } = renderEditor({ animal: doe });

    fireEvent.click(screen.getByRole('button', { name: 'Reference' }));

    await waitFor(() => {
      const stored = JSON.parse(window.localStorage.getItem(DRAFT_KEY) ?? '{}') as {
        data?: { version?: number; fields?: unknown[] };
      };
      expect(stored.data?.version).toBe(2);
      expect(stored.data?.fields).toHaveLength(40);
      expect(stored.data?.fields?.[37]).toBe('Reference');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText(/Close without saving\?/)).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();

    view.unmount();
    const second = renderEditor({ animal: doe });
    expect(await screen.findByText(/Draft restored/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() => expect(second.onSave).toHaveBeenCalledTimes(1));
    expect(second.onSave.mock.calls[0][0].ownershipType).toBe('Reference');
  });

  it('does not apply a draft from before a workspace restore to a restored record', async () => {
    const oldKey =
      'pedigree.formDraft.animal-editor:2026-01-01T00:00:00.000Z|Rabbit|a-doe';
    window.localStorage.setItem(
      oldKey,
      JSON.stringify({ v: 1, at: Date.now(), data: { fields: Array(31).fill('') } })
    );

    renderEditor({ animal: doe, workspaceRestoreAtIso: '2026-02-02T00:00:00.000Z' });

    expect((screen.getByLabelText(/Animal Name/) as HTMLInputElement).value).toBe(doe.name);
    expect(screen.queryByText(/Draft restored/)).toBeNull();
  });

  it('fills new draft fields from the record when restoring a legacy 31-field draft', async () => {
    const record = makeAnimal('a-doe', {
      ...doe,
      rufusLevel: 'High',
      suspectedCarrierOf: ['CVM'],
      confirmedCarrierOf: ['ELB'],
      clearedCarrierOf: [{ trait: 'FGF5', proofType: 'dna_tested' }],
      grandChampionNumber: 'GC-REC',
      ownershipType: 'Reference',
    });
    const initial = buildAnimalEditorFormState({
      initialAnimal: record,
      speciesProfile,
      speciesAnimals: [doe],
      defaultPrefix: '',
      defaultBreederName: 'Breeder',
      defaultOwnerName: 'Owner',
      preferredUnit: 'lbs_oz',
    });
    const legacy = getAnimalEditorSavedFields(initial).slice(0, 31);
    legacy[1] = 'Draft Name';
    legacy[30] = 'Legacy draft note';
    window.localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ v: 1, at: Date.now(), data: { fields: legacy } })
    );

    const { onSave } = renderEditor({ animal: record });
    expect(await screen.findByText(/Draft restored/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        name: 'Draft Name',
        notes: 'Legacy draft note',
        rufusLevel: initial.rufusLevel,
        suspectedCarrierOf: initial.suspectedCarrierOf,
        confirmedCarrierOf: initial.confirmedCarrierOf,
        clearedCarrierOf: initial.clearedCarrierOf,
        grandChampionNumber: initial.grandChampionNumber,
        ownershipType: initial.ownershipType,
      })
    );
  });
});

describe('AnimalEditorModal photos', () => {
  it('asks before closing when only staged photos changed', async () => {
    optimizer.optimizeImageFile.mockImplementation(async (file: File) => optimizedPhoto(file.name));
    const { view, onClose } = renderEditor({ animal: doe });

    chooseLiveFiles(photoInput(view), [fileOf('willow-a.jpg', 400_000)]);
    await screen.findByText(/Staged 1 photo/, {}, { timeout: 5_000 });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText(/Close without saving\?/)).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('stages and saves every picked photo when the browser clears the file input', async () => {
    optimizer.optimizeImageFile.mockImplementation(async (file: File) => optimizedPhoto(file.name));
    const { onSave, view } = renderEditor({ animal: doe });

    chooseLiveFiles(photoInput(view), [fileOf('willow-a.jpg', 400_000), fileOf('willow-b.jpg', 400_000)]);

    await screen.findByText(/Staged 2 photos/, {}, { timeout: 5_000 });
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const pending = onSave.mock.calls[0][1] as OptimizedImagePayload[];
    expect(pending.map((photo) => photo.originalFileName)).toEqual(['willow-a.jpg', 'willow-b.jpg']);
  });

  it('adds a photo to an animal whose breed, species and photo list fields are missing', async () => {
    optimizer.optimizeImageFile.mockImplementation(async (file: File) => optimizedPhoto(file.name));
    const sparseAnimal = { ...doe } as Record<string, unknown>;
    delete sparseAnimal.breed;
    delete sparseAnimal.variety;
    delete sparseAnimal.species;
    const { onSave, view } = renderEditor({ animal: sparseAnimal as unknown as Animal });

    chooseLiveFiles(photoInput(view), [fileOf('sparse-a.jpg', 400_000), fileOf('sparse-b.jpg', 400_000)]);

    await screen.findByText(/Staged 2 photos/, {}, { timeout: 5_000 });
    await saveSkeleton(onSave);
    expect(onSave.mock.calls[0][0].species).toBe('Rabbit');
    expect(onSave.mock.calls[0][1] as OptimizedImagePayload[]).toHaveLength(2);
  });

  it('stages the optimized photos, reports the savings and removes one again', async () => {
    optimizer.optimizeImageFile.mockImplementation(async (file: File) => optimizedPhoto(file.name));
    const { onSave, view } = renderEditor({ animal: doe });

    fireEvent.change(photoInput(view), {
      target: { files: [fileOf('willow-a.jpg', 400_000), fileOf('willow-b.jpg', 400_000)] },
    });

    await screen.findByText(/Staged 2 photos/, {}, { timeout: 5_000 });
    expect(optimizer.optimizeImageFile).toHaveBeenCalledTimes(2);
    expect(screen.getByText(/saved 70%/)).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: 'Remove staged photo' })[0]);
    expect(screen.getByText(/Staged 1 photo/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const pending = onSave.mock.calls[0][1] as OptimizedImagePayload[];
    expect(pending).toHaveLength(1);
    expect(pending[0].originalFileName).toBe('willow-b.jpg');
  });

  it('reports an over-size photo and keeps the one that passed', async () => {
    optimizer.optimizeImageFile.mockImplementation(async (file: File) => optimizedPhoto(file.name));
    const { view } = renderEditor();

    fireEvent.change(photoInput(view), {
      target: { files: [fileOf('huge.jpg', 51 * 1024 * 1024), fileOf('small.jpg', 200_000)] },
    });

    const alert = await screen.findByRole('alert', {}, { timeout: 5_000 });
    expect(alert.textContent).toContain('huge.jpg');
    expect(screen.getByText(/Staged 1 photo/)).toBeTruthy();
    expect(optimizer.optimizeImageFile).toHaveBeenCalledTimes(1);
  });

  it('keeps only the first fifty photos of a larger batch and says so', async () => {
    optimizer.optimizeImageFile.mockImplementation(async (file: File) => optimizedPhoto(file.name));
    const { view } = renderEditor();
    const batch = Array.from({ length: 51 }, (_, index) => fileOf(`batch-${index}.jpg`, 1000));

    fireEvent.change(photoInput(view), { target: { files: batch } });

    const alert = await screen.findByRole('alert', {}, { timeout: 10_000 });
    expect(alert.textContent).toBe('Selected 51 photos; processing the first 50 per batch.');
    expect(await screen.findByText(/Staged 50 photos/, {}, { timeout: 5_000 })).toBeTruthy();
    expect(optimizer.optimizeImageFile).toHaveBeenCalledTimes(50);
  });

  it('reports a decode failure from the optimizer without staging the photo', async () => {
    optimizer.optimizeImageFile.mockRejectedValue(new Error('Could not decode "broken.jpg"'));
    const { view } = renderEditor();

    fireEvent.change(photoInput(view), { target: { files: [fileOf('broken.jpg', 200_000)] } });

    const alert = await screen.findByRole('alert', {}, { timeout: 5_000 });
    expect(alert.textContent).toBe(
      'Could not prepare "broken.jpg" as a photo. Choose a JPG or PNG image.'
    );
    expect(screen.queryByText(/Staged/)).toBeNull();
  });

  it('filters a non-image before the optimizer and sanitizes its name in the failure', async () => {
    optimizer.optimizeImageFile.mockImplementation(async (file: File) => optimizedPhoto(file.name));
    const { view } = renderEditor();
    const file = new File(['notes'], 'C:\\secret\\notes.txt', { type: 'text/plain' });

    fireEvent.change(photoInput(view), { target: { files: [file] } });

    const alert = await screen.findByRole('alert', {}, { timeout: 5_000 });
    expect(alert.textContent).toBe(
      'Could not prepare "C:secretnotes.txt" as a photo. Choose a JPG or PNG image.'
    );
    expect(optimizer.optimizeImageFile).not.toHaveBeenCalled();
  });

  it('shows the too-large refusal and keeps the type sentence for a text file', async () => {
    optimizer.optimizeImageFile.mockImplementation(async (file: File) => {
      if (file.name === 'huge-dims-16385.png') {
        throw new Error(
          'This photo is too large to add. Resize it and try again.'
        );
      }
      throw new Error(`Unsupported or unreadable image format (${file.name}). Try JPG, PNG, or WebP.`);
    });
    const { view } = renderEditor();

    fireEvent.change(photoInput(view), {
      target: { files: [fileOf('huge-dims-16385.png', 55_392)] },
    });
    expect((await screen.findByRole('alert', {}, { timeout: 5_000 })).textContent).toBe(
      'This photo is too large to add. Resize it and try again.'
    );

    fireEvent.change(photoInput(view), { target: { files: [fileOf('notes.txt', 64)] } });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not prepare "notes.txt" as a photo. Choose a JPG or PNG image.'
      )
    );
  });
});

describe('AnimalEditorModal save failures', () => {
  it('shows the thrown error and keeps the typed entries', async () => {
    const { onSave, onClose } = renderEditor({
      save: { kind: 'throws', error: new Error('Storage quota exceeded') },
    });

    fireEvent.change(screen.getByLabelText('Animal Name *'), { target: { value: 'Willow II' } });
    await saveSkeleton(onSave);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(
      'Could not save this record. Your typed entries are still here. Open Recovery & Backups to export a backup or free space, then try again.'
    );
    expect(alert.textContent).not.toContain('Storage quota exceeded');
    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe('Willow II');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps the staged photo and the animal when a photo save fails', async () => {
    optimizer.optimizeImageFile.mockImplementation(async (file: File) => optimizedPhoto(file.name));
    const { onSave, onClose, view } = renderEditor({
      animal: doe,
      save: { kind: 'throws', error: new Error('Storage quota exceeded') },
    });
    fireEvent.change(photoInput(view), {
      target: { files: [fileOf('willow.jpg', 400_000)] },
    });
    await screen.findByText(/Staged 1 photo/, {}, { timeout: 5_000 });

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(
      'Could not save this record. Your typed entries are still here. Open Recovery & Backups to export a backup or free space, then try again.'
    );
    expect(alert.textContent).not.toContain('Storage quota exceeded');
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText(/Staged 1 photo/)).toBeTruthy();
    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe('Willow');
  });

  it('explains a failed browser-storage write when the store returns null', async () => {
    const { onSave, onClose } = renderEditor({ save: { kind: 'null' } });

    fireEvent.change(screen.getByLabelText('Animal Name *'), {
      target: { value: 'Willow III' },
    });
    await saveSkeleton(onSave);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not save record to browser storage');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('brings the save-failure alert into view and offers the recovery door inside the editor', async () => {
    const scrolled: HTMLElement[] = [];
    const original = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
      scrolled.push(this);
    } as typeof HTMLElement.prototype.scrollIntoView;
    try {
      const onOpenRecoveryBackups = vi.fn();
      const { onSave } = renderEditor({
        save: { kind: 'null' },
        onOpenRecoveryBackups,
      });

      fireEvent.change(screen.getByLabelText('Animal Name *'), {
        target: { value: 'Willow IV' },
      });
      await saveSkeleton(onSave);

      const alert = await screen.findByRole('alert');
      expect(alert.textContent).toContain('Could not save record to browser storage');
      await waitFor(() => expect(scrolled).toContain(alert.parentElement));

      fireEvent.click(screen.getByRole('button', { name: 'Open Recovery & Backups' }));
      expect(onOpenRecoveryBackups).toHaveBeenCalledTimes(1);
    } finally {
      if (original) {
        HTMLElement.prototype.scrollIntoView = original;
      } else {
        Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
      }
    }
  });
});

describe('AnimalEditorModal genetics preset', () => {
  it('stages a variety preset with its optional modifier and applies it to the genotype', async () => {
    const preset = getSpeciesVarietyPresets('Rabbit').find(
      (candidate) => (candidate.optionalConfirmations ?? []).length > 0
    );
    expect(preset, 'no Rabbit variety preset declares an optional modifier').toBeDefined();

    const { onSave } = renderEditor({ animal: doe });

    fireEvent.change(screen.getByLabelText('Apply Rabbit variety genotype preset'), {
      target: { value: preset!.variety },
    });
    expect(
      await screen.findByText(/Verify Optional Modifiers for/, {}, { timeout: 5_000 })
    ).toBeTruthy();

    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Apply Preset' }));

    await waitFor(() =>
      expect(screen.queryByText(/Verify Optional Modifiers for/)).toBeNull()
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].genotypeRaw).not.toBe('');
  });
});

describe('AnimalEditorModal withdrawal hold', () => {
  it('asks before saving a sale during an active withdrawal, and saves on confirmation', async () => {
    const { onSave } = renderEditor({ animal: doe, careLogs: [deworming] });

    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Sold' } });
    expect(screen.getByText(/Active Medication Withdrawal/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Ivermectin');
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Withdrawal Hold & Save' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toEqual(
      expect.objectContaining({ id: 'a-doe', status: 'Sold' })
    );
  });

  it('returns to the open form when the editor chooses to keep editing', async () => {
    const { onSave } = renderEditor({ animal: doe, careLogs: [deworming] });

    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Sold' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Rabbit' }));
    await screen.findByRole('alert');

    fireEvent.click(screen.getByRole('button', { name: 'Keep Editing' }));

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(onSave).not.toHaveBeenCalled();
    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe('Willow');
  });
});

describe('AnimalEditorSexAndStatusFields', () => {
  it('ties a sex-change refusal message to the sex group', () => {
    render(
      <AnimalEditorSexAndStatusFields
        baseId="editor"
        sex="Female"
        setSex={() => undefined}
        forcedSex={undefined}
        speciesProfile={speciesProfile}
        sexChangeMismatchError="Cannot change sex while offspring are linked."
        setSubmitGuardError={() => undefined}
        status="Active"
        setStatus={() => undefined}
        setArchived={() => undefined}
        setForSale={() => undefined}
        setPendingWithdrawalWarning={() => undefined}
        setPendingCapacityWarning={() => undefined}
        soldDateIso=""
        setSoldDateIso={() => undefined}
        deceasedDateIso=""
        setDeceasedDateIso={() => undefined}
      />
    );

    const group = screen.getByRole('group', { name: /^Sex/ });
    const errorId = group.getAttribute('aria-describedby');
    expect(errorId).toBeTruthy();
    expect(document.getElementById(errorId!)?.textContent).toContain(
      'Cannot change sex while offspring are linked.'
    );
  });
});
