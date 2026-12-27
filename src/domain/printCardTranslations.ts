/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Static print-only labels for shareable pedigree cards and sale cards in
 * English, Spanish, French and German. Stored records and the app UI are never translated.
 * PART 2 — FOR AI / DEVELOPERS: Pure, offline dictionary and safe label replacement for
 * generated card markup (`src/domain/printCardTranslations.ts`). Zero DOM or network calls.
 */

import { escapeSafeHtml } from './inputSanitization';

export type PrintCardLanguage = 'en' | 'es' | 'fr' | 'de';

export const PRINT_CARD_LOCALES: readonly { readonly value: PrintCardLanguage; readonly label: string }[] =
  Object.freeze([
    { value: 'en', label: 'English' },
    { value: 'es', label: 'Español' },
    { value: 'fr', label: 'Français' },
    { value: 'de', label: 'Deutsch' },
  ]);

export interface PrintCardLabels {
  sire: string;
  dam: string;
  dob: string;
  weight: string;
  color: string;
  reg: string;
  tattoo: string;
  breed: string;
  variety: string;
  sex: string;
  breeder: string;
  owner: string;
  unknown: string;
  woolFiber: string;
  genotype: string;
  generated: string;
  unmarkedId: string;
  unspecifiedBreed: string;
  appLink: string;
  qrNote: string;
  lineageSummary: string;
  parents: string;
  grandparents: string;
  greatGrandparents: string;
  sireLine: string;
  damLine: string;
  generation: string;
  recorded: string;
  recordedAncestor: string;
  recordedAncestors: string;
  extendedAncestry: string;
  carrierDisclosures: string;
  notice: string;
  colorNotice: string;
  openSource: string;
  gcEligible: string;
  points: string;
  pedigreeCard: string;
  generationShort: string;
  shareable: string;
  available: string;
  reserved: string;
  hold: string;
  askingPrice: string;
  status: string;
  animalId: string;
  speciesVariety: string;
  parentsSireDam: string;
  lineageSummaryShort: string;
  showRegistry: string;
  disclosures: string;
  medicationHold: string;
  inquireAbout: string;
  location: string;
  updated: string;
  details: string;
  dobWeight: string;
  weightShort: string;
  coi: string;
}

const EN: PrintCardLabels = {
  sire: 'Sire',
  dam: 'Dam',
  dob: 'DOB',
  weight: 'Weight',
  color: 'Color',
  reg: 'Reg #',
  tattoo: 'Tattoo / Ear #',
  breed: 'Breed',
  variety: 'Variety',
  sex: 'Sex',
  breeder: 'Breeder',
  owner: 'Owner',
  unknown: 'Unknown',
  woolFiber: 'Wool / Fiber',
  genotype: 'Genotype',
  generated: 'Generated',
  unmarkedId: 'Unmarked ID',
  unspecifiedBreed: 'Unspecified Breed/Variety',
  appLink: 'App link',
  qrNote:
    'The QR code is a link into the app on the device that made this card. It is not a copy of the pedigree. This .HTML file carries the pedigree.',
  lineageSummary: '3-Generation Lineage Summary',
  parents: 'Parents (Gen 1)',
  grandparents: 'Grandparents (Gen 2)',
  greatGrandparents: 'Great-Grandparents (Gen 3)',
  sireLine: 'Sire Line',
  damLine: 'Dam Line',
  generation: 'Generation',
  recorded: 'recorded',
  recordedAncestor: 'recorded ancestor',
  recordedAncestors: 'recorded ancestors',
  extendedAncestry: 'Extended Ancestry',
  carrierDisclosures: 'Carrier Disclosures',
  notice: 'Notice',
  colorNotice:
    'Color genetics, Rufus intensity & genotype calculation is under development and incomplete (unverified).',
  openSource: 'Open-source offline pedigree record',
  gcEligible: 'GC Eligible',
  points: 'pts',
  pedigreeCard: 'Pedigree Card',
  generationShort: 'Gen',
  shareable: 'Shareable',
  available: 'Available',
  reserved: 'Reserved',
  hold: 'On Hold',
  askingPrice: 'Asking Price',
  status: 'Status',
  animalId: 'Animal / ID',
  speciesVariety: 'Species & Variety',
  parentsSireDam: 'Parents (Sire / Dam)',
  lineageSummaryShort: 'Lineage Summary',
  showRegistry: 'Show & Registry',
  disclosures: 'Disclosures',
  medicationHold: 'Medication Withdrawal Hold',
  inquireAbout: 'Inquire About',
  location: 'Location',
  updated: 'Updated',
  details: 'Details',
  dobWeight: 'DOB / Weight',
  weightShort: 'Wt',
  coi: 'COI',
};

export const PRINT_CARD_LABELS: Readonly<Record<PrintCardLanguage, PrintCardLabels>> = Object.freeze({
  en: EN,
  es: {
    sire: 'Padre',
    dam: 'Madre',
    dob: 'F. nac.',
    weight: 'Peso',
    color: 'Color',
    reg: 'Reg. n.º',
    tattoo: 'Tatuaje / n.º oreja',
    breed: 'Raza',
    variety: 'Variedad',
    sex: 'Sexo',
    breeder: 'Criador',
    owner: 'Propietario',
    unknown: 'Desconocido',
    woolFiber: 'Lana / fibra',
    genotype: 'Genotipo',
    generated: 'Generado',
    unmarkedId: 'Sin marca',
    unspecifiedBreed: 'Raza/variedad sin especificar',
    appLink: 'Enlace de la app',
    qrNote:
      'El código QR es un enlace a la app en el dispositivo que creó esta tarjeta. No es una copia del pedigrí. Este archivo .HTML contiene el pedigrí.',
    lineageSummary: 'Resumen de linaje de 3 generaciones',
    parents: 'Padres (Gen 1)',
    grandparents: 'Abuelos (Gen 2)',
    greatGrandparents: 'Bisabuelos (Gen 3)',
    sireLine: 'Línea paterna',
    damLine: 'Línea materna',
    generation: 'Generación',
    recorded: 'registrados',
    recordedAncestor: 'ancestro registrado',
    recordedAncestors: 'ancestros registrados',
    extendedAncestry: 'Ascendencia ampliada',
    carrierDisclosures: 'Divulgación de portadores',
    notice: 'Aviso',
    colorNotice:
      'La genética del color, la intensidad Rufus y el cálculo del genotipo están en desarrollo e incompletos (sin verificar).',
    openSource: 'Registro genealógico sin conexión de código abierto',
    gcEligible: 'Elegible GC',
    points: 'pts',
    pedigreeCard: 'Tarjeta de pedigrí',
    generationShort: 'Gen',
    shareable: 'Compartible',
    available: 'Disponible',
    reserved: 'Reservado',
    hold: 'En espera',
    askingPrice: 'Precio solicitado',
    status: 'Estado',
    animalId: 'Animal / ID',
    speciesVariety: 'Especie y variedad',
    parentsSireDam: 'Padres (Padre / Madre)',
    lineageSummaryShort: 'Resumen de linaje',
    showRegistry: 'Exposiciones y registro',
    disclosures: 'Divulgaciones',
    medicationHold: 'Espera por medicación',
    inquireAbout: 'Preguntar por',
    location: 'Ubicación',
    updated: 'Actualizado',
    details: 'Detalles',
    dobWeight: 'F. nac. / Peso',
    weightShort: 'Peso',
    coi: 'COI',
  },
  fr: {
    sire: 'Père',
    dam: 'Mère',
    dob: 'Date de naissance',
    weight: 'Poids',
    color: 'Couleur',
    reg: 'N° d’enregistrement',
    tattoo: 'Tatouage / n° d’oreille',
    breed: 'Race',
    variety: 'Variété',
    sex: 'Sexe',
    breeder: 'Éleveur',
    owner: 'Propriétaire',
    unknown: 'Inconnu',
    woolFiber: 'Laine / fibre',
    genotype: 'Génotype',
    generated: 'Généré',
    unmarkedId: 'Sans marque',
    unspecifiedBreed: 'Race/variété non précisée',
    appLink: 'Lien de l’application',
    qrNote:
      'Le code QR est un lien vers l’application sur l’appareil qui a créé cette carte. Ce n’est pas une copie du pédigrée. Ce fichier .HTML contient le pédigrée.',
    lineageSummary: 'Résumé de la lignée sur 3 générations',
    parents: 'Parents (Gén 1)',
    grandparents: 'Grands-parents (Gén 2)',
    greatGrandparents: 'Arrière-grands-parents (Gén 3)',
    sireLine: 'Lignée paternelle',
    damLine: 'Lignée maternelle',
    generation: 'Génération',
    recorded: 'enregistrés',
    recordedAncestor: 'ancêtre enregistré',
    recordedAncestors: 'ancêtres enregistrés',
    extendedAncestry: 'Ascendance élargie',
    carrierDisclosures: 'Mentions des porteurs',
    notice: 'Remarque',
    colorNotice:
      'La génétique de la couleur, l’intensité Rufus et le calcul du génotype sont en cours de développement et incomplets (non vérifiés).',
    openSource: 'Registre généalogique hors ligne open source',
    gcEligible: 'Éligible GC',
    points: 'pts',
    pedigreeCard: 'Carte de pédigrée',
    generationShort: 'Gén',
    shareable: 'Partageable',
    available: 'Disponible',
    reserved: 'Réservé',
    hold: 'En attente',
    askingPrice: 'Prix demandé',
    status: 'Statut',
    animalId: 'Animal / ID',
    speciesVariety: 'Espèce et variété',
    parentsSireDam: 'Parents (Père / Mère)',
    lineageSummaryShort: 'Résumé de la lignée',
    showRegistry: 'Expositions et registre',
    disclosures: 'Mentions',
    medicationHold: 'Délai après médicament',
    inquireAbout: 'Se renseigner sur',
    location: 'Localisation',
    updated: 'Mis à jour',
    details: 'Détails',
    dobWeight: 'Date de naissance / Poids',
    weightShort: 'Poids',
    coi: 'COI',
  },
  de: {
    sire: 'Vater',
    dam: 'Mutter',
    dob: 'Geburtsdatum',
    weight: 'Gewicht',
    color: 'Farbe',
    reg: 'Reg.-Nr.',
    tattoo: 'Tätowierung / Ohrmarke',
    breed: 'Rasse',
    variety: 'Varietät',
    sex: 'Geschlecht',
    breeder: 'Züchter',
    owner: 'Besitzer',
    unknown: 'Unbekannt',
    woolFiber: 'Wolle / Faser',
    genotype: 'Genotyp',
    generated: 'Erstellt',
    unmarkedId: 'Ohne Markierung',
    unspecifiedBreed: 'Rasse/Varietät nicht angegeben',
    appLink: 'App-Link',
    qrNote:
      'Der QR-Code ist ein Link zur App auf dem Gerät, auf dem diese Karte erstellt wurde. Er ist keine Kopie des Stammbaums. Diese .HTML-Datei enthält den Stammbaum.',
    lineageSummary: 'Ahnentafel-Zusammenfassung über 3 Generationen',
    parents: 'Eltern (Gen 1)',
    grandparents: 'Großeltern (Gen 2)',
    greatGrandparents: 'Urgroßeltern (Gen 3)',
    sireLine: 'Vaterlinie',
    damLine: 'Mutterlinie',
    generation: 'Generation',
    recorded: 'erfasst',
    recordedAncestor: 'erfasster Vorfahr',
    recordedAncestors: 'erfasste Vorfahren',
    extendedAncestry: 'Erweiterte Abstammung',
    carrierDisclosures: 'Trägerhinweise',
    notice: 'Hinweis',
    colorNotice:
      'Farbgenetik, Rufus-Intensität und Genotypberechnung sind in Entwicklung und unvollständig (ungeprüft).',
    openSource: 'Open-Source-Offline-Stammbaumregister',
    gcEligible: 'GC-fähig',
    points: 'Punkte',
    pedigreeCard: 'Stammbaumkarte',
    generationShort: 'Gen',
    shareable: 'Teilbar',
    available: 'Verfügbar',
    reserved: 'Reserviert',
    hold: 'Reserviert',
    askingPrice: 'Angebotspreis',
    status: 'Status',
    animalId: 'Tier / ID',
    speciesVariety: 'Art & Varietät',
    parentsSireDam: 'Eltern (Vater / Mutter)',
    lineageSummaryShort: 'Ahnentafel-Zusammenfassung',
    showRegistry: 'Ausstellungen & Register',
    disclosures: 'Hinweise',
    medicationHold: 'Wartezeit nach Medikament',
    inquireAbout: 'Anfragen zu',
    location: 'Standort',
    updated: 'Aktualisiert',
    details: 'Details',
    dobWeight: 'Geburtsdatum / Gewicht',
    weightShort: 'Gewicht',
    coi: 'COI',
  },
});

