/** @license AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: Species genetics specifications: loci, alleles, inheritance modes, variety presets, phenotype classification, pairing alerts and Punnett outcomes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */
import { Animal, BiologicalSex } from '../models';
import { getSpeciesPack } from '../models/speciesPack.interface';
type InheritanceMode = 'autosomal' | 'x_linked' | 'incomplete_dominant' | 'codominant';
export interface LocusDefinition { locus:string;name:string;alleles:string[];inheritanceMode?:InheritanceMode;description:string;}
interface VarietyPresetOption { locus:string;suggestedAlleles:string;label:string;explanation:string;}
export interface VarietyPresetDefinition { variety:string;conservativeGenotype:string;optionalConfirmations?:VarietyPresetOption[];note?:string;}
export interface LocusOutcomeEntry { genotype:string;probabilityPercent:number;hasUnknownCarrier:boolean;displayLabel?:string;}
export interface LocusPunnettOutcome { locus:string;locusName:string;inheritanceMode?:InheritanceMode;sirePair:string;damPair:string;outcomes:LocusOutcomeEntry[];sexSplitOutcomes?:{ male:LocusOutcomeEntry[];female:LocusOutcomeEntry[] };uncertaintyNote?:string;}
export interface BreedingGeneticAlert { severity:'danger' | 'warning' | 'info';title:string;detail:string;locus?:string;}
export interface SpeciesGeneticsSpec { speciesKey:string;displayName:string;aliases:string[];loci:LocusDefinition[];corePhenotypeLoci:string[];varietyPresets:VarietyPresetDefinition[];supportsRufusIntensity?:boolean;classifyPhenotype:(loci:Record<string,string>,sex?:BiologicalSex) => string;evaluatePairingAlerts?:(breakdownsByLocus:Map<string,LocusPunnettOutcome>,sire:Animal,dam:Animal) => BreedingGeneticAlert[];}
type LocusRow = [string,string,string[],string,InheritanceMode?];
const loci=(rows:LocusRow[]):LocusDefinition[]=>rows.map(([locus,name,alleles,description,inheritanceMode])=>({locus,name,alleles,...(inheritanceMode?{inheritanceMode}:{}),description}));
type PresetRow = [string,string,VarietyPresetOption[]?,string?];
const presets=(rows:PresetRow[]):VarietyPresetDefinition[]=>rows.map(([variety,conservativeGenotype,optionalConfirmations,note])=>({variety,conservativeGenotype,...(optionalConfirmations?{optionalConfirmations}:{}),...(note?{note}:{})}));
const RABBIT_COLOR_LOCI = loci([
['A','Agouti',['A','at','a'],'A = Agouti/Red/Chestnut, at = Tan/Otter/Silver Marten, a = Self (Black/Blue/Chocolate)'],
['B','Black / Brown',['B','b'],'B = Black pigment base, b = Chocolate/Brown pigment base'],
['C','Color / Fullness',['C','chd','chl','ch','c'],'C = Full color, chd = Chinchilla, chl = Sable/Seal, ch = Himalayan/Pointed, c = REW'],
['D','Dense / Dilute',['D','d'],'D = Dense pigment (Red/Black/Chocolate), d = Dilute (Fawn/Blue/Lilac)'],
['E','Extension',['Es','E','ej','e'],'Es = Steel, E = Normal extension, ej = Harlequin/Japanese, e = Non-extension red/orange/tort'],
['W','Wide Band',['W','w'],'W = Normal agouti band, w = Wide-band red belly/undercolor (ww verified separately from Rufus depth)'],
['En','English / Broken',['En','en'],'Enen = Broken pattern, EnEn = Charlie (megacolon risk), enen = Solid coat','incomplete_dominant'],
['V','Vienna',['V','v'],'VV = Non-Vienna, Vv = Vienna carrier (blue-eyed marks), vv = Blue-Eyed White (BEW)'],
['Du','Dutch',['Du','du'],'Du = Non-Dutch solid, du = Dutch belted markings'],
]);
const WIDE_BAND_CONFIRM_OPTION: VarietyPresetOption = { locus: 'W', suggestedAlleles: 'ww', label: 'Confirm Wide-Band (ww)', explanation: 'Many show Reds are Ww or WW with Rufus polygenes rather than true ww. Only check if Wide-Band (ww) is proven by pedigree or test breeding.' };
const RABBIT_VARIETY_PRESET_DEFS = presets([
['Red','A_ B_ C_ D_ ee __',[WIDE_BAND_CONFIRM_OPTION],'Rufus intensity is tracked separately on the profile selector.'],
['New Zealand Red','A_ B_ C_ D_ ee __',[WIDE_BAND_CONFIRM_OPTION],'Leaves Wide-Band (__ / W) open unless confirmed ww.'],
['Broken Red','A_ B_ C_ D_ ee __ Enen',[WIDE_BAND_CONFIRM_OPTION]],
['White','__ __ cc __ __'],
['Ruby-Eyed White (REW)','__ __ cc __ __'],
['Blue-Eyed White (BEW)','__ __ __ __ __ vv'],
['Black','aa B_ C_ D_ E_'],
['Broken','A_ B_ C_ D_ E_ Enen'],
['Chestnut','A_ B_ C_ D_ E_ W_'],
['Chocolate','aa bb C_ D_ E_'],
['Blue','aa B_ C_ dd E_'],
['Fawn','A_ B_ C_ dd ee __',[WIDE_BAND_CONFIRM_OPTION]],
['Chinchilla','A_ B_ chd_ D_ E_'],
['Black Otter','at_ B_ C_ D_ E_'],
['Siamese Sable','aa B_ chl_ D_ E_'],
['Californian / Himalayan','aa B_ chch D_ E_'],
['Dutch','aa B_ C_ D_ E_ dudu'],
['Harlequin','A_ B_ C_ D_ ej_'],
]);
const CAT_COLOR_LOCI = loci([
['A','Agouti / Tabby',['A','a'],'A = Tabby expressed, a = Solid non-agouti'],
['B','Black / Chocolate / Cinnamon',['B','b','b1'],'B = Black, b = Chocolate, b1 = Cinnamon'],
['C','Colorpoint / Albino',['C','cb','cs','c'],'C = Full, cb = Burmese sepia, cs = Siamese point, cbcs = Mink, c = Albino'],
['D','Dense / Dilute',['D','d'],'D = Dense, d = Dilute (Blue, Lilac, Fawn, Cream)'],
['O','Red / Orange (X-Linked)',['O','o'],'X-linked: O = Red/Orange, o = Non-Red. Oo females produce Tortoiseshell / Calico; males carry 1 allele (OY / oY).','x_linked'],
['W','White / Spotting',['W','Ws','w'],'W = Dominant White, Ws = White Spotting / Bicolor, w = Solid'],
['Ta','Tabby Pattern',['Ta','Mc','mc'],'Ta = Ticked, Mc = Mackerel, mc = Classic blotched'],
['I','Inhibitor (Silver / Smoke)',['I','i'],'I = Silver/Smoke undercoat, i = Non-silver'],
]);
const DOG_COLOR_LOCI = loci([
['A','Agouti',['ay','aw','at','a'],'ay = Sable/Fawn, aw = Wolf Sable, at = Tan Points, a = Recessive Black'],
['K','Dominant Black / Brindle',['KB','kbr','ky'],'KB = Dominant Black, kbr = Brindle, kyky = Expresses A locus'],
['E','Extension',['Em','Eg','E','e'],'Em = Mask, E = Normal, ee = Recessive Red/Cream (epistatic over K/A)'],
['B','Black / Liver (Brown)',['B','b'],'B = Black nose/coat pigment, b = Liver/Chocolate'],
['D','Dense / Dilute',['D','d'],'D = Dense, d = Dilute (Blue / Isabella)'],
['M','Merle',['M','m'],'Mm = Merle pattern, MM = Double Merle (deafness/eye risk), mm = Non-merle','incomplete_dominant'],
['S','White Spotting',['S','si','sp'],'S = Solid, si = Irish Spotting, sp = Piebald'],
['H','Harlequin (Merle Mod.)',['H','h'],'Hh on Merle lightens background to white'],
['I','Phaeomelanin Intensity',['I','i'],'I = Rich Red/Fawn, ii = Cream/White'],
]);
const GOAT_COLOR_LOCI = loci([
['A','Agouti (Codominant)',['Awt','Ab','As','At','A','a'],'Awt = White/Tan, Ab = Badgerface, As = Swiss Markings, At = Black & Tan, A = Bezoar, a = Recessive Black','codominant'],
['B','Brown / Black',['B','b'],'B = Black pigment, b = Chocolate/Brown'],
['E','Extension',['ED','E+','e'],'ED = Dominant Black, E+ = Wild-type (allows Agouti), e = Recessive Red'],
['Sp','White Spotting',['Sp','sp'],'Sp = Spotted / Piebald, sp = Solid'],
['Ms','Moonspots',['Ms','ms'],'Ms = Moonspots present, ms = None'],
['Rn','Roan',['Rn','rn'],'Rn = Roaning, rn = Solid pigment'],
]);
const SHEEP_COLOR_LOCI = loci([
['A','Agouti',['Awt','Ab','At','Aa'],'Awt = White/Tan, Ab = Badgerface, At = Black & Tan / Mouflon, Aa = Self Black','codominant'],
['B','Black / Moorit',['B','b'],'B = Black pigment, b = Moorit / Brown'],
['E','Extension',['ED','E+'],'ED = Dominant Black, E+ = Normal (Agouti expressed)'],
['S','Spotting',['S','s'],'S = Solid fleece, s = Piebald / Spotted'],
]);
const CATTLE_COLOR_LOCI = loci([
['E','Extension',['ED','E+','e'],'ED = Dominant Black, E+ = Wild/Agouti, e = Recessive Red'],
['D','Dun Dilution',['D','d'],'DD/Dd = Dun/Diluted coat, dd = Non-dilute (wild pigment)','incomplete_dominant'],
['R','Roan',['R','r'],'RR = White, Rr = Roan (Blue/Red Roan), rr = Solid','codominant'],
['S','Spotting / Belt',['SH','SB','S','s'],'SH = Hereford Whiteface, SB = Belted, S = Solid, s = Recessive Spotted'],
]);
const SWINE_COLOR_LOCI = loci([
['E','Extension',['ED','E+','ep','e'],'ED = Dominant Black, E+ = Wild, ep = Spotted-Red, e = Red (Duroc)'],
['I','Dominant White',['I','i'],'I = Dominant White (Yorkshire/Landrace), ii = Colored'],
['Be','Belt',['Be','be'],'Be = Hampshire White Belt, bebe = Unbelted'],
['Rn','Roan',['Rn','rn'],'Rn = Blue/Red Roan'],
]);
const ALPACA_COLOR_LOCI = loci([
['E','Extension',['E','e'],'E = Eumelanin pigment allowed, ee = Light Fawn / White (pheomelanin)'],
['A','Agouti',['A','at','a'],'A = Bay / Fawn-Brown, at = Black & Tan / Brown, aa = True Black'],
['G','Grey',['G','g'],'G = Classic Silver/Rose Grey'],
['S','Spotting / Tuxedo',['S','s'],'s = Appaloosa / Pinto / Tuxedo pattern'],
]);
const GUINEA_PIG_COLOR_LOCI = loci([
['A','Agouti',['A','ar','a'],'A = Agouti, ar = Solid ticked, a = Self'],
['B','Black / Chocolate',['B','b'],'B = Black pigment, b = Chocolate'],
['C','Color / Dilution',['C','ck','cd','cr','ca'],'C = Full, ck = Dark-dilute, cd = Cream/Buff, cr = Red-eyed Himalayan, ca = Albino (PEW)'],
['E','Extension',['E','ep','e'],'E = Normal, ep = Tortoiseshell/Brindle, e = Red/Gold/White'],
['P','Pink-Eyed Dilution',['P','p'],'P = Dark eye, p = Pink-eye (Lilac, Beige, Saffron)'],
['S','Dutch / White Spotting',['S','s'],'S = Solid, ss = Dutch / Broken white'],
['Rn','Roan / Dalmatian',['Rn','rn'],'Rn = Roan/Dalmatian (RnRn Lethal White risk!)','incomplete_dominant'],
]);
const CHINCHILLA_COLOR_LOCI = loci([
['Wh','Wilson White (Lethal)',['Wh','wh'],'Whwh = Wilson White / Mosaic; WhWh = Embryonic Lethal','incomplete_dominant'],
['TO','Black Velvet / TOV (Lethal)',['TO','to'],'TOto = Black Velvet; TOTO = Embryonic Lethal','incomplete_dominant'],
['Bg','Beige',['Bg','bg'],'Bgbg = Hetero Beige, BgBg = Homo Beige','incomplete_dominant'],
['V','Violet',['V','v'],'vv = Afro/Deutsch Violet'],
['S','Sapphire',['S','s'],'ss = Sapphire'],
['Eb','Ebony / Charcoal',['Eb','eb'],'eb = Ebony / Extra Dark Charcoal','incomplete_dominant'],
['Al','Albino',['Al','al'],'alal = Recessive Albino'],
]);
const FERRET_COLOR_LOCI = loci([
['B','Sable / Chocolate',['B','b'],'B = Sable base, bb = Chocolate / Champagne'],
['C','Albino',['C','c'],'cc = Albino (Ruby-Eyed White)'],
['Pa','Panda',['Pa','pa'],'Pa = Panda head/bib white (Waardenburg deafness risk)'],
['Bl','Blaze',['Bl','bl'],'Bl = White head blaze (Waardenburg deafness risk)'],
['Ro','Roan / Silver',['Ro','ro'],'Ro = Silver / Roan guard hairs'],
['Mt','Mitts',['Mt','mt'],'Mt = White paws / mitts'],
]);
function classifyRabbitPhenotype(loci: Record<string, string>): string {const c=loci.C||"C_";if((loci.V||"V_")==="vv")return"Blue-Eyed White (BEW)";if(c==="cc")return"Ruby-Eyed White (REW)";const a=loci.A||"A_",b=loci.B||"B_",d=loci.D||"D_",e=loci.E||"E_",w=loci.W||"__",en=loci.En||"enen",du=loci.Du||"Du_",patternParts=[];en==="EnEn"?patternParts.push("Charlie"):en.startsWith("En")&&patternParts.push("Broken"),du==="dudu"&&patternParts.push("Dutch");const patternPrefix=patternParts.length>0?`${patternParts.join(" ")} `:"",isSelf=a==="aa",isTan=a==="at_"||a==="atat"||a==="ata",isChocolate=b==="bb",isDilute=d==="dd",isNonExtension=e==="ee",isHarlequin=e==="ejej"||e==="eje"||e==="ej_",isSteel=e.startsWith("Es"),isConfirmedWideBand=w==="ww",isConfirmedNormalBand=w.startsWith("W")&&w!=="W_",hasUnknownWideBand=w.includes("_");if(c==="chch"||c==="chc"||c==="ch_")return isChocolate&&isDilute?`${patternPrefix}Lilac Himalayan / Pointed White`:isChocolate?`${patternPrefix}Chocolate Himalayan / Pointed White`:isDilute?`${patternPrefix}Blue Himalayan / Pointed White`:`${patternPrefix}Black Himalayan / Californian Pointed`;if(c.startsWith("chl"))return isDilute&&isSelf?`${patternPrefix}Smoke Pearl`:isSelf?`${patternPrefix}${c==="chlchl"?"Seal / ":""}Siamese Sable`:isTan?`${patternPrefix}Sable Marten`:isNonExtension?`${patternPrefix}Sable Point`:`${patternPrefix}Sable Chinchilla`;if(isHarlequin)return`${patternPrefix}${en.startsWith("En")?"Tricolor":"Harlequin"}`;if(isNonExtension)return isSelf?isChocolate&&isDilute?`${patternPrefix}Lilac Tortoise`:isChocolate?`${patternPrefix}Chocolate Tortoise`:isDilute?`${patternPrefix}Blue Tortoise`:`${patternPrefix}Black Tortoise`:isDilute?`${patternPrefix}Fawn / Cream`:isChocolate?`${patternPrefix}Chocolate Orange / Amber`:isConfirmedWideBand?`${patternPrefix}New Zealand Red (Wide-Band ww)`:hasUnknownWideBand?`${patternPrefix}Red / Orange (Wide-Band Unverified)`:isConfirmedNormalBand||w==="W_"?`${patternPrefix}Orange / Non-Wide-Band Red (W_)`:`${patternPrefix}Red / Orange`;if(isSteel)return c.startsWith("chd")?`${patternPrefix}Silver-Tipped Steel`:isDilute?`${patternPrefix}Blue Steel`:`${patternPrefix}Gold-Tipped Steel`;if(isSelf)return c.startsWith("chd")?`${patternPrefix}${isDilute?"Blue":"Black"} Self Chinchilla`:isChocolate&&isDilute?`${patternPrefix}Lilac`:isChocolate?`${patternPrefix}Chocolate`:isDilute?`${patternPrefix}Blue`:`${patternPrefix}Black`;if(isTan){const colorName=isChocolate&&isDilute?"Lilac":isChocolate?"Chocolate":isDilute?"Blue":"Black";return c.startsWith("chd")?`${patternPrefix}${colorName} Silver Marten`:`${patternPrefix}${colorName} Otter / Tan`}return c.startsWith("chd")?isDilute?`${patternPrefix}Squirrel (Blue Chinchilla)`:`${patternPrefix}Chinchilla`:isChocolate&&isDilute?`${patternPrefix}Lynx`:isChocolate?`${patternPrefix}Chocolate Agouti`:isDilute?`${patternPrefix}Opal`:`${patternPrefix}Chestnut Agouti`}
function classifyCatPhenotype(loci: Record<string, string>, sex?: BiologicalSex): string {const w=loci.W||"w_";if(w.startsWith("W")&&!w.startsWith("Ws"))return"Dominant White";const c=loci.C||"C_";if(c==="c"||c==="cc")return"Albino (Pink-Eyed White)";const b=loci.B||"B_",d=loci.D||"D_",a=loci.A||"A_",o=loci.O||"o_",i=loci.I||"i_",isDilute=d==="dd",hasSilver=i.startsWith("I"),hasBicolor=w.startsWith("Ws"),pointSuffix=c==="cbcs"||c==="cscb"?" Mink":c==="cscs"||c==="csc"||c==="cs_"?" Point":c==="cbcb"||c==="cbc"||c==="cb_"?" Sepia":"",baseDark=b==="b1b1"?isDilute?"Fawn":"Cinnamon":b==="b1_"?"Cinnamon or Chocolate (unverified)":b.startsWith("b")&&b!=="Bb1"&&!b.startsWith("B")?isDilute?"Lilac":"Chocolate":isDilute?"Blue":"Black",orangeColor=isDilute?"Cream":"Red / Orange",cleanO=o.replace(/Y/gi,""),isAllOrange=cleanO==="O"||cleanO==="OO",isTortie=cleanO==="Oo"||cleanO==="oO",sexTag=sex==="Male"?"Male ":sex==="Female"?"Female ":"",bicolorTag=hasBicolor?isTortie?" Calico":" & White Bicolor":"",silverTag=hasSilver?a==="aa"?" Smoke":" Silver":"";return isTortie?`${sexTag}${isDilute?"Dilute ":""}${hasBicolor?"Calico":"Tortoiseshell"}${pointSuffix}`:isAllOrange?`${sexTag}${orangeColor}${silverTag} Tabby${pointSuffix}${hasBicolor?" & White":""}`:`${sexTag}${baseDark}${silverTag}${a==="aa"?"":" Tabby"}${pointSuffix}${bicolorTag}`}
function classifyDogPhenotype(loci: Record<string, string>): string {const e=loci.E||"E_",k=loci.K||"kyky",a=loci.A||"at_",b=loci.B||"B_",d=loci.D||"D_",m=loci.M||"mm",s=loci.S||"S_",intensity=loci.I||"I_",isLiver=b==="bb",isDilute=d==="dd",whiteNote=s==="spsp"?" Piebald":s==="sisi"?" (Irish Trim)":"",merlePrefix=m==="MM"?"Double Merle ":m.startsWith("M")?"Merle ":"";if(e==="ee")return`${merlePrefix}${intensity==="ii"?"Cream":"Red / Gold"}${isLiver?" (Liver Nose)":""}${whiteNote}`;const baseColor=isLiver&&isDilute?"Isabella / Lilac":isLiver?"Chocolate / Liver":isDilute?"Blue":"Black";return k.startsWith("KB")?`${merlePrefix}Solid ${baseColor}${whiteNote}`:k.startsWith("kbr")?`${merlePrefix}${baseColor} Brindle${whiteNote}`:a==="aa"?`${merlePrefix}Recessive ${baseColor}${whiteNote}`:a==="at_"||a==="atat"||a==="ata"?`${merlePrefix}${baseColor} & Tan Point${whiteNote}`:a.startsWith("aw")?`${merlePrefix}${baseColor} Wolf Sable / Agouti${whiteNote}`:`${merlePrefix}${intensity==="ii"?"Cream":"Fawn / Red"} Sable${whiteNote}`}
function classifyGoatPhenotype(loci: Record<string, string>): string {const e=loci.E||"E+_",a=loci.A||"Awt_",b=loci.B||"B_",sp=loci.Sp||"sp_",ms=loci.Ms||"ms_",rn=loci.Rn||"rn_",modSuffix=[ms.startsWith("Ms")?"with Moonspots":"",rn.startsWith("Rn")?"Roan":"",sp.startsWith("Sp")?"Spotted":""].filter(Boolean).join(" "),tail=modSuffix?` (${modSuffix})`:"",baseDark=b==="bb"?"Chocolate / Brown":"Black";return e==="ee"?`Red / Tan Goat${tail}`:e.startsWith("ED")?`Dominant ${baseDark}${tail}`:a==="aa"?`Recessive Solid ${baseDark}${tail}`:a.includes("Awt")&&!a.startsWith("a")?`White / Buckskin Tan${tail}`:a.includes("Ab")&&a.includes("As")?`Codominant Badgerface + Swiss Markings${tail}`:a.includes("Ab")?`Badgerface (${baseDark})${tail}`:a.includes("As")?`Swiss Marked / Sundgau (${baseDark})${tail}`:a.includes("At")?`${baseDark} & Tan${tail}`:`Wild Bezoar / Chamoisee${tail}`}
function classifySheepPhenotype(loci: Record<string, string>): string {const e=loci.E||"E+_",a=loci.A||"Awt_",b=loci.B||"B_",s=loci.S||"S_",base=b==="bb"?"Moorit Brown":"Black",spot=s==="ss"?" Piebald / Spotted":"";return e.startsWith("ED")?`Dominant ${base}${spot}`:a.includes("Awt")?`White / Tan Fleece${spot}`:a.includes("Ab")?`Badgerface (${base})${spot}`:a.includes("At")?`Mouflon / ${base} & Tan${spot}`:`Solid ${base}${spot}`}
function classifyCattlePhenotype(loci: Record<string, string>): string {const e=loci.E||"E_",d=loci.D||"dd",r=loci.R||"rr",s=loci.S||"S_",whiteMark=s.startsWith("SH")?" Whiteface":s.startsWith("SB")?" Belted":s==="ss"?" Spotted":"",base=e==="ee"?"Red":e.startsWith("ED")?"Black":"Wild Red/Brown";return r==="RR"?`Roan-White${whiteMark}`:r.startsWith("R")?`${base} Roan${whiteMark}`:d.startsWith("D")?`${base==="Red"?"Yellow / Palomino":"Dun"}${whiteMark}`:`${base}${whiteMark}`}
function classifySwinePhenotype(loci: Record<string, string>): string {if((loci.I||"ii").startsWith("I"))return"Dominant White";const e=loci.E||"E+_",be=loci.Be||"bebe",rn=loci.Rn||"rnrn",belt=be.startsWith("Be")?" Hampshire Belted":"",roan=rn.startsWith("Rn")?" Roan":"";return e==="ee"?`Red${belt}${roan}`:e.startsWith("ep")?`Black-Spotted Red${belt}${roan}`:e.startsWith("ED")?`Black${belt}${roan}`:`Agouti / Wild Pattern${belt}${roan}`}
function classifyAlpacaPhenotype(loci: Record<string, string>): string {const e=loci.E||"E_",a=loci.A||"A_",g=loci.G||"gg",s=loci.S||"S_",mod=[g.startsWith("G")?"Grey":"",s==="ss"?"Pinto/Appaloosa":""].filter(Boolean).join(" "),tail=mod?` (${mod})`:"";return e==="ee"?`White / Light Fawn${tail}`:a==="aa"?`True Black${tail}`:a.startsWith("at")?`Dark Brown / Bay Black${tail}`:`Medium / Dark Fawn${tail}`}
function classifyGuineaPigPhenotype(loci: Record<string, string>): string {const c=loci.C||"C_";if(c==="ca"||c==="caca")return"Pink-Eyed White (Albino)";const a=loci.A||"A_",b=loci.B||"B_",e=loci.E||"E_",p=loci.P||"P_",rn=loci.Rn||"rnrn",s=loci.S||"S_",roan=rn==="RnRn"?"Lethal White (RnRn) ":rn.startsWith("Rn")?"Roan / Dalmatian ":"",white=s==="ss"?" & White":"",pinkEye=p==="pp";if(c==="cr"||c==="crcr"||c==="crca"||c==="cr_")return`${roan}Himalayan / California Pointed${white}`;if(e==="ee")return`${roan}${pinkEye?"Saffron / Gold (Pink-Eyed)":c.startsWith("cd")?"Cream":"Red / Golden"}${white}`;if(e.startsWith("ep"))return`${roan}Tortoiseshell / Brindle${white}`;const base=b==="bb"?pinkEye?"Beige":"Chocolate":pinkEye?"Lilac":"Black";return a==="aa"?`${roan}Self ${base}${white}`:a.startsWith("ar")?`${roan}${base} Solid Ticked Agouti${white}`:`${roan}${base} Agouti${white}`}
function classifyChinchillaPhenotype(loci: Record<string, string>): string {const wh=loci.Wh||"whwh",to=loci.TO||"toto";if(wh==="WhWh")return"Embryonic Lethal (WhWh)";if(to==="TOTO")return"Embryonic Lethal (TOTO)";if((loci.Al||"Al_")==="alal")return"Pink-Eyed White / Albino";const bg=loci.Bg||"bgbg",v=loci.V||"V_",s=loci.S||"S_",eb=loci.Eb||"Eb_",mods=[];return wh.startsWith("Wh")&&mods.push("White"),to.startsWith("TO")&&mods.push("Velvet / TOV"),bg==="BgBg"?mods.push("Homozygous Beige"):bg.startsWith("Bg")&&mods.push("Beige"),v==="vv"&&mods.push("Violet"),s==="ss"&&mods.push("Sapphire"),eb==="ebeb"&&mods.push("Ebony"),mods.length>0?mods.join(" "):"Standard Grey"}
function classifyFerretPhenotype(loci: Record<string, string>): string {if((loci.C||"C_")==="cc")return"Albino (REW)";const b=loci.B||"B_",pa=loci.Pa||"papa",bl=loci.Bl||"blbl",ro=loci.Ro||"roro",mt=loci.Mt||"mtmt",base=b==="bb"?"Chocolate / Champagne":"Sable",pattern=[pa.startsWith("Pa")?"Panda":"",bl.startsWith("Bl")?"Blaze":"",ro.startsWith("Ro")?"Silver / Roan":"",mt.startsWith("Mt")?"Mitts":""].filter(Boolean).join(" ");return pattern?`${base} (${pattern})`:base}
const SPECIES_GENETICS_SPECS: SpeciesGeneticsSpec[] = [
{ speciesKey:'rabbit',displayName:'Rabbit',aliases:['rabbit','rabbits','oryctolagus'],loci:RABBIT_COLOR_LOCI,corePhenotypeLoci:['A','B','C','D','E','W','En','V','Du'],varietyPresets:RABBIT_VARIETY_PRESET_DEFS,supportsRufusIntensity:true,classifyPhenotype:classifyRabbitPhenotype,
evaluatePairingAlerts:r=>{const e:BreedingGeneticAlert[]=[],n=r.get("En")?.outcomes.find(o=>o.genotype==="EnEn");n&&n.probabilityPercent>0&&e.push({severity:"danger",locus:"En",title:`Charlie / Megacolon Risk (${n.probabilityPercent}% EnEn)`,detail:"Crossing two Broken/English carriers (En_) can produce EnEn Charlie kits predisposed to megacolon digestive syndrome."});const i=r.get("W");return i&&(i.sirePair.includes("_")||i.damPair.includes("_"))&&e.push({severity:"info",locus:"W",title:"Wide-Band (W/w) Unverified on One or Both Parents",detail:"Because W_ / __ leaves Wide-Band open, Red crosses may produce non-wideband (W_) or variable undercolor offspring until ww is verified."}),e},
},
{ speciesKey:'cat',displayName:'Cat',aliases:['cat','cats','feline'],loci:CAT_COLOR_LOCI,corePhenotypeLoci:['A','B','C','D','O','W','I'],varietyPresets:presets([['Black / Solid','aa B_ C_ D_ oo ww ii'],['Blue / Russian Blue','aa B_ C_ dd oo ww ii'],['Red Tabby (Male)','A_ B_ C_ D_ OY ww ii'],['Tortoiseshell (Female)','A_ B_ C_ D_ Oo ww ii'],['Siamese Seal Point','aa B_ cscs D_ oo ww ii']]),classifyPhenotype:classifyCatPhenotype,
evaluatePairingAlerts:s=>{const e:BreedingGeneticAlert[]=[],t=s.get("W");return t&&t.outcomes.some(n=>n.genotype.startsWith("W")&&!n.genotype.startsWith("Ws"))&&e.push({severity:"warning",locus:"W",title:"Dominant White (W) Sensory Screening Note",detail:"Dominant White cats (especially blue-eyed kittens) carry elevated congenital deafness screening needs (BAER testing recommended)."}),e},
},
{ speciesKey:'dog',displayName:'Dog',aliases:['dog','dogs','canine'],loci:DOG_COLOR_LOCI,corePhenotypeLoci:['A','K','E','B','D','M','S','I'],varietyPresets:presets([['Black & Tan','atat kyky E_ B_ D_ mm S_'],['Recessive Red / Yellow','__ __ ee B_ D_ mm S_'],['Blue Merle','A_ KB_ E_ B_ D_ Mm S_'],['Solid Black','A_ KB_ E_ B_ D_ mm S_']]),classifyPhenotype:classifyDogPhenotype,
evaluatePairingAlerts:t=>{const r:BreedingGeneticAlert[]=[],e=t.get("M")?.outcomes.find(i=>i.genotype==="MM");return e&&e.probabilityPercent>0&&r.push({severity:"danger",locus:"M",title:`Double Merle Alert (${e.probabilityPercent}% MM)`,detail:"Merle \xD7 Merle pairings carry a high risk of Double Merle (MM) puppies with congenital deafness and microphthalmia / blindness."}),r},
},
{ speciesKey:'goat',displayName:'Goat',aliases:['goat','goats','caprine'],loci:GOAT_COLOR_LOCI,corePhenotypeLoci:['A','B','E','Sp','Ms','Rn'],varietyPresets:presets([['Swiss / Oberhasli Markings','As_ B_ E+_ spsp'],['Badgerface / Chamoisee','Ab_ B_ E+_ spsp'],['Solid Black','aa B_ E+_ spsp'],['Gold / Red','A_ B_ ee spsp']]),classifyPhenotype:classifyGoatPhenotype,
},
{ speciesKey:'sheep',displayName:'Sheep',aliases:['sheep','ovine'],loci:SHEEP_COLOR_LOCI,corePhenotypeLoci:['A','B','E','S'],varietyPresets:presets([['White Wool','Awt_ B_ E+_ S_'],['Black Self','AaAa B_ E+_ S_'],['Moorit Brown','AaAa bb E+_ S_'],['Badgerface','Ab_ B_ E+_ S_']]),classifyPhenotype:classifySheepPhenotype,
},
{ speciesKey:'cattle',displayName:'Cattle',aliases:['cattle','cow','bovine'],loci:CATTLE_COLOR_LOCI,corePhenotypeLoci:['E','D','R','S'],varietyPresets:presets([['Black Angus','ED_ dd rr S_'],['Red','ee dd rr S_'],['Blue Roan','ED_ dd Rr S_'],['Hereford Whiteface','ee dd rr SH_']]),classifyPhenotype:classifyCattlePhenotype,
},
{ speciesKey:'swine',displayName:'Swine / Pig',aliases:['swine / pig','swine','pig','pigs','porcine'],loci:SWINE_COLOR_LOCI,corePhenotypeLoci:['E','I','Be','Rn'],varietyPresets:presets([['Duroc Red','ee ii bebe'],['Hampshire Belted','ED_ ii Be_'],['Yorkshire White','E+_ I_ bebe']]),classifyPhenotype:classifySwinePhenotype,
},
{ speciesKey:'alpaca',displayName:'Alpaca',aliases:['alpaca','alpacas'],loci:ALPACA_COLOR_LOCI,corePhenotypeLoci:['E','A','G','S'],varietyPresets:presets([['White / Light Fawn','ee A_ gg S_'],['True Black','E_ aa gg S_'],['Silver / Rose Grey','E_ A_ G_ S_']]),classifyPhenotype:classifyAlpacaPhenotype,
},
{ speciesKey:'guinea_pig',displayName:'Guinea Pig',aliases:['guinea pig','guinea pigs','cavy','cavies'],loci:GUINEA_PIG_COLOR_LOCI,corePhenotypeLoci:['A','B','C','E','P','S','Rn'],varietyPresets:presets([['Golden Agouti','A_ B_ C_ E_ P_ S_ rnrn'],['Self Black','aa B_ C_ E_ P_ S_ rnrn'],['Roan / Dalmatian','aa B_ C_ E_ P_ S_ Rnrn']]),classifyPhenotype:classifyGuineaPigPhenotype,
evaluatePairingAlerts:n=>{const t:BreedingGeneticAlert[]=[],e=n.get("Rn")?.outcomes.find(r=>r.genotype==="RnRn");return e&&e.probabilityPercent>0&&t.push({severity:"danger",locus:"Rn",title:`Lethal White Risk (${e.probabilityPercent}% RnRn)`,detail:"Roan \xD7 Roan or Dalmatian crosses carry a 25%+ risk of Lethal White (RnRn) pups with severe eye/ear/dental defects."}),t},
},
{ speciesKey:'chinchilla',displayName:'Chinchilla',aliases:['chinchilla','chinchillas'],loci:CHINCHILLA_COLOR_LOCI,corePhenotypeLoci:['Wh','TO','Bg','V','S','Eb','Al'],varietyPresets:presets([['Standard Grey','whwh toto bgbg V_ S_ Eb_ Al_'],['Wilson White','Whwh toto bgbg V_ S_ Eb_ Al_'],['Black Velvet','whwh TOto bgbg V_ S_ Eb_ Al_'],['Afro Violet','whwh toto bgbg vv S_ Eb_ Al_']]),classifyPhenotype:classifyChinchillaPhenotype,
evaluatePairingAlerts:r=>{const e:BreedingGeneticAlert[]=[],t=r.get("Wh")?.outcomes.find(o=>o.genotype==="WhWh");t&&t.probabilityPercent>0&&e.push({severity:"danger",locus:"Wh",title:`Wilson White Lethal Factor (${t.probabilityPercent}% WhWh)`,detail:"Wilson White \xD7 Wilson White produces ~25% homozygous WhWh embryonic lethal kits (reduced litter size / resorption risk)."});const i=r.get("TO")?.outcomes.find(o=>o.genotype==="TOTO");return i&&i.probabilityPercent>0&&e.push({severity:"danger",locus:"TO",title:`Black Velvet / TOV Lethal Factor (${i.probabilityPercent}% TOTO)`,detail:"Velvet \xD7 Velvet pairings carry ~25% homozygous TOTO embryonic lethality."}),e},
},
{ speciesKey:'ferret',displayName:'Ferret',aliases:['ferret','ferrets'],loci:FERRET_COLOR_LOCI,corePhenotypeLoci:['B','C','Pa','Bl','Ro','Mt'],varietyPresets:presets([['Sable','B_ C_ papa blbl roro mtmt'],['Albino (REW)','B_ cc papa blbl roro mtmt'],['Blaze','B_ C_ papa Blbl roro mtmt'],['Panda','B_ C_ Papa blbl roro mtmt']]),classifyPhenotype:classifyFerretPhenotype,
evaluatePairingAlerts:r=>{const i:BreedingGeneticAlert[]=[],e=r.get("Pa"),a=r.get("Bl"),n=!!(e&&e.sirePair.includes("Pa")||a&&a.sirePair.includes("Bl")),s=!!(e&&e.damPair.includes("Pa")||a&&a.damPair.includes("Bl"));return(n||s)&&i.push({severity:"warning",title:"Waardenburg Syndrome / Deafness Risk (Blaze / Panda Cross)",detail:"Pairing Blaze or Panda patterned ferrets elevates neural-crest Waardenburg deafness risk in kits."}),i},
},
];
export function getGeneticsSpecForSpecies(speciesName?: string): SpeciesGeneticsSpec | null {
const clean = (speciesName || '').trim().toLowerCase();
if (!clean) return SPECIES_GENETICS_SPECS[0];
for (const spec of SPECIES_GENETICS_SPECS) if (spec.speciesKey === clean || spec.aliases.includes(clean)) return spec;
return null;
}
export function getSpeciesVarietyPresets(speciesName?: string): VarietyPresetDefinition[] {
const spec = getGeneticsSpecForSpecies(speciesName);
if (spec) return spec.varietyPresets;
if (!speciesName) return [];
const pack = getSpeciesPack(speciesName);
if (!pack) return [];
return pack.getVarietyPresets().map((preset) => ({
  variety: preset.variety, conservativeGenotype: preset.conservativeGenotype,
  optionalConfirmations: preset.optionalConfirmations ? preset.optionalConfirmations.map((opt) => ({ ...opt })) : undefined,
  note: preset.note,
}));
}