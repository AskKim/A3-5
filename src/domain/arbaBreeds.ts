/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breed and variety names the animal editor suggests, copied from the ARBA
 * Standard of Perfection (2026–2030) and the January 2026 Official Breed ID Guide. The fields stay
 * free-text: a breed or variety that is not here still saves.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure @domain data and helpers, zero DOM. Source of the data and its rules:
 * `AskKim/buffy` `arba-breeds-and-varieties-2026.md` (owner-supplied and owner-approved 2026-12-11).
 *
 * ARBA registers a broken animal as `Broken <color>`, so broke is a prefix rule, not a fixed list:
 * the arrays below keep only what the guide names, and `suggestVarietiesForBreed` derives
 * `Broken <base>` at read time for the breeds the guide marks as broken-capable.
 *
 * "Standard" is listed where ARBA gives a breed a single variety.
 */

/** "Broken" is a prefix, never a fixed combination. */
const ARBA_BROKEN_PREFIX = 'Broken';

/** ARBA show class counts: a four-class breed has Pre-Junior, Junior and Senior; a six-class breed adds Intermediate. */
export type ShowClassCount = 4 | 6;

/**
 * The 19 six-class rabbit breeds in the ARBA Official Breed ID Guide (January 2026), "Four or Six
 * Class" column. Every other breed is four-class, including any breed the guide does not list.
 */
const ARBA_SIX_CLASS_RABBIT_BREEDS: ReadonlySet<string> = new Set([
  'american',
  'american chinchilla',
  'argente brun',
  'beveren',
  'blanc de hotot',
  'californian',
  "champagne d'argent",
  'checkered giant',
  'cinnamon',
  "creme d'argent",
  'english lop',
  'flemish giant',
  'french lop',
  'giant angora',
  'giant chinchilla',
  'new zealand',
  'palomino',
  'satin',
  'silver fox',
]);

/** Kim's class-count exceptions among the Mutt breed suggestions. */
const MUTT_BREED_SHOW_CLASS: Readonly<Record<string, ShowClassCount>> = {
  'mutt - meat type': 6,
  'mutt - pet type': 4,
  'mutt - giant type': 6,
  'mutt - wool type': 4,
};

/**
 * Show class count for a breed: 6 for a listed six-class rabbit breed, the Mutt exceptions, and a
 * missing breed (today's fallback); 4 for every other breed, including one not in the guide.
 */
export function showClassCountForBreed(breed: string | null | undefined): ShowClassCount {
  const key = (breed ?? '').trim().toLowerCase();
  if (!key) return 6;
  const mutt = MUTT_BREED_SHOW_CLASS[key];
  if (mutt) return mutt;
  return ARBA_SIX_CLASS_RABBIT_BREEDS.has(key) ? 6 : 4;
}

/** Breed suggestions offered first for every species, above the species list. */
export const MUTT_BREED_SUGGESTIONS = [
  'Mutt - Meat Type',
  'Mutt - Pet Type',
  'Mutt - Giant Type',
  'Mutt - Wool Type',
] as const;

/** English Angora varieties; French and Satin Angora are the same list per the guide. */
const ENGLISH_ANGORA_VARIETIES: readonly string[] = [
  'Black Pointed White',
  'Blue Pointed White',
  'Chocolate Pointed White',
  'Lilac Pointed White',
  'Blue Eyed White',
  'Ruby Eyed White',
  'Black Chinchilla',
  'Blue Chinchilla',
  'Chocolate Chinchilla',
  'Lilac Chinchilla',
  'Chestnut',
  'Chocolate Agouti',
  'Copper',
  'Lynx',
  'Opal',
  'Cream',
  'Fawn',
  'Red',
  'Black',
  'Blue',
  'Chocolate',
  'Lilac',
  'Sable Pearl',
  'Black Pearl',
  'Blue Pearl',
  'Chocolate Pearl',
  'Lilac Pearl',
  'Sable',
  'Seal',
  'Smoke Pearl',
  'Blue Tortoiseshell',
  'Chocolate Tortoiseshell',
  'Lilac Tortoiseshell',
  'Tortoiseshell',
  'Blue Steel',
  'Chocolate Steel',
  'Lilac Steel',
  'Steel',
];

