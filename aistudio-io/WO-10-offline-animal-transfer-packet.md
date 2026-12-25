# WO-10: Single-Animal Offline Transfer Packet (Phone-to-Phone Sale Handoff)

- **Brainstorm ID:** `#10` (Rank #10 in `brainstorm-biggestwins.md`)
- **Bucket:** `Later` (new portable record format/protocol + `qr-codes` panel plugin is currently `hidden` — **build as standalone pure codec + optional active export button ONLY when explicitly approved!**)
- **Target Model:** Small/fast coding model (split into tiny slices; Slice A is 100% pure, zero UI risk)
- **Slices:** 3 small slices

> +`WO-COMMON.md` (read once). Below: WO-specific only.

## Goal
Create a **versioned, self-contained, 100% offline** `.pedigree-transfer.json` packet holding **one animal** plus its 3–4 generation ancestor tree, optional photo, genotype/carrier disclosures, and show honors — so a breeder can hand an importable pedigree to a buyer at a show with zero cell service, zero cloud, and zero accounts.

## Read first only
1. `src/domain/qrCode.ts` (full file, 100 lines — note it explicitly mentions record transfer is not built yet!)
2. `src/components/pedigree/PedigreeControlsPanel.tsx` (top 80 lines — future UI home for Export button)
3. `src/components/ExternalImporterPanel.tsx` (full file, 110 lines — future UI home for 1-tap Import)
4. `src/domain/pedigreeCalculator.ts` (grep `ancestor` / `export function` — reuse tree traversal, do NOT rewrite!)

## Do NOT Touch
- Do NOT flip `qr-codes` from `hidden` to `active` in `src/app/contentPluginManifest.ts` without explicit owner approval!
- **Security/Privacy rule:** NEVER include seller's private Client CRM data, buyer emails/phones, financial prices, unrelated herd animals, or internal notes inside the transfer packet!
- **Validation rule:** Treat every imported `.pedigree-transfer.json` as **untrusted external data** — validate version, types, string lengths, photo MIME/size, and reject prototype-pollution keys (`__proto__`, `constructor`, `prototype`)!

## Design (copy exactly)

### Portable Envelope Schema (`src/domain/transferPacket.ts`)
Pure TypeScript — zero DOM/React imports, reusable for single-animal handoffs, bloodline subset exports (`#60`), and future P2P sharing!
```ts
export const TRANSFER_PACKET_FORMAT = 'free-pedigree-transfer' as const;
export const TRANSFER_PACKET_VERSION = 1 as const;
export const MAX_TRANSFER_PACKET_BYTES = 2 * 1024 * 1024; // 2 MB hard safety cap

export interface TransferAnimalNode {
  packetLocalId: string;   // Self-contained ID inside packet (avoids colliding with buyer's IDs!)
  name: string;
  species: string;
  breed?: string;
  variety?: string;
  sex?: string;
  dob?: string;
  tattoo?: string;
  weight?: string;
  sireLocalId?: string;
  damLocalId?: string;
  sourceFarm?: string;
  regNumber?: string;
  genotypeText?: string;
  carrierDisclosures?: string[];
  showHonors?: string[];
  photoDataUrl?: string;   // Optional, subject animal only; allowed MIME: image/jpeg, image/png, image/webp
}

export interface PedigreeTransferPacketV1 {
  format: typeof TRANSFER_PACKET_FORMAT;
  version: typeof TRANSFER_PACKET_VERSION;
  exportedAt: string;      // ISO timestamp
  species: string;
  maxGenerations: 3 | 4;
  subjectLocalId: string;
  nodes: TransferAnimalNode[];  // Subject + ancestors only (max 31 nodes for 4-gen!)
}
```
Pure functions:
- `buildAnimalTransferPacket(snapshot, subjectAnimalId, opts: { maxGenerations: 3 | 4; includePhoto: boolean }): PedigreeTransferPacketV1`
- `validateTransferPacket(raw: unknown): { ok: true; packet: PedigreeTransferPacketV1 } | { ok: false; error: string }` (plain-English error for novices!)
- `planTransferPacketImport(packet, targetSpecies, existingAnimals): { newNodes: TransferAnimalNode[]; possibleDuplicates: Array<{ localId: string; name: string; matchedAnimalId: string }> }`
  - **Strict species check:** refuse to silently import a Goat packet into a Rabbit herd (show plain-English prompt!).
  - **ID remapping:** always assign fresh local IDs when inserting into buyer's herd so existing records can never be overwritten!
  - **Privacy test:** assert zero fields from CRM/ledger/private care logs survive serialization.

## Slices

### Slice A — Pure `transferPacket.ts` + Strict Security & Round-Trip Tests *(Safe to build anytime!)*
1. Create `src/domain/transferPacket.ts` + Vitest tests covering:
   - 3-gen and 4-gen tree closure (handles missing ancestors & linebred shared ancestors without duplicating nodes)
   - Zero private CRM/financial/care fields leaked
   - Rejects wrong format, wrong version, oversized JSON (`> 2 MB`), unsafe photo MIME (`image/svg+xml` / `javascript:`), `__proto__` keys, and species mismatch
   - Remaps IDs cleanly on import & flags duplicate tattoo/name matches

### Slice B — Export Button (`.pedigree-transfer.json` Download) *(After Owner Approval)*
1. Add small **Export Transfer Packet** dialog (options: `3 generations` / `4 generations`, checkbox `Include photo`, plain-English preview of what is shared vs. left out — *"No prices, buyer info, or private notes included."*).
2. Download `<safe-animal-name>.pedigree-transfer.json` using existing file-export helper (compatible with Android WebView bridge!).
3. Leave QR-encoded compact transfer for **only when `qr-codes` module is unhidden** and packet has no photo + fits QR byte cap.

### Slice C — One-Tap Import Preview *(After Owner Approval)*
1. Register `.pedigree-transfer.json` inside `ExternalImporterPanel.tsx` / importer flow with plain-English preview: subject animal, ancestor count, possible duplicate warnings, and species match check before committing.
2. Stamp imported records with `importBatchId` if WO-04 exists (free Undo support!).

## A11y (plus WO-COMMON baseline)
- Export/Import dialogs: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, Escape closes, focus returns to opener.
- Toggle/radio options (`3 gen` / `4 gen`, `Include photo`): `min-h-11`, explicit `<label htmlFor>`.
- Duplicate and species-mismatch warnings use plain-English `role="alert"` text + icon (never color alone).
- Privacy confirmation text uses clear `text-sm` body font (never tiny fine print).
- Zero horizontal overflow at `360px` phone width.

## Verify
```bash
npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:layers && npm run verify:silent-catches && npm run build
```
Visual check (Slices B/C): at **360px** and **1280px**, export one animal packet, import it into a fresh test herd of the same species, verify ancestors link properly, confirm zero private notes leaked, and verify importing into a different species shows a clear blocked warning.

Report per WO-COMMON; WO-specific: Reply in 3–5 short lines: slice(s) completed, privacy/validation test result, browser result (if UI slice), `Verified: PASS/FAIL`, `Need from you:`.

## Muse addition — Emergency QR/Print Herd Summary (Failure Mode)

Slotted in from Muse's developer-page rescue list; extends this packet's QR/print pieces:

- A minimal **emergency herd summary** (animal, tag, sex, parents, key dates) printable or QR-encoded even when normal export pipelines fail, so a keeper can always get a readable copy of the herd out on paper or to another phone.
- Keep it dependency-light: it must work when backup/export is the thing that is broken.

## Addendum (2026-12-25)

- **Changed since creation:** import-security batches landed — packet import is an import door: gated safety copy before commit, future-timestamp clamp, sample-parent guard (packet ancestor matching a sample animal must warn, never silently convert/delete), prototype-key and size caps as specified. Easy-in/easy-out principle: packet format documented in-file so other tools can read it.
- **Edge cases:** ancestor cycle in packet (reject, don't loop); duplicate tattoo different animal (keeper choice, no silent fold); photo MIME spoofing; packet from newer version (plain refusal); genotype disclosure absent vs unknown — never fabricate homozygosity.
- **Acceptance:** [ ] round-trip identity [ ] zero private fields (test enumerates) [ ] hostile packet suite rejected [ ] safety copy gates commit.
- **Stop if:** owner approval for Slices B/C not explicit — Slice A only, report ready.
