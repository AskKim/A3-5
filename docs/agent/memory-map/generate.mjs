/**
 * PART 1 — FOR HUMANS: Writes the CSV data set the memory map measures with: a 427-animal herd with
 * one six-generation tree, and the 100-animal batch the import step merges.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Node 20+, stdlib only, no app import. Output stays in this folder, outside `src/` and `dist/`.
 */
// Run: node docs/agent/memory-map/generate.mjs
//
// Data sets are kept here, outside `src/`, `public/` and `dist/`, so they add no boot weight and
// ship nothing. Delete this folder's CSVs to shelve them; `generate.mjs` rebuilds them byte for byte.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const HEADER = [
  'Animal Name',
  'Ear ID / Tattoo / Tag',
  'Species',
  'Breed',
  'Sex',
  'Status',
  'Birth Date (DOB)',
  'Weight',
  'Weight Unit',
  'Sire',
  'Dam',
  'Registration No.',
  'Show Legs',
  'Genotype',
  'Cage / Pen Location',
  'Breeder Name',
  'Owner Name',
  'Notes',
];

const SPECIES = 'Rabbit';
const BREED = 'New Zealand Red';
const BREEDERS = ['Willow Creek Rabbitry', 'Cedar Hollow Rabbits', 'Stone Field Stud'];
const OWNER = 'Kim Hale';
const GENO = ['B/B C/c D/d E/E', 'B/b C/C D/d E/e', 'b/b C/c D/D E/E', 'B/B c/c D/d E/e'];

const pad = (n, w) => String(n).padStart(w, '0');
const esc = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

function row(fields) {
  return fields.map(esc).join(',');
}

function animal(i, overrides = {}) {
  const base = {
    name: `Herd Doe ${pad(i, 3)}`,
    tattoo: `WCR-${pad(i, 3)}`,
    species: SPECIES,
    breed: BREED,
    sex: i % 3 === 0 ? 'Buck' : 'Doe',
    status: 'Active',
    dob: `2024-${pad(((i % 12) + 1), 2)}-${pad(((i % 27) + 1), 2)}`,
    weight: (7 + (i % 5) + 0.5).toFixed(1),
    unit: 'lb',
    sire: '',
    dam: '',
    reg: `ARBA-NZR-${pad(1000 + i, 5)}`,
    legs: i % 7 === 0 ? 1 : 0,
    geno: GENO[i % GENO.length],
    cage: `Barn A / Row ${(i % 6) + 1} / Pen ${pad((i % 40) + 1, 2)}`,
    breeder: BREEDERS[i % BREEDERS.length],
    owner: OWNER,
    notes: `Routine herd record ${i}. Kindled, weaned and weighed on the barn rotation; kept for the memory read.`,
  };
  return { ...base, ...overrides };
}

function toCsvRows(list) {
  return [row(HEADER), ...list.map((a) => row([
    a.name, a.tattoo, a.species, a.breed, a.sex, a.status, a.dob, a.weight, a.unit,
    a.sire, a.dam, a.reg, a.legs, a.geno, a.cage, a.breeder, a.owner, a.notes,
  ]))].join('\n') + '\n';
}

// A 6-generation tree: 1 root, 2 parents, 4 grandparents, ... 64 great-great-great-great-grandsires.
// 127 animals total, each linked by name so the app builds the whole tree.
const DEEP_GENERATIONS = 6;
const deep = [];
let cursor = 0;
const byGen = [];
for (let g = DEEP_GENERATIONS; g >= 0; g -= 1) {
  const width = 2 ** (DEEP_GENERATIONS - g);
  byGen[g] = [];
  for (let k = 0; k < width; k += 1) {
    cursor += 1;
    const a = animal(900 + cursor, {
      name: `Deep G${g} ${pad(cursor, 3)}`,
      sex: k % 2 === 0 ? 'Buck' : 'Doe',
      tattoo: `DPT-${pad(cursor, 3)}`,
      reg: `ARBA-DEEP-${pad(cursor, 4)}`,
      status: g === 0 ? 'Sold' : 'Archived',
      dob: `${2018 + Math.floor((DEEP_GENERATIONS - g) / 1)}-0${((cursor % 9) + 1)}-1${cursor % 9}`,
      notes: `Deep-pedigree generation ${g} node ${k}. Real-shaped record, not a placeholder.`,
    });
    byGen[g].push(a);
    deep.push(a);
  }
}
// The youngest node carries the whole tree above it, so it is the one a pedigree opens on.
byGen[0][0].name = 'Deep Root 001';
for (let g = 0; g < DEEP_GENERATIONS; g += 1) {
  byGen[g].forEach((child, idx) => {
    child.sire = byGen[g + 1][idx * 2]?.name ?? '';
    child.dam = byGen[g + 1][idx * 2 + 1]?.name ?? '';
  });
}

const herd = [];
for (let i = 1; i <= 300; i += 1) {
  herd.push(animal(i));
}
const root = deep[0];
const largeHerd = [...herd, ...deep];

const extraImport = [];
for (let i = 301; i <= 400; i += 1) {
  extraImport.push(animal(i, {
    name: `Imported Doe ${pad(i, 3)}`,
    tattoo: `IMP-${pad(i, 3)}`,
    reg: `ARBA-IMP-${pad(i, 5)}`,
    notes: `Batch import ${i}, added in one file to measure the import step.`,
  }));
}

writeFileSync(join(here, 'herd-large-427.csv'), toCsvRows(largeHerd));
writeFileSync(join(here, 'herd-deep-127.csv'), toCsvRows(deep));
writeFileSync(join(here, 'import-100.csv'), toCsvRows(extraImport));
console.log(`wrote herd-large-427.csv (${largeHerd.length}), herd-deep-127.csv (${deep.length}, 6 generations, root ${root.name}), import-100.csv (${extraImport.length})`);