/** French Lop varieties; Mini Lop is the same list per the guide. */
const FRENCH_LOP_VARIETIES: readonly string[] = [
  'Black Chinchilla',
  'Blue Chinchilla',
  'Chocolate Chinchilla',
  'Lilac Chinchilla',
  'Sable Chinchilla',
  'Smoke Pearl Chinchilla',
  'Black Chestnut Agouti',
  'Chocolate Chestnut Agouti',
  'Lynx',
  'Opal',
  'Black/Orange Tri-color',
  'Blue/Fawn Tri-color',
  'Chocolate/Orange Tri-color',
  'Lilac/Fawn Tri-color',
  'Cream',
  'Fawn',
  'Orange',
  'Red',
  'Black',
  'Blue',
  'Chocolate',
  'Lilac',
  'Blue Eyed White',
  'Ruby Eyed White',
  'Sable',
  'Black Sable Point',
  'Blue Sable Point',
  'Chocolate Sable Point',
  'Lilac Sable Point',
  'Seal',
  'Smoke Pearl',
  'Black Tortoise',
  'Blue Tortoise',
  'Chocolate Tortoise',
  'Lilac Tortoise',
  'Black Frosted Pearl',
  'Blue Frosted Pearl',
  'Chocolate Frosted Pearl',
  'Lilac Frosted Pearl',
  'Black Silver (Fox)',
  'Blue Silver (Fox)',
  'Brown Silver (Fox)',
  'Fawn Silver (Fox)',
  'Gold Tipped Black Steel',
  'Gold Tipped Blue Steel',
  'Gold Tipped Chocolate Steel',
  'Gold Tipped Lilac Steel',
  'Gold Tipped Sable Steel',
  'Gold Tipped Smoke Pearl Steel',
  'Silver Tipped Black Steel',
  'Silver Tipped Blue Steel',
  'Silver Tipped Chocolate Steel',
  'Silver Tipped Lilac Steel',
  'Silver Tipped Sable Steel',
  'Silver Tipped Smoke Pearl Steel',
];

