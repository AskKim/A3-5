# The Free Pedigree Project Roadmap

**Current Active Phase:** Alpha 3 (`0.1.0-alpha.3`)  
**Previous Milestone:** Alpha 2 (`0.1.0-alpha.2` — Released & Validated)  
**Repository:** `ask-kim/pedigree`

---

## 1. Executive Status & Milestones

The Free Pedigree Project is an offline-first, multi-species pedigree, breeding, and chore management Progressive Web App (PWA) with a thin native Android WebView packaging shell.

- **Alpha 1 (Completed):** Initial core functionality, pedigree tree calculation, offline storage prototypes, basic breeding tracking.
- **Alpha 2 (Released):** Hardened multi-species registry (rabbits, goats, sheep, cavies, poultry, cattle, equines, swine, dogs, cats), full offline SQLite WASM / OPFS / IndexedDB storage engine, offline P2P sync and cloud folder sync, automated backup vault with encrypted backups, breeding calendar and scheduler, carrier genetics engine, OCR pedigree card scanner, PDF generation and alternative pedigree certificates, 4-H/FFA youth project books and economics ledger, Android WebView hybrid packaging with offscreen native printing, and robust crash recovery.
- **Alpha 3 (Active Phase):** Architectural modularization, shared animal profile contracts, universal CSV importer enhancements, and content-agnostic engine scaffold preparation.

---

## 2. Active Alpha 3 Goals

The primary objective of Alpha 3 is to prepare the architecture for long-term scalability, clean separation of concerns, and data interoperability without altering or destabilizing working Alpha 2 user features.

### 2.1 Modularity & Layered Separation
- Implement a strict three-layer architectural boundary across the codebase:
  1. **Content-Agnostic Engine (`@engine/*`):** Pure TypeScript engine with zero domain/livestock-specific nomenclature. Encapsulates storage interfaces, platform bridges, cryptography, binary encoding, and sync protocols.
  2. **Reusable Feature Modules (`@features/*`):** Isolated feature packages that do not import from sibling features, ensuring modular testability and clean domain composition.
  3. **Application & Domain Configuration (`@app/*`):** Domain-specific schemas, terminology dictionaries, route orchestration, and UI assembly for The Free Pedigree Project.
- Maintain decoupled path aliases (`@engine/*`, `@features/*`, `@app/*`) in `tsconfig.json` and build bundlers.

### 2.2 Shared Animal Profile Contract
- Define a canonical, schema-validated Animal Profile data contract capable of expressing:
  - Multi-species attributes (species identifier, breed, variety, registration numbers, tattoo/ear tag, microchip, RFID, color/pattern, sex, DOB, status).
  - Ancestry and lineage graph (sire ID, dam ID, extended pedigree depth, coancestry, inbreeding coefficients).
  - Phenotypic and genotypic traits (alleles, loci, carrier status, fleece/wool fiber records, physical traits).
  - Reproductive, health, weight, and production histories.
- Ensure the profile contract supports zero-loss serialization across SQLite, IndexedDB, JSON backup archives, and external exchange formats.

### 2.3 Universal CSV & Tabular Importer
- Enhance the universal CSV importer engine to provide:
  - Resilient header normalization and fuzzy column mapping for third-party herd management exports.
  - Multi-species auto-detection based on column heuristics and breed names.
  - Previewing, conflict resolution, and dry-run validation prior to database commit.
  - Robust date parsing supporting international formats and Excel serial timestamps.

### 2.4 Scaffold Preparation & Multi-Platform Native Storage Bridges
- Establish non-destructive starter directories and clean TypeScript interfaces:
  - Storage adapter abstraction (`src/engine/storage/`) for swappable backends (`SQLite WASM`, `OPFS`, `IndexedDB`, and native bridge storage) plus portable JSON/binary export and restore.
  - Platform bridge and capability detection (`src/engine/bridge/`) unifying browser, Android WebView, and future Apple/desktop shells with safe fallbacks.
  - **iOS Native SQLite Routing:** On iOS (`WKWebView` / Safari shells), WebKit purges browser-managed `IndexedDB` and `localStorage` after 7 days of inactivity or memory pressure. Persistence MUST route through `@engine/bridge/*` to native iOS `SQLite` / sandbox storage (`Documents/`).
  - Feature modularity (`src/features/`) and app composition (`src/app/`).
- Ensure all scaffolds are completely additive, with zero regressions against existing live modules.
- **Modularization Status (Alpha 3 Checkpoints 1–12 Verified):** Pure `@engine/primitives/*`, `@engine/storage/*`, `@engine/bridge/*` (Browser, Android WebView, iOS `WKWebView` SQLite reply contract, Electron/Tauri desktop delegates), six decoupled `@features/*` modules (`csv-importer`, `csv-exporter`, `backup-vault`, `document-export`, `ics-calendar`, `ocr-parser`), parameterized `android-wrapper/`, and `@app/*` composition wiring are verified cleanly while keeping standalone `engine` (`/engine`) package extraction deferred until full transfer readiness.
- **Baseline lock and shared-module decoupling complete:** Absorbed the remaining hygiene tasks into the modularity plan; locked boot/entry checksums (`src/main.tsx`, `src/App.tsx`, `index.html`) in `improvementRegistry.ts`; documented 100% non-test module inventory in `EXTRACTION_INVENTORY.md`; extracted pure primitives (`qrCodec`, `themeColor`, `genericSync`, `genericRegistries`, `deviceCapabilityProfile`, `pdfDocumentExtractor`, expanded `crypto` and `sanitization`) with zero-regression Alpha 2 compatibility facades; cleaned reusable `src/utils/*` helpers; and enforced automated zero-domain-term and import-direction boundary tests.

---

## For This Version (v0.1.0-alpha.3)

The gate for this release is `docs/agent/V3_TAG.md`, and this scope list is not the gate.

The scope being cut for this release. Everything here either ships in `v0.1.0-alpha.3` or is moved
out of this section before the tag exists; finished items move up into the milestone history.

- **Modularity pass:** engine, feature and domain layers separated, with layer, cycle, extraction and
  Android gates enforcing the direction (see §2.1).
- **Shared animal profile contract:** one profile shape across species instead of per-species types
  (see §2.2).
- **Universal CSV and tabular importer:** preview-and-map flow with per-column type inference
  (see §2.3).
- **Automated-tested module surfaces:** the 33 modules the Admin module chart marks `tested` are on
  this release's list because a suite in this repo drives each one (18 framework, 15 content — see
  `src/app/adminModuleReference.ts`). The chart's `p2p-sync` entry is the LAN sync protocol, not the
  unbuilt QR exchange. Automated coverage is not human sign-off: none of these modules has passed
  human-level testing on real data yet, so that check stays open for every one of them.
- **Per-species printable exports and all-day calendar entries:** certificates and herd sheets use
  each species' own terms, and a breeding, kindling or weaning date no longer shifts by timezone.
