# WO-10: Single-Animal Offline Transfer Packet (Phone-to-Phone Handoff)

- **Bucket:** `Later` (Slice A pure codec safe anytime; Slices B–D ONLY after explicit owner approval) | **Slices:** 4
- **Baseline:** Read `WO-COMMON.md` once first. Below: WO-specific only.

## Goal
Build a versioned, 100% offline `.pedigree-transfer.json` packet holding **one animal** plus its 3–4 generation ancestor tree, optional photo, genotype/carrier disclosures, and show honors — zero cloud, zero private seller data.

## Read first
1. `src/domain/qrCode.ts` (full file)
2. `src/components/pedigree/PedigreeControlsPanel.tsx` (lines 1–80 — Slice B only)
3. `src/components/ExternalImporterPanel.tsx` (full file — Slice C only)
4. `src/domain/pedigreeCalculator.ts` (grep `ancestor` / `export function` — reuse tree traversal)

## Do NOT
- Do NOT flip `qr-codes` from `hidden` to `active` in `src/app/contentPluginManifest.ts`.
- **Privacy:** NEVER export CRM data, buyer contacts, prices, unrelated herd animals, or private care/internal notes.
- **Untrusted input:** NEVER trust imported JSON — reject prototype-pollution keys (`__proto__`, `constructor`, `prototype`), ancestor cycles, oversized files (`> 2 MB`), unsafe/spoofed photo MIME (allow only `image/jpeg`, `image/png`, `image/webp`), newer versions, or silent species mismatch. Never fabricate homozygosity when genotype is absent.

## Spec
- **Pure codec `src/domain/transferPacket.ts`** (zero DOM/React imports; document format in-file for easy-in/easy-out):
  ```ts
  export const TRANSFER_PACKET_FORMAT = 'free-pedigree-transfer' as const;
  export const TRANSFER_PACKET_VERSION = 1 as const;
  export const MAX_TRANSFER_PACKET_BYTES = 2 * 1024 * 1024;
  export interface TransferAnimalNode {
    packetLocalId: string; name: string; species: string; breed?: string; variety?: string;
    sex?: string; dob?: string; tattoo?: string; weight?: string; sireLocalId?: string;
    damLocalId?: string; sourceFarm?: string; regNumber?: string; genotypeText?: string;
    carrierDisclosures?: string[]; showHonors?: string[]; photoDataUrl?: string; // subject only
  }
  export interface PedigreeTransferPacketV1 {
    format: typeof TRANSFER_PACKET_FORMAT; version: typeof TRANSFER_PACKET_VERSION;
    exportedAt: string; species: string; maxGenerations: 3 | 4; subjectLocalId: string;
    nodes: TransferAnimalNode[]; // max 31 nodes for 4-gen
  }
  ```
  - `buildAnimalTransferPacket(snapshot, subjectAnimalId, { maxGenerations, includePhoto })` (dedupes linebred shared ancestors).
  - `validateTransferPacket(raw): { ok: true; packet } | { ok: false; error }` (plain-English errors; rejects cycles, bad MIME, newer version, `__proto__`, `> 2 MB`).
  - `planTransferPacketImport(packet, targetSpecies, existingAnimals)` (refuses species mismatch, assigns fresh local IDs, flags duplicate tattoo/name for keeper choice, warns if ancestor matches a sample animal — never silently converts/deletes).
- **Import door rules (Slice C):** mandatory gated safety copy before commit, clamp future timestamps, stamp `importBatchId` if WO-04 exists.

## Slices
- **Slice A (safe anytime):** Create `src/domain/transferPacket.ts` + Vitest tests (3/4-gen closure, linebred dedupe, zero private fields enumerated, hostile suite: bad version/size/MIME/`__proto__`/cycles/species mismatch, ID remap & duplicate flags).
- **Slice B (owner approval):** Export dialog (`3`/`4` gen, `Include photo`, *"No prices, buyer info, or private notes included."*) + download `<safe-name>.pedigree-transfer.json` via existing export helper. (QR transfer waits until `qr-codes` is active.)
- **Slice C (owner approval):** Register `.pedigree-transfer.json` in `ExternalImporterPanel.tsx` with preview + mandatory safety copy.
- **Slice D (owner approval, separate):** Dependency-light Emergency QR/Print Herd Summary (animal, tag, sex, parents, key dates) usable when normal export fails.

## A11y (delta from WO-COMMON)
- Dialogs: `role="dialog"` `aria-modal="true"` `aria-labelledby`, `Escape` closes, focus returns to opener.
- Warnings use `role="alert"` + text/icon; privacy notice uses `text-sm`.

## Verify & Acceptance
`npm run verify:fast && npm run verify:a11y-targets && npm run verify:a11y-keyboard && npm run verify:layers && npm run verify:silent-catches && npm run build`
Browser (Slices B/C, `360px` + `1280px`): export 1 animal, import into fresh same-species herd, confirm links & privacy, confirm cross-species blocked.
- [ ] Round-trip identity  [ ] Zero private fields (enumerated test)  [ ] Hostile suite rejected  [ ] Safety copy gates commit.

## Stop if
Owner approval for Slices B/C/D is not explicit — finish Slice A only and report ready.