/** ARBA rabbit registration varieties, one row per breed in the guide (53 breeds). */
export const ARBA_RABBIT_BREEDS: Readonly<Record<string, readonly string[]>> = {
  American: [
    'Blue',
    'White',
  ],
  'American Fuzzy Lop': [
    'Chestnut',
    'Chinchilla',
    'Chocolate Agouti',
    'Lynx',
    'Opal',
    'Squirrel',
    'Fawn',
    'Frosty',
    'Orange',
    'Black Pointed White',
    'Blue Pointed White',
    'Chocolate Pointed White',
    'Lilac Pointed White',
    'Black',
    'Blue',
    'Blue Eyed White',
    'Chocolate',
    'Lilac',
    'Ruby Eyed White',
    'Black Sable Point',
    'Blue Sable Point',
    'Chocolate Sable Point',
    'Lilac Sable Point',
    'Siamese Sable',
    'Siamese Smoke Pearl',
    'Black Tortoise Shell',
    'Blue Tortoise Shell',
    'Chocolate Tortoise Shell',
    'Lilac Tortoise Shell',
    'Black Otter',
    'Blue Otter',
    'Chocolate Otter',
    'Lilac Otter',
  ],
  'American Sable': ['Standard'],
  'English Angora': ENGLISH_ANGORA_VARIETIES,
  'French Angora': ENGLISH_ANGORA_VARIETIES,
  'Satin Angora': ENGLISH_ANGORA_VARIETIES,
  'Giant Angora': ['Chestnut', 'Ruby Eyed White'],
  'Argente Brun': ['Standard'],
  'Belgian Hare': ['Rufus', 'Black Tan', 'Blue Tan', 'Chocolate Tan', 'Lilac Tan'],
  Beveren: ['Black', 'Blue', 'White'],
  'Blanc de Hotot': ['Standard'],
  'Blue Holicer': ['Standard'],
  'Britannia Petite': [
    'Black',
    'Blue Eyed White',
    'Chestnut Agouti',
    'Black Himalayan',
    'Blue Himalayan',
    'Chocolate Himalayan',
    'Lilac Himalayan',
    'Black Otter',
    'Blue Otter',
    'Chocolate Otter',
    'Lilac Otter',
    'Ruby Eyed White',
    'Sable Marten',
    'Siamese Sable',
    'Black Tortoise Shell',
    'Blue Tortoise Shell',
    'Chocolate Tortoise Shell',
    'Lilac Tortoise Shell',
  ],
  Californian: ['Standard'],
  "Champagne d'Argent": ['Standard'],
  'Checkered Giant': ['Black', 'Blue'],
  'American Chinchilla': ['Standard'],
  'Giant Chinchilla': ['Standard'],
  'Standard Chinchilla': ['Standard'],
  Cinnamon: ['Standard'],
  "Creme d'Argent": ['Standard'],
  'Czech Frosty': ['Standard'],
  Dutch: [
    'Black',
    'Blue',
    'Chinchilla',
    'Chocolate',
    'Golden Yellow',
    'Gray',
    'Lilac',
    'Steel',
    'Tortoise',
  ],
  'Dwarf Hotot': ['Black', 'Blue', 'Chocolate', 'Lilac'],
  'Dwarf Papillon': [
    'Black',
    'Blue',
    'Chocolate',
    'Lilac',
    'Black Tortoise',
    'Blue Tortoise',
    'Chocolate Tortoise',
    'Lilac Tortoise',
  ],
  'English Spot': [
    'Black',
    'Blue',
    'Chocolate',
    'Gold',
    'Gray',
    'Lilac',
    'Black Tortoise',
    'Blue Tortoise',
    'Chocolate Tortoise',
    'Lilac Tortoise',
  ],
  'Flemish Giant': ['Black', 'Blue', 'Fawn', 'Light Gray', 'Sandy', 'Steel Gray', 'White'],
  'Florida White': ['Standard'],
  Harlequin: [
    'Black Japanese',
    'Blue Japanese',
    'Chocolate Japanese',
    'Lilac Japanese',
    'Black Magpie',
    'Blue Magpie',
    'Chocolate Magpie',
    'Lilac Magpie',
  ],
  Havana: ['Black', 'Blue', 'Chocolate', 'Lilac', 'Broken Black', 'Broken Blue', 'Broken Chocolate', 'Broken Lilac'],
  Himalayan: ['Black', 'Blue', 'Chocolate', 'Lilac'],
  'Holland Lop': [
    'Chestnut Agouti',
    'Chocolate Agouti',
    'Chinchilla',
    'Chocolate Chinchilla',
    'Lynx',
    'Opal',
    'Squirrel',
    'Black/Orange Tri-color',
    'Blue/Cream Tri-color',
    'Chocolate/Orange Tri-color',
    'Lilac/Cream Tri-color',
    'Cream',
    'Frosty',
    'Orange',
    'Red',
    'Black Pointed White',
    'Blue Pointed White',
    'Chocolate Pointed White',
    'Lilac Pointed White',
    'Black',
    'Blue',
    'Chocolate',
    'Lilac',
    'Blue Eyed White',
    'Ruby Eyed White',
    'Black Sable Point',
    'Blue Sable Point',
    'Chocolate Sable Point',
    'Lilac Sable Point',
    'Siamese Sable',
    'Seal',
    'Smoke Pearl',
    'Black Tortoise',
    'Blue Tortoise',
    'Chocolate Tortoise',
    'Lilac Tortoise',
    'Black Otter',
    'Blue Otter',
    'Chocolate Otter',
    'Lilac Otter',
    'Gold Tipped Black Steel',
    'Gold Tipped Blue Steel',
    'Gold Tipped Chocolate Steel',
    'Gold Tipped Lilac Steel',
    'Silver Tipped Black Steel',
    'Silver Tipped Blue Steel',
    'Silver Tipped Chocolate Steel',
    'Silver Tipped Lilac Steel',
  ],
  'Jersey Wooly': [
    'Chestnut',
    'Chinchilla',
    'Opal',
    'Squirrel',
    'Orange',
    'Black Pointed White',
    'Blue Pointed White',
    'Chocolate Pointed White',
    'Lilac Pointed White',
    'Black',
    'Blue',
    'Blue Eyed White',
    'Chocolate',
    'Lilac',
    'Ruby Eyed White',
    'Black Tortoise Shell',
    'Blue Tortoise Shell',
    'Chocolate Tortoise Shell',
    'Lilac Tortoise Shell',
    'Sable Point',
    'Seal',
    'Siamese Sable',
    'Smoke Pearl',
    'Black Otter',
    'Blue Otter',
    'Chocolate Otter',
    'Lilac Otter',
    'Sable Marten',
    'Black Silver Marten',
    'Blue Silver Marten',
    'Chocolate Silver Marten',
    'Lilac Silver Marten',
    'Smoke Pearl Marten',
  ],
  Lilac: ['Standard'],
  Lionhead: [
    'Black',
    'Chocolate',
    'Ruby Eyed White',
    'Seal',
    'Siamese Sable',
    'Smoke Pearl',
    'Black Tortoise',
    'Blue Tortoise',
    'Chocolate Tortoise',
    'Lilac Tortoise',
  ],
  'English Lop': [
    'Black Chinchilla',
    'Blue Chinchilla',
    'Chocolate Chinchilla',
    'Lilac Chinchilla',
    'Sable Chinchilla',
    'Smoke Pearl Chinchilla',
    'Black Chestnut Agouti',
    'Chocolate Chestnut Agouti',
    'Lynx',
    'Opal',
    'Black/Orange Tri-color',
    'Blue/Fawn Tri-color',
    'Chocolate/Orange Tri-color',
    'Lilac/Fawn Tri-color',
    'Cream',
    'Fawn',
    'Orange',
    'Red',
    'Black',
    'Blue',
    'Chocolate',
    'Lilac',
    'Blue Eyed White',
    'Ruby Eyed White',
    'Sable',
    'Black Sable Point',
    'Blue Sable Point',
    'Chocolate Sable Point',
    'Lilac Sable Point',
    'Seal',
    'Smoke Pearl',
    'Black Tortoise',
    'Blue Tortoise',
    'Chocolate Tortoise',
    'Lilac Tortoise',
    'Black Otter',
    'Blue Otter',
    'Chocolate Otter',
    'Lilac Otter',
    'Black Frosted Pearl',
    'Blue Frosted Pearl',
    'Chocolate Frosted Pearl',
    'Lilac Frosted Pearl',
    'Black Silver (Fox)',
    'Blue Silver (Fox)',
    'Brown Silver (Fox)',
    'Fawn Silver (Fox)',
    'Gold Tipped Black Steel',
    'Gold Tipped Blue Steel',
    'Gold Tipped Chocolate Steel',
    'Gold Tipped Lilac Steel',
    'Gold Tipped Sable Steel',
    'Gold Tipped Smoke Pearl Steel',
    'Silver Tipped Black Steel',
    'Silver Tipped Blue Steel',
    'Silver Tipped Chocolate Steel',
    'Silver Tipped Lilac Steel',
    'Silver Tipped Sable Steel',
    'Silver Tipped Smoke Pearl',
    'Steel',
  ],
  'French Lop': FRENCH_LOP_VARIETIES,
  'Mini Lop': FRENCH_LOP_VARIETIES,
  'Mini Californian': ['Standard'],
  'Mini Rex': [
    'Black',
    'Blue',
    'Blue Eyed White',
    'Chocolate',
    'Lilac',
    'White',
    'Sable',
    'Sable Point',
    'Seal',
    'Smoke Pearl',
    'Black Tortoise',
    'Blue Tortoise',
    'Chocolate Tortoise',
    'Lilac Tortoise',
    'Amber',
    'Castor',
    'Chinchilla',
    'Lynx',
    'Opal',
    'Black Otter',
    'Blue Otter',
    'Chocolate Otter',
    'Lilac Otter',
    'Sable Marten',
    'Black Silver Marten',
    'Blue Silver Marten',
    'Chocolate Silver Marten',
    'Lilac Silver Marten',
    'Smoke Pearl Marten',
    'Black Himalayan',
    'Blue Himalayan',
    'Chocolate Himalayan',
    'Lilac Himalayan',
    'Red',
    'Black/Orange Tri-color',
    'Blue/Fawn Tri-color',
    'Chocolate/Orange Tri-color',
    'Lilac/Fawn Tri-color',
  ],
  'Mini Satin': [
    'Black',
    'Blue',
    'Chinchilla',
    'Chocolate',
    'Chocolate Agouti',
    'Copper',
    'Black Himalayan',
    'Blue Himalayan',
    'Chocolate Himalayan',
    'Lilac Himalayan',
    'Lilac',
    'Lynx',
    'Opal',
    'Black Otter',
    'Blue Otter',
    'Chocolate Otter',
    'Lilac Otter',
    'Red',
    'Sable',
    'Black Siamese',
    'Blue Siamese',
    'Chocolate Siamese',
    'Lilac Siamese',
    'Black Silver Marten',
    'Blue Silver Marten',
    'Chocolate Silver Marten',
    'Lilac Silver Marten',
    'Smoke Pearl',
    'Squirrel',
    'Black Tortoise',
    'Blue Tortoise',
    'Chocolate Tortoise',
    'Lilac Tortoise',
    'White',
  ],
  'Netherland Dwarf': [
    'Black',
    'Blue',
    'Chocolate',
    'Lilac',
    'Blue Eyed White',
    'Ruby Eyed White',
    'Black Sable Point',
    'Blue Sable Point',
    'Chocolate Sable Point',
    'Lilac Sable Point',
    'Siamese Sable',
    'Siamese Smoke Pearl',
    'Black Tortoise Shell',
    'Blue Tortoise Shell',
    'Chocolate Tortoise Shell',
    'Lilac Tortoise Shell',
    'Chestnut',
    'Chinchilla',
    'Chocolate Agouti',
    'Lynx',
    'Opal',
    'Squirrel',
    'Black Fox',
    'Blue Fox',
    'Chocolate Fox',
    'Lilac Fox',
    'Black Otter',
    'Blue Otter',
    'Chocolate Otter',
    'Lilac Otter',
    'Sable Marten',
    'Black Silver Marten',
    'Blue Silver Marten',
    'Chocolate Silver Marten',
    'Lilac Silver Marten',
    'Smoke Pearl Marten',
    'Black Tan',
    'Blue Tan',
    'Chocolate Tan',
    'Lilac Tan',
    'Fawn',
    'Black Himalayan',
    'Blue Himalayan',
    'Chocolate Himalayan',
    'Lilac Himalayan',
    'Agouti Lutino',
    'Orange Lutino',
    'Orange',
    'Gold Tipped Black Steel',
    'Gold Tipped Blue Steel',
    'Gold Tipped Chocolate Steel',
    'Gold Tipped Lilac Steel',
    'Silver Tipped Black Steel',
    'Silver Tipped Blue Steel',
    'Silver Tipped Chocolate Steel',
    'Silver Tipped Lilac Steel',
  ],
  'New Zealand': ['Black', 'Blue', 'Red', 'White', 'Broken Black', 'Broken Blue', 'Broken Red'],
  Palomino: ['Golden', 'Lynx'],
  Polish: ['Black', 'Blue', 'Chocolate', 'Lilac', 'Blue Eyed White', 'Ruby Eyed White', 'Broken Black', 'Broken Blue', 'Broken Chocolate', 'Broken Lilac'],
  Rex: [
    'Amber',
    'Black',
    'Blue',
    'Black/Orange Tri-color',
    'Blue/Fawn Tri-color',
    'Chocolate/Orange Tri-color',
    'Lilac/Fawn Tri-color',
    'Castor',
    'Chinchilla',
    'Chocolate',
    'Black Himalayan',
    'Blue Himalayan',
    'Chocolate Himalayan',
    'Lilac Himalayan',
    'Lilac',
    'Lynx',
    'Opal',
    'Black Otter',
    'Blue Otter',
    'Chocolate Otter',
    'Lilac Otter',
    'Red',
    'Sable',
    'Seal',
    'White',
  ],
  Rhinelander: ['Black', 'Blue'],
  Satin: [
    'Black',
    'Blue',
    'Chinchilla',
    'Chocolate',
    'Copper',
    'Black Himalayan',
    'Blue Himalayan',
    'Chocolate Himalayan',
    'Lilac Himalayan',
    'Lilac',
    'Black Otter',
    'Blue Otter',
    'Chocolate Otter',
    'Lilac Otter',
    'Red',
    'Black Siamese',
    'Blue Siamese',
    'Chocolate Siamese',
    'Lilac Siamese',
    'White',
  ],
  Silver: ['Black', 'Brown', 'Fawn'],
  'Silver Fox': ['Black', 'Chocolate'],
  'Silver Marten': ['Black', 'Blue', 'Chocolate', 'Lilac', 'Sable'],
  Tan: ['Black', 'Blue', 'Chocolate', 'Lilac'],
  Thrianta: ['Standard'],
};