function isPrintCardLanguage(value: string | undefined): value is PrintCardLanguage {
  return value === 'en' || value === 'es' || value === 'fr' || value === 'de';
}

/** Returns a complete label set with English filling any missing or blank entry. */
export function getPrintCardLabels(locale?: string | PrintCardLanguage | null): PrintCardLabels {
  const lang: PrintCardLanguage =
    locale === 'en' || locale === 'es' || locale === 'fr' || locale === 'de' ? locale : 'en';
  const chosen = PRINT_CARD_LABELS[lang];
  const out = {} as PrintCardLabels;
  for (const key of Object.keys(EN) as (keyof PrintCardLabels)[]) {
    const value = chosen?.[key];
    out[key] = typeof value === 'string' && value.trim() ? value : EN[key];
  }
  return out;
}

export interface PrintCardLocalizationInput {
  readonly lang?: string | null;
  readonly labels?: Partial<PrintCardLabels> | null;
}

/**
 * Applies print-only labels to generated card HTML. Replacements target the generated tag and
 * attribute snippets only, so escaped animal names, breeder names and notes stay untouched.
 */
export function applyPrintCardLabels(
  html: string,
  input?: Partial<PrintCardLabels> | PrintCardLocalizationInput | null,
  localeInput?: string | null
): string {
  if (!html || !input) return html;
  const nested = 'labels' in input || 'lang' in input;
  const explicitLang = nested ? (input as PrintCardLocalizationInput).lang : localeInput;
  const lang: PrintCardLanguage =
    explicitLang === 'en' || explicitLang === 'es' || explicitLang === 'fr' || explicitLang === 'de'
      ? explicitLang
      : 'en';
  const L = getPrintCardLabels(lang);
  const supplied = nested ? (input as PrintCardLocalizationInput).labels : (input as Partial<PrintCardLabels>);
  if (supplied) {
    for (const key of Object.keys(EN) as (keyof PrintCardLabels)[]) {
      const value = supplied[key];
      if (typeof value === 'string' && value.trim()) L[key] = value;
    }
  }
  const e = escapeSafeHtml;
  let out = html;
  const swap = (from: string, to: string) => {
    if (from !== to && out.includes(from)) out = out.split(from).join(to);
  };

  swap('<html lang="en">', `<html lang="${lang}">`);

  // Shareable pedigree card labels
  swap('<title>Pedigree Card - ', `<title>${e(L.pedigreeCard)} - `);
  out = out.replace(
    /(<div class="card-sub">)Shareable (\d+)-Gen Pedigree Card(<\/div>)/g,
    (_match, open: string, depth: string, close: string) =>
      `${open}${e(L.shareable)} ${depth}-${e(L.generationShort)} ${e(L.pedigreeCard)}${close}`
  );
  swap('<div class="card-sub">Generated ', `<div class="card-sub">${e(L.generated)} `);
  out = out.replace(
    /(<div class="node-honors">)([\s\S]*?)(<\/div>)/g,
    (_match, open: string, inner: string, close: string) =>
      `${open}${inner.replace(/(^| &middot; )Reg /g, `$1${e(L.reg)} `)}${close}`
  );
  swap('<strong>DOB:</strong>', `<strong>${e(L.dob)}:</strong>`);
  swap('<strong>Weight:</strong>', `<strong>${e(L.weight)}:</strong>`);
  swap('<strong>Wool / Fiber:</strong>', `<strong>${e(L.woolFiber)}:</strong>`);
  swap('<strong>Genotype:</strong>', `<strong>${e(L.genotype)}:</strong>`);
  swap('<div class="qr-label">App link</div>', `<div class="qr-label">${e(L.appLink)}</div>`);
  swap(
    'The QR code is a link into the app on the device that made this card. It is not a copy of the pedigree. This .HTML file carries the pedigree.',
    e(L.qrNote)
  );
  swap(
    '<div class="section-title">3-Generation Lineage Summary</div>',
    `<div class="section-title">${e(L.lineageSummary)}</div>`
  );
  swap('aria-label="3-Generation Lineage Summary"', `aria-label="${e(L.lineageSummary)}"`);
  swap('<div class="col-head">Parents (Gen 1)</div>', `<div class="col-head">${e(L.parents)}</div>`);
  swap(
    '<div class="col-head">Grandparents (Gen 2)</div>',
    `<div class="col-head">${e(L.grandparents)}</div>`
  );
  swap(
    '<div class="col-head">Great-Grandparents (Gen 3)</div>',
    `<div class="col-head">${e(L.greatGrandparents)}</div>`
  );
  swap('<div class="node-empty">Unknown</div>', `<div class="node-empty">${e(L.unknown)}</div>`);
  swap('<span class="deep-role">Sire Line</span>', `<span class="deep-role">${e(L.sireLine)}</span>`);
  swap('<span class="deep-role">Dam Line</span>', `<span class="deep-role">${e(L.damLine)}</span>`);
  swap('<span class="badge accent">Reg: ', `<span class="badge accent">${e(L.reg)}: `);
  swap('<span class="badge accent">GC Eligible</span>', `<span class="badge accent">${e(L.gcEligible)}</span>`);
  swap('<strong>Carrier Disclosures:</strong>', `<strong>${e(L.carrierDisclosures)}:</strong>`);
  swap('<strong>Notice:</strong>', `<strong>${e(L.notice)}:</strong>`);
  swap(
    'Color genetics, Rufus intensity &amp; genotype calculation is under development and incomplete (unverified).',
    e(L.colorNotice)
  );
  swap('<span>Open-source offline pedigree record</span>', `<span>${e(L.openSource)}</span>`);
  out = out.replace(
    /<div class="node(?: empty)? (sire|dam)">([\s\S]*?)<div class="node-role">[^<]*<\/div>/g,
    (match, side: string) =>
      match.replace(
        /<div class="node-role">[^<]*<\/div>/,
        `<div class="node-role">${e(side === 'sire' ? L.sire : L.dam)}</div>`
      )
  );
  out = out.replace(
    /(<span class="badge accent">)(\d+) pts(<\/span>)/g,
    (_match, open: string, count: string, close: string) => `${open}${count} ${e(L.points)}${close}`
  );
  out = out.replace(
    /<h4>Generation (\d+) \((\d+) recorded\)<\/h4>/g,
    (_match, generation: string, count: string) =>
      `<h4>${e(L.generation)} ${generation} (${count} ${e(L.recorded)})</h4>`
  );
  out = out.replace(
    /<summary>Extended Ancestry \(Gen 4&ndash;(\d+): (\d+) recorded ancestor(s)?\)<\/summary>/g,
    (_match, depth: string, count: string) =>
      `<summary>${e(L.extendedAncestry)} (Gen 4&ndash;${depth}: ${count} ${
        count === '1' ? e(L.recordedAncestor) : e(L.recordedAncestors)
      })</summary>`
  );

  // Breeder showcase / sale card labels
  swap('<div class="ped-role">Sire</div>', `<div class="ped-role">${e(L.sire)}</div>`);
  swap('<div class="ped-role">Dam</div>', `<div class="ped-role">${e(L.dam)}</div>`);
  swap('<span>Lineage Summary</span>', `<span>${e(L.lineageSummaryShort)}</span>`);
  swap('<strong>Show &amp; Registry:</strong>', `<strong>${e(L.showRegistry)}:</strong>`);
  swap('<strong>Disclosures:</strong>', `<strong>${e(L.disclosures)}:</strong>`);
  swap(
    '<strong>Medication Withdrawal Hold:</strong>',
    `<strong>${e(L.medicationHold)}:</strong>`
  );
  swap('<strong>Breeder:</strong>', `<strong>${e(L.breeder)}:</strong>`);
  swap('<strong>Location:</strong>', `<strong>${e(L.location)}:</strong>`);
  swap('<span class="badge avail">Available</span>', `<span class="badge avail">${e(L.available)}</span>`);
  swap('<span class="badge reserved">Reserved</span>', `<span class="badge reserved">${e(L.reserved)}</span>`);
  swap('<span class="badge hold">On Hold</span>', `<span class="badge hold">${e(L.hold)}</span>`);
  swap('<td>Available</td>', `<td>${e(L.available)}</td>`);
  swap('<td>Reserved</td>', `<td>${e(L.reserved)}</td>`);
  swap('<td>On Hold</td>', `<td>${e(L.hold)}</td>`);
  swap('<span class="badge">DOB ', `<span class="badge">${e(L.dob)} `);
  swap('<span class="badge">Wt ', `<span class="badge">${e(L.weightShort)} `);
  swap('<th>Animal / ID</th>', `<th>${e(L.animalId)}</th>`);
  swap('<th>Species &amp; Variety</th>', `<th>${e(L.speciesVariety)}</th>`);
  swap('<th>Sex</th>', `<th>${e(L.sex)}</th>`);
  swap('<th>DOB / Weight</th>', `<th>${e(L.dobWeight)}</th>`);
  swap('<th>Parents (Sire / Dam)</th>', `<th>${e(L.parentsSireDam)}</th>`);
  swap('<th>COI</th>', `<th>${e(L.coi)}</th>`);
  swap('<th>Asking Price</th>', `<th>${e(L.askingPrice)}</th>`);
  swap('<th>Status</th>', `<th>${e(L.status)}</th>`);
  swap('<div class="qr-label">Details</div>', `<div class="qr-label">${e(L.details)}</div>`);
  swap(' &middot; Updated ', ` &middot; ${e(L.updated)} `);
  out = out.replace(
    /(<a class="inquire-btn" href="[^"]*">)Inquire About /g,
    (_match, open: string) => `${open}${e(L.inquireAbout)} `
  );
  return out;
}
