import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { buildCompleteBackupZipArchive, parseBackupArchiveInput } from '../backupArchive';
import {
  buildAnimalKinshipLookups,
  buildBinderFileName,
  buildDefaultBinderOptions,
  computeAnimalKinshipSummary,
  generateSpeciesBinderHtml,
  resolveBinderPalette,
} from '../binder';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from './testFixtures';

describe('binder — printable human-readable species binders & automatic ZIP inclusion', () => {
  it('enforces pure white #ffffff paper backgrounds even when Workspace is in dark mode with custom Color Picker accents', () => {
    const paletteColor = resolveBinderPalette('color', {
      lightPrimary: '#9E3D22',
      lightAccent: '#6E4B26',
      lightMale: '#35607A',
      darkCanvas: '#0F1611',
      darkSurface: '#172219',
    });
    expect(paletteColor.paperBg).toBe('#FFFFFF');
    expect(paletteColor.primary).toBe('#9E3D22');
    expect(paletteColor.accent).toBe('#6E4B26');
    expect(paletteColor.male).toBe('#35607A');

    // Very light pastel Color Picker picks get automatically darkened for print legibility
    const pastelContrast = resolveBinderPalette('color', {
      lightPrimary: '#FFFFAA',
    });
    expect(pastelContrast.primary).not.toBe('#FFFFAA');

    const inkSaver = resolveBinderPalette('ink_saver', {
      lightPrimary: '#9E3D22',
    });
    expect(inkSaver.paperBg).toBe('#FFFFFF');
    expect(inkSaver.primary).toBe('#000000');

    const snap = makeEmptySnapshot({
      settings: makeSettings({
        themeMode: 'dark',
        customColors: {
          lightPrimary: '#9E3D22',
          lightAccent: '#6E4B26',
          lightMale: '#35607A',
          darkCanvas: '#0F1611',
          darkSurface: '#172219',
        },
      }),
      animals: [makeAnimal('r1', { name: 'Copper King', species: 'Rabbit', sex: 'Male' })],
    });

    const html = generateSpeciesBinderHtml(snap, 'Rabbit', { colorMode: 'color' });
    expect(html).toContain('<meta name="color-scheme" content="light only" />');
    expect(html).toContain('<meta name="workspace-preserve-accent-ink" content="true" />');
    expect(html).toContain('background: #ffffff;');
    expect(html).not.toContain('#0F1611');
    expect(html).not.toContain('#172219');

    const inkHtml = generateSpeciesBinderHtml(snap, 'Rabbit', { colorMode: 'ink_saver' });
    expect(inkHtml).not.toContain('workspace-preserve-accent-ink');
    expect(inkHtml).toContain('Ink Saver Monochrome');
  });

  it('inherits unset species preferences (weight unit, generations, workspace & breeder names) from global WorkspaceSettings', () => {
    const rabbitProfile = makeSpeciesProfile('Rabbit');
    rabbitProfile.preferredUnit = undefined;
    const snap = makeEmptySnapshot({
      settings: makeSettings({
        workspaceName: 'Cedar Ridge Workspace',
        breederName: 'Breeder B.',
        preferredUnit: 'kg',
        defaultGenerations: 4,
      }),
      speciesProfiles: [rabbitProfile],
      animals: [makeAnimal('r1', { name: 'Maple Star', species: 'Rabbit', weightGrams: 4500 })],
    });

    const defaults = buildDefaultBinderOptions(snap.settings);
    expect(defaults.generations).toBe(4);
    expect(defaults.includeArchived).toBe(false);

    const html = generateSpeciesBinderHtml(snap, 'Rabbit', defaults);
    expect(html).toContain('Cedar Ridge Workspace');
    expect(html).toContain('Breeder B.');
    expect(html).toContain('Kilograms (kg)');
    expect(html).toContain('inherited from App Settings');
    expect(html).toContain('4.50 kg');
    expect(html).toContain('4 Generations (inherited default)');
    expect(html).toContain('Breeder Truthfulness Acknowledgment &amp; Herd Transfer Certification');

    expect(buildBinderFileName('Cedar Ridge Workspace', 'Rabbit', '2026-11-16')).toBe(
      'cedar-ridge-workspace-rabbit-binder-2026-11-16.htm'
    );
  });

  it('renders active-only by default while preserving full lineage, noteworthy archived/deceased relatives, medical logs, litters, shows, reg #, photos & remaining notes', () => {
    const gcGrandsire = makeAnimal('gs1', {
      name: 'Grand Legend',
      tattoo: 'GL-1',
      species: 'Rabbit',
      sex: 'Male',
      status: 'Deceased',
      archived: true,
      grandChampionNumber: 'GC-9942',
      legsCount: 5,
    });
    const sire = makeAnimal('s1', {
      name: 'Red Baron',
      tattoo: 'RB-10',
      species: 'Rabbit',
      sex: 'Male',
      status: 'Sold',
      archived: true,
      sireId: 'gs1',
      legsCount: 3,
      registrationNumber: 'REG-S100',
    });
    const dam = makeAnimal('d1', {
      name: 'Autumn Blossom',
      tattoo: 'AB-22',
      species: 'Rabbit',
      sex: 'Female',
      status: 'Active',
    });
    const subject = makeAnimal('sub1', {
      name: 'Ruby Horizon',
      tattoo: 'RH-301',
      species: 'Rabbit',
      sex: 'Female',
      status: 'Active',
      sireId: 's1',
      damId: 'd1',
      registrationNumber: 'REG-RH-8899',
      grandChampionNumber: 'GC-2026',
      legsCount: 4,
      genotype: [
        { locus: 'A', allele1: 'A', allele2: 'a' },
        { locus: 'E', allele1: 'e', allele2: 'e' },
      ],
      genotypeRaw: 'Aa B_ C_ D_ ee',
      notes: 'Calm mother, broad hindquarters, sensitive to sudden feed switch.',
    });
    const activeKit = makeAnimal('k1', {
      name: 'Copper Pebble',
      tattoo: 'CP-401',
      species: 'Rabbit',
      sex: 'Male',
      status: 'Junior',
      sireId: 'gs1',
      damId: 'sub1',
      legsCount: 1,
    });
    const soldKit = makeAnimal('k2', {
      name: 'Crimson Flash',
      tattoo: 'CF-402',
      species: 'Rabbit',
      sex: 'Female',
      status: 'Sold',
      archived: true,
      sireId: 'gs1',
      damId: 'sub1',
      grandChampionNumber: 'GC-7711',
      legsCount: 4,
    });
    const halfSib = makeAnimal('hs1', {
      name: 'Amber Sun',
      tattoo: 'AS-205',
      species: 'Rabbit',
      sex: 'Female',
      status: 'Active',
      sireId: 's1',
    });

    const rabbitSp = makeSpeciesProfile('Rabbit');
    rabbitSp.memoText = 'Watch ventilation fan switch in North aisle.';

    const snap = makeEmptySnapshot({
      speciesProfiles: [rabbitSp],
      animals: [gcGrandsire, sire, dam, subject, activeKit, soldKit, halfSib],
      careLogs: [
        {
          id: 'cl1',
          species: 'Rabbit',
          animalId: 'sub1',
          dateIso: '2026-08-12',
          type: 'Health / Vet',
          title: 'Ear Mite Preventative',
          weightGrams: 4620,
          showLegEarned: false,
          notes: 'Clean ears, healthy coat.',
          createdAt: '2026-08-12T10:00:00Z',
          updatedAt: '2026-08-12T10:00:00Z',
        },
        {
          id: 'cl2',
          species: 'Rabbit',
          animalId: 'sub1',
          dateIso: '2026-09-20',
          type: 'Show / Leg',
          title: 'Best of Breed — State Fair',
          weightGrams: 0,
          showLegEarned: true,
          notes: 'Class of 18 senior does.',
          createdAt: '2026-09-20T10:00:00Z',
          updatedAt: '2026-09-20T10:00:00Z',
        },
      ],
      breedings: [
        {
          id: 'br1',
          species: 'Rabbit',
          sireId: 'gs1',
          damId: 'sub1',
          sireName: 'Grand Legend',
          damName: 'Ruby Horizon',
          bredDateIso: '2026-03-01',
          expectedDueDateIso: '2026-04-01',
          actualBirthDateIso: '2026-04-02',
          projectedCoiPercent: 12.5,
          liveCount: 7,
          stillbornCount: 1,
          fosteredCount: 0,
          weanedCount: 7,
          offspringCreated: true,
          status: 'Weaned',
          notes: 'Pulled generous fur nest overnight.',
          createdAt: '2026-03-01T10:00:00Z',
          updatedAt: '2026-05-15T10:00:00Z',
        },
      ],
      shows: [
        {
          id: 'sh1',
          species: 'Rabbit',
          name: 'Midwest Specialty Show',
          location: 'Madison, WI',
          sanctioningBody: 'ARBA',
          eventDateIso: '2026-10-10',
          entryDeadlineIso: '2026-10-01',
          enteredAnimalIds: ['sub1'],
          notes: 'Open Youth & Senior Doe division.',
          createdAt: '2026-09-01T10:00:00Z',
          updatedAt: '2026-09-01T10:00:00Z',
        },
      ],
      cages: [
        {
          id: 'cg1',
          species: 'Rabbit',
          label: 'R-1',
          section: 'Does Row',
          capacity: 1,
          notes: 'All-wire 30x36 cage',
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
        },
      ],
      animalPhotos: [
        {
          id: 'ph1',
          species: 'Rabbit',
          animalId: 'sub1',
          isPrimary: true,
          sortOrder: 0,
          caption: 'Side profile showing smooth hindquarters at State Fair',
          originalFileName: 'ruby-profile.webp',
          mimeType: 'image/webp',
          width: 800,
          height: 600,
          originalBytes: 12000,
          storedBytes: 12000,
          thumbnailDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
          dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
          createdAt: '2026-09-21T10:00:00Z',
          updatedAt: '2026-09-21T10:00:00Z',
        },
      ],
    });

    const kinship = computeAnimalKinshipSummary(subject, snap.animals, snap.careLogs, rabbitSp);
    expect(kinship.directOffspring.map((o) => o.animal.id).sort()).toEqual(['k1', 'k2']);
    expect(kinship.inHerdRelatives.some((r) => r.animal.id === 'hs1')).toBe(true);
    expect(kinship.inHerdRelatives.some((r) => r.animal.id === 'd1')).toBe(true);
    // Noteworthy includes deceased Grand Legend & sold Crimson Flash
    expect(kinship.noteworthyRelatives.some((n) => n.animal.id === 'gs1')).toBe(true);
    expect(kinship.noteworthyRelatives.some((n) => n.animal.id === 'k2')).toBe(true);

    // Active-only default omits archived animals as top-level dossiers while keeping kinship references
    const activeOnlyHtml = generateSpeciesBinderHtml(snap, 'Rabbit', {
      includeArchived: false,
    });
    expect(activeOnlyHtml).toContain('Active &amp; Current Breeding Stock Only');
    expect(activeOnlyHtml).toContain('Ruby Horizon');
    expect(activeOnlyHtml).toContain('REG-RH-8899');
    expect(activeOnlyHtml).toContain('Aa B_ C_ D_ ee');
    expect(activeOnlyHtml).toContain('Ear Mite Preventative');
    expect(activeOnlyHtml).toContain('Pulled generous fur nest overnight.');
    expect(activeOnlyHtml).toContain('Midwest Specialty Show');
    expect(activeOnlyHtml).toContain('Side profile showing smooth hindquarters at State Fair');
    expect(activeOnlyHtml).toContain('Calm mother, broad hindquarters, sensitive to sudden feed switch.');
    expect(activeOnlyHtml).toContain('Watch ventilation fan switch in North aisle.');
    // Archived animals are referenced in kinship/noteworthy tables, NOT as standalone dossiers
    expect(activeOnlyHtml).not.toContain('>Grand Legend<span');
    expect(activeOnlyHtml).toContain('GC-9942');
    expect(activeOnlyHtml).toContain('GC-7711');

    // Full archive toggle promotes deceased/sold animals to full standalone dossiers
    const fullArchiveHtml = generateSpeciesBinderHtml(snap, 'Rabbit', {
      includeArchived: true,
    });
    expect(fullArchiveHtml).toContain('Complete Species Archive (Active + Archived / Sold / Deceased)');
    expect(fullArchiveHtml).toContain('Grand Legend');
    expect(fullArchiveHtml).toContain('Red Baron');
    expect(fullArchiveHtml).toContain('Crimson Flash');
  });

  it('automatically embeds complete Binder .HTM files inside both Mass and Species .ZIP backups with zero breaking effect on restore', () => {
    const snap = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Sheep')],
      animals: [
        makeAnimal('r-active', { name: 'Clover', species: 'Rabbit', status: 'Active' }),
        makeAnimal('r-arch', {
          name: 'Old Timer',
          species: 'Rabbit',
          status: 'Deceased',
          archived: true,
        }),
        makeAnimal('s-active', { name: 'Woolly', species: 'Sheep', status: 'Active' }),
      ],
    });

    // Mass Backup .ZIP includes binders for ALL species and ALL animals (including Archived/Deceased)
    const massZip = buildCompleteBackupZipArchive(snap);
    expect(massZip.binderCount).toBe(2);
    const massEntries = unzipSync(massZip.bytes);
    expect(massEntries['binder/rabbit-binder.htm']).toBeTruthy();
    expect(massEntries['binder/sheep-binder.htm']).toBeTruthy();
    const massRabbitBinder = strFromU8(massEntries['binder/rabbit-binder.htm']);
    expect(massRabbitBinder).toContain('Clover');
    expect(massRabbitBinder).toContain('Old Timer');
    expect(massRabbitBinder).toContain('Complete Species Archive');

    // Mass ZIP restores cleanly without binder HTML causing issues
    const restoredMass = parseBackupArchiveInput(
      massZip.bytes,
      'free-pedigree-archive.zip',
      snap.settings
    );
    expect(restoredMass.kind).toBe('full_snapshot');
    if (restoredMass.kind === 'full_snapshot') {
      expect(restoredMass.snapshot.animals).toHaveLength(3);
    }

    // Species Backup .ZIP automatically embeds ONLY that species binder (still with ALL animals of that species)
    const speciesZip = buildCompleteBackupZipArchive(snap, 'Rabbit', {
      backupScope: 'species',
      backupReason: 'manual',
      targetSpecies: 'Rabbit',
    });
    expect(speciesZip.binderCount).toBe(1);
    const spEntries = unzipSync(speciesZip.bytes);
    expect(spEntries['binder/rabbit-binder.htm']).toBeTruthy();
    expect(spEntries['binder/sheep-binder.htm']).toBeUndefined();
    const spBinder = strFromU8(spEntries['binder/rabbit-binder.htm']);
    expect(spBinder).toContain('Old Timer');

    const restoredSpecies = parseBackupArchiveInput(
      speciesZip.bytes,
      'meadowbrook-rabbit-backup.zip',
      snap.settings
    );
    expect(restoredSpecies.kind).toBe('full_snapshot');
    if (restoredSpecies.kind === 'full_snapshot') {
      expect(restoredSpecies.snapshot.animals.map((a) => a.id).sort()).toEqual([
        'r-active',
        'r-arch',
      ]);
    }
  });

  it('strips SVG and malformed data URLs from primary pedigree and gallery photo slots while keeping safe raster images', () => {
    const safePng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const svgPayload =
      'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIj48L3N2Zz4=';
    const breakoutPayload =
      'data:image/png;base64,iVBOR" onerror="alert(1)';

    const snap = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [
        makeAnimal('a-svg', { name: 'Vector Buck', species: 'Rabbit' }),
        makeAnimal('a-safe', { name: 'Raster Doe', species: 'Rabbit' }),
      ],
      animalPhotos: [
        {
          id: 'ph-svg',
          species: 'Rabbit',
          animalId: 'a-svg',
          isPrimary: true,
          sortOrder: 0,
          caption: 'SVG payload attempt',
          originalFileName: 'bad.svg',
          mimeType: 'image/svg+xml',
          width: 100,
          height: 100,
          originalBytes: 100,
          storedBytes: 100,
          thumbnailDataUrl: svgPayload,
          dataUrl: svgPayload,
          createdAt: '2026-10-01T00:00:00Z',
          updatedAt: '2026-10-01T00:00:00Z',
        },
        {
          id: 'ph-breakout',
          species: 'Rabbit',
          animalId: 'a-svg',
          isPrimary: false,
          sortOrder: 1,
          caption: 'Attribute injection attempt',
          originalFileName: 'bad.png',
          mimeType: 'image/png',
          width: 100,
          height: 100,
          originalBytes: 100,
          storedBytes: 100,
          thumbnailDataUrl: breakoutPayload,
          dataUrl: breakoutPayload,
          createdAt: '2026-10-01T00:01:00Z',
          updatedAt: '2026-10-01T00:01:00Z',
        },
        {
          id: 'ph-safe',
          species: 'Rabbit',
          animalId: 'a-safe',
          isPrimary: true,
          sortOrder: 0,
          caption: 'Safe PNG',
          originalFileName: 'good.png',
          mimeType: 'image/png',
          width: 100,
          height: 100,
          originalBytes: 100,
          storedBytes: 100,
          thumbnailDataUrl: safePng,
          dataUrl: safePng,
          createdAt: '2026-10-01T00:02:00Z',
          updatedAt: '2026-10-01T00:02:00Z',
        },
      ],
    });

    const html = generateSpeciesBinderHtml(snap, 'Rabbit', {
      includePhotos: true,
    });
    expect(html).not.toContain('data:image/svg+xml');
    expect(html).not.toContain('onerror=');
    expect(html).not.toContain(svgPayload);
    expect(html).not.toContain(breakoutPayload);
    expect(html).toContain(`src="${safePng}"`);
  });

  it('labels the shared ancestor identifier column ID in the printed binder', () => {
    const sire = makeAnimal('s1', { name: 'Sire One', sex: 'Male', species: 'Rabbit', tattoo: 'S1' });
    const dam = makeAnimal('d1', { name: 'Unrelated Dam', sex: 'Female', species: 'Rabbit', tattoo: 'D1' });
    const daughter = makeAnimal('daughter', {
      name: 'Sire Daughter',
      sex: 'Female',
      species: 'Rabbit',
      tattoo: 'SD1',
      sireId: sire.id,
      damId: dam.id,
    });
    const kit = makeAnimal('kit', {
      name: 'Inbred Kit',
      sex: 'Male',
      species: 'Rabbit',
      tattoo: 'K1',
      sireId: sire.id,
      damId: daughter.id,
    });
    const snap = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [sire, dam, daughter, kit],
    });

    const html = generateSpeciesBinderHtml(snap, 'Rabbit', { includeArchived: true });
    expect(html).toContain('Linebreeding &amp; Shared Ancestor Contributions');
    expect(html).toContain('<th>ID</th>');
    expect(html).not.toContain('ID / Tattoo');
  });

  it('answers every dossier from one set of kinship lookups, and gives the same answer with or without them', () => {
    const animals = [
      makeAnimal('sire', { name: 'Grand Legend', sex: 'Male', grandChampionNumber: 'GC-1' }),
      makeAnimal('dam', { name: 'Ruby Horizon', sex: 'Female' }),
      makeAnimal('other-dam', { name: 'Cocoa Line', sex: 'Female' }),
      makeAnimal('kid1', { name: 'Crimson Flash', sex: 'Male', sireId: 'sire', damId: 'dam' }),
      makeAnimal('kid2', { name: 'Copper Flash', sex: 'Male', sireId: 'sire', damId: 'dam' }),
      makeAnimal('half', { name: 'Half Penny', sex: 'Female', sireId: 'sire', damId: 'other-dam' }),
      makeAnimal('grand', { name: 'Deep Ember', sex: 'Female', sireId: 'kid1', damId: 'other-dam' }),
    ];
    const careLogs = [
      {
        id: 'cl-sire',
        species: 'Rabbit',
        animalId: 'sire',
        type: 'Show / Leg' as const,
        title: 'Best of Breed',
        dateIso: '2026-01-10',
        weightGrams: 0,
        showLegEarned: true,
        notes: '',
        createdAt: '2026-01-15T12:00:00.000Z',
        updatedAt: '2026-01-15T12:00:00.000Z',
      },
    ];
    const snap = makeEmptySnapshot({ animals, careLogs });
    const rabbit = makeSpeciesProfile('Rabbit');
    const lookups = buildAnimalKinshipLookups(
      snap.careLogs,
      new Map(snap.animals.map((a) => [a.id, a]))
    );

    for (const animal of animals) {
      expect(
        computeAnimalKinshipSummary(animal, snap.animals, snap.careLogs, rabbit, lookups)
      ).toEqual(computeAnimalKinshipSummary(animal, snap.animals, snap.careLogs, rabbit));
    }
    // The lookups are of this herd, so a sibling, a grand-offspring and a titled sire are still named.
    const kid = computeAnimalKinshipSummary(animals[3]!, snap.animals, snap.careLogs, rabbit, lookups);
    expect(kid.inHerdRelatives.map((r) => r.animal.id).sort()).toEqual([
      'dam',
      'half',
      'kid2',
      'sire',
    ]);
    expect(kid.directOffspring.map((o) => o.animal.id)).toEqual(['grand']);
  });

  it('counts show legs once per binder, not once per animal on the page', () => {
    // A binder reads each care log's type once to count show legs. Before the lookups were shared,
    // that count ran again for every animal, so the reads grew with the herd. This counts the reads
    // through a getter, and the same one log must be read the same number of times at any herd size.
    const readsAt = (herdSize: number): number => {
      let reads = 0;
      const log = {
        id: 'cl-counted',
        species: 'Rabbit',
        animalId: 'a1',
        title: 'Best of Breed',
        dateIso: '2026-01-10',
        weightGrams: 0,
        showLegEarned: true,
        notes: '',
        createdAt: '2026-01-15T12:00:00.000Z',
        updatedAt: '2026-01-15T12:00:00.000Z',
      };
      Object.defineProperty(log, 'type', {
        enumerable: true,
        get() {
          reads += 1;
          return 'Show / Leg';
        },
      });
      const animals = Array.from({ length: herdSize }, (_, i) =>
        makeAnimal(`a${i + 1}`, { name: `Animal ${i + 1}` })
      );
      const snap = makeEmptySnapshot({ animals, careLogs: [log as never] });
      generateSpeciesBinderHtml(snap, 'Rabbit', { includeArchived: true });
      return reads;
    };

    expect(readsAt(24)).toBe(readsAt(3));
  });
});