/** ARBA cavy registration varieties, one row per breed in the guide (13 breeds). */
const ARBA_CAVY_BREEDS: Readonly<Record<string, readonly string[]>> = {
  Abyssinian: [
    'Self',
    'Agouti',
    'Brindle',
    'Roan',
    'Ticked Solid',
    'Marked',
    'Tan Pattern',
    'Cal Pattern',
  ],
  'Abyssinian Satin': [
    'Self',
    'Agouti',
    'Brindle',
    'Roan',
    'Ticked Solid',
    'Marked',
    'Tan Pattern',
    'Cal Pattern',
  ],
  American: [
    'Beige',
    'Black',
    'Blue',
    'Chocolate',
    'Cream',
    'Gold',
    'Lilac',
    'Orange',
    'Red',
    'Slate',
    'White',
    'Brindle',
    'Roan',
    'Dilute Solid',
    'Golden Solid',
    'Silver Solid',
    'Dilute Agouti',
    'Golden Agouti',
    'Silver Agouti',
    'Broken Color',
    'Dalmatian',
    'Dutch',
    'Himalayan',
    'Tortoise Shell',
    'Tortoise Shell and White',
    'Marten',
    'Otter',
    'Tan',
    'Cal Pattern',
  ],
  'American Satin': [
    'Black',
    'Cream',
    'Orange',
    'Red',
    'White',
    'Any Other Self',
    'Agouti',
    'Intermixed Solids',
    'Ticked Solids',
    'Broken Color and Tortoise Shell',
    'Any Other Marked',
    'Tan Pattern',
    'Cal Pattern',
  ],
  Coronet: [
    'Self',
    'Agouti',
    'Broken Color',
    'Tortoise Shell and White',
    'Any Other Variety',
    'Tan Pattern',
    'Cal Pattern',
  ],
  Peruvian: [
    'Self',
    'Agouti',
    'Broken Color',
    'Tortoise Shell and White',
    'Any Other Variety',
    'Tan Pattern',
    'Cal Pattern',
  ],
  'Peruvian Satin': [
    'Self',
    'Agouti',
    'Broken Color',
    'Tortoise Shell and White',
    'Any Other Variety',
    'Tan Pattern',
    'Cal Pattern',
  ],
  Silkie: [
    'Self',
    'Agouti',
    'Broken Color',
    'Tortoise Shell and White',
    'Any Other Variety',
    'Tan Pattern',
    'Cal Pattern',
  ],
  'Silkie Satin': [
    'Self',
    'Agouti',
    'Broken Color',
    'Tortoise Shell and White',
    'Any Other Variety',
    'Tan Pattern',
    'Cal Pattern',
  ],
  Teddy: [
    'Black',
    'Red',
    'Any Other Self',
    'Agouti',
    'Intermixed Solids',
    'Ticked Solids',
    'Broken Color',
    'Tortoise Shell and White',
    'Any Other Marked',
    'Tan Pattern',
    'Cal Pattern',
  ],
  'Teddy Satin': [
    'Self',
    'Agouti',
    'Solid',
    'Broken Color',
    'Tortoise Shell and White',
    'Any Other Marked',
    'Tan Pattern',
    'Cal Pattern',
  ],
  Texel: [
    'Self',
    'Agouti',
    'Broken Color',
    'Tortoise Shell and White',
    'Any Other Variety',
    'Tan Pattern',
    'Cal Pattern',
  ],
  'White Crested': [
    'Black',
    'Red',
    'Any Other Self',
    'Agouti',
    'Brindle',
    'Ticked Solid',
    'Marked',
    'Tan Pattern',
    'Cal Pattern',
  ],
};