- **Hidden-module release flip (owner's own release edit, deferred 2026-11-30):** the hide switch,
  the build-time screen omission and both build gates are in place (`IMP-340`), and a seven-id trial
  build was measured and booted; the owner makes the flip themselves as part of the release process
  when ready, so `MODULE_STATUS` stays all-active in this tree until they do.

Explicitly out of scope for this version: extracting a standalone `engine` package (§4) and any
repository or branch split (§3).

### Deferred past this version

Shelf work goes on when someone picks it up. Nothing here is a commitment.

- **Wool gating (later cleanup):** the Wool / Fiber and IAGARB panel stays on every animal page of every
  breed for now (`docs/decisions/decisions.json`, `2026-12-12-wool-panel-stays-global-until-its-own-module`).
  Give wool its own module id in `src/app/moduleHiderIds.ts` before gating the panel by species or breed.
- **V4 candidates (`v0.1.0-alpha.4`):** device-to-device QR exchange (Alpha 3 only prints QR deep
  links on certificates and cage cards; nothing scans one or receives a herd), structural chunk debt
  (the allowlisted circular chunk edges and the dead store-facade layer), the standalone `engine`
  extraction, and the four **V4 personal-barn must-haves** in `AskKim/buffy` `specs/ALPHA_TO_BETA_SPEC.md`
  (Google Calendar import, basic breeding/nest-box tasks, minimal `name` + `earNumber` animal skeletons,
  and reliable CSV/backup export), and the **Evans and Everbreed (Hutch) imports**, which Kim placed after
  V3 and before V4 on 2026-12-14, in a gap to be kept short (`AskKim/buffy` `agent/team/STATE_OF_PLAY.md`).
- **V5–V6 / Open Public Alpha (`AskKim/buffy` `specs/ALPHA_TO_BETA_SPEC.md`):** build-time `MODULE_STATUS` hiding keeps
  unfinished modules/tables out of the public build; the **Alpha Preview Import** notice (core fields only,
  and unmapped fields wait for Beta) applies to the Evans and Everbreed imports when they land, which is
  after V3 and before V4 (`AskKim/buffy` `agent/team/STATE_OF_PLAY.md`); optional Android splash-screen polish and
  opt-in native app lock (biometric with a device-credential fallback) remain unpromised possibilities.
- **Beta (`AskKim/buffy` `PRODUCT_CHARTER.md`, `AskKim/buffy` `specs/ALPHA_TO_BETA_SPEC.md`):** forward-compatible schema lock,
  full lossless import preservation (`AskKim/buffy` `specs/LOSSLESS_IMPORTS_SPEC.md`), and post-V4 bolt-on extensibility
  (`AskKim/buffy` `CONTRIBUTING_VISION.md`).

## 3. Branching Strategy & Repository Boundaries

### 3.1 Dedicated Development Branch
- **Dedicated Branch in `ask-kim/pedigree`:** development resides on its dedicated branch inside the `ask-kim/pedigree` repository for the foreseeable future.
- All active Alpha 3 feature development, stabilization, and test maintenance take place within this dedicated branch.
- **Preserve Boot-Entry Lock:** Boot and entry initialization files (`src/main.tsx`, `src/App.tsx`, `index.html`) are protected by `BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/improvementRegistry.ts`; do not alter active boot/entry initialization unless explicitly requested and safe.

### 3.2 Independent Repositories for Future Applications
- Future applications built on the underlying framework or intended for different domains will live in their own dedicated, separate repositories.
- No monorepo sprawl or unrelated domain projects will be colocated inside `ask-kim/pedigree`.

---

## 4. Future Framework Extraction Strategy

- **Defer Standalone `engine` Creation Until Full Modularity:** Standalone creation/extraction of `engine` (`/engine`) is deferred until full modularity is achieved across the codebase, ensuring `engine` is equally modular from inception, needs no later rewrite, and avoids a naming collision with the app's own release line.
- **Deferred by owner (2026-11-28):** The standalone `engine` package stays unbuilt until a project actually needs it. The readiness proof is not lost with the deferral — `verify:extraction` keeps compiling `src/engine`, `src/features` and `src/utils` with `domain`/`app`/`storage`/`hooks`/`components` absent, and `verify:layers` keeps the import direction one-way (allowlist `[]`, component→storage coupling `0/0`), so the extraction can be picked up later from a proven tree instead of being re-proven.
- **Extraction Prior to Transfer:** Before any future transfer of `ask-kim/pedigree` to another maintainer, organization, or team, all shared, content-agnostic framework code will be cleanly extracted into independent packages or repositories.
- **Zero Downstream Dependency on `/pedigree`:** Other applications must never depend on the `ask-kim/pedigree` repository directly. The extracted framework will provide independent storage adapters, offline synchronization, platform bridge contracts, and PWA packaging utilities.
- **Clean Handoff:** Once extracted, `ask-kim/pedigree` will retain only the Pedigree-specific domain logic, schemas, and UI, ensuring a pristine handoff for pedigree community maintainers.

---

## 5. Explicit Guardrails: Protection of Alpha 2 Baseline Features

To ensure project stability and maintain user trust, development during Alpha 3 and beyond is subject to the following non-negotiable guardrails:

1. **No Unrequested Rewrites of Working Baseline Code:**
   - Established Alpha 2 features—including offline storage, genetics calculations, chores, breeding calendar, PDF/certificate generation, OCR scanning, and native Android bridges—are battle-tested and operational.
   - Refactoring working Alpha 2 code without explicit user instruction is prohibited. Architecture enhancements must be additive and phased.
2. **Never Convert the Web App Away From React:**
   - The web app (`/src/`, `/index.html`, `/vite.config.ts`, `/package.json`) must remain in React + Vite + TypeScript. Android wrapper (`android-wrapper/`) is strictly a hybrid WebView shell; application logic must never be migrated to Kotlin, Jetpack Compose, or another UI framework.
3. **Protected Staging Isolation (`/import/`):**
   - The `/import/` directory is read-only staging. Files within `/import/` must never be executed, bundled, or imported into the main application without explicit user consent.
4. **Automated Drift Verification:**
   - All code invariants registered in `src/domain/improvementRegistry.ts` must pass via `npm run verify:improvements` on every update.
5. **Zero Token Waste & Terse Engineering:**
   - Follow all token limits, circuit breakers, and strict TypeScript rules defined in `prompts/master_system_prompt.md`.