/**
 * Breeds whose guide line says a broken animal registers as `Broken <color>`. Their arrays keep
 * only the named bases; the broken offers are derived. Havana, New Zealand and Polish list their
 * broken varieties explicitly and are therefore not in this set.
 */
const ARBA_BREEDS_WITH_BROKEN: ReadonlySet<string> = new Set([
  'American',
  'American Fuzzy Lop',
  'French Angora',
  'Satin Angora',
  'Britannia Petite',
  'Holland Lop',
  'Jersey Wooly',
  'English Lop',
  'French Lop',
  'Mini Lop',
  'Mini Rex',
  'Mini Satin',
  'Netherland Dwarf',
  'Rex',
  'Satin',
]);

function isRabbitSpecies(speciesName: string): boolean {
  return /rabbit/i.test(speciesName);
}

function isCavySpecies(speciesName: string): boolean {
  return /guinea|cavy|cavies/i.test(speciesName);
}

/** True when the variety names a broken animal (`Broken <color>` or bare "Broken"). */
export function isBrokenVariety(variety: string): boolean {
  const value = variety.trim().toLowerCase();
  return value === 'broken' || value.startsWith('broken ');
}

/** A tri-color variety; the guide never derives `Broken <tri-color>`. */
function isTriColor(variety: string): boolean {
  return /tri-?colou?r/i.test(variety);
}

/** The named breeds and varieties for a species; empty for a species with no ARBA list. */
export function arbaBreedsForSpecies(speciesName: string): Readonly<Record<string, readonly string[]>> {
  if (isRabbitSpecies(speciesName)) return ARBA_RABBIT_BREEDS;
  if (isCavySpecies(speciesName)) return ARBA_CAVY_BREEDS;
  return {};
}

/** Breed-list keys for a species, with the mutt types first and no duplicates. */
export function breedSuggestionsForSpecies(
  speciesName: string,
  fallbackBreeds: readonly string[] = []
): string[] {
  const table = arbaBreedsForSpecies(speciesName);
  const named = Object.keys(table);
  const base = named.length > 0 ? named : fallbackBreeds;
  const out: string[] = [];
  const seen = new Set<string>();
  for (const breed of [...MUTT_BREED_SUGGESTIONS, ...base]) {
    const key = breed.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(breed);
  }
  return out;
}

/** `Broken <base>` offers for a breed's named varieties, skipping tri-colors and explicit brokens. */
function brokenVarietySuggestions(varieties: readonly string[]): string[] {
  const out: string[] = [];
  for (const variety of varieties) {
    if (isBrokenVariety(variety) || isTriColor(variety)) continue;
    out.push(`${ARBA_BROKEN_PREFIX} ${variety}`);
  }
  return out;
}

/**
 * Variety suggestions for one breed: the named varieties, then `Broken <base>` offers when ARBA
 * marks that breed as broken-capable. Free text stays available in the editor.
 */
export function suggestVarietiesForBreed(speciesName: string, breed: string): string[] {
  const table = arbaBreedsForSpecies(speciesName);
  const named = table[breed];
  if (!named) return [];
  const out = [...named];
  if (ARBA_BREEDS_WITH_BROKEN.has(breed)) {
    const seen = new Set(out.map((v) => v.trim().toLowerCase()));
    for (const offer of brokenVarietySuggestions(named)) {
      const key = offer.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(offer);
    }
  }
  return out;
}

/**
 * A Broken animal with two known, non-broken parents is worth a warning — never a block, because a
 * solid-looking carrier is possible. Pure string check; it does not read the genetics module.
 */
export function shouldWarnBrokenFromSolidParents(
  variety: string,
  sireVariety: string | undefined,
  damVariety: string | undefined
): boolean {
  if (!isBrokenVariety(variety)) return false;
  const sire = (sireVariety ?? '').trim();
  const dam = (damVariety ?? '').trim();
  if (!sire || !dam) return false;
  return !isBrokenVariety(sire) && !isBrokenVariety(dam);
}
