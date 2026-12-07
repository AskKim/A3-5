# The Free Pedigree Project 

[![Live Web App](https://img.shields.io/badge/Live%20PWA-askkim.github.io%2FPedigree-2ea44f?style=flat-square&logo=googlechrome&logoColor=white)](https://askkim.github.io/Pedigree/)
[![GitHub Pages](https://github.com/AskKim/Pedigree/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/AskKim/Pedigree/actions/workflows/deploy-pages.yml)
[![CI](https://github.com/AskKim/Pedigree/actions/workflows/ci.yml/badge.svg)](https://github.com/AskKim/Pedigree/actions/workflows/ci.yml)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPLv3-blue.svg)](./LICENSE)

**A free, offline record book for livestock breeders.** Animals, pedigrees, breedings, chores, weights
and sales in one place — no account, no subscription, no internet connection, and your records stay on
your own device.

The Free Pedigree Project is an open-source herd-management app for small breeders, homesteaders and
4-H/FFA projects. It began with ARBA **New Zealand Red** rabbits and now covers 11 built-in species
plus your own. Open [askkim.github.io/Pedigree](https://askkim.github.io/Pedigree/) in any browser, or
install it to a phone or tablet home screen.

| At a glance | |
| --- | --- |
| Live app | [askkim.github.io/Pedigree](https://askkim.github.io/Pedigree/) |
| Runs on | any modern browser; an Android APK from the build or release workflow; the iPhone/iPad and desktop folders are blueprints, not released apps |
| Cost and accounts | free, no login, no subscription |
| Your data | stored on your device, exportable at any time |
| Licence | AGPL-3.0-or-later — see [LICENSE](./LICENSE); Apache-2.0 distribution available — see [LICENSE-APACHE](./LICENSE-APACHE) |
| Package | `pedigree` |
| Permanent home | [`AskKim/Pedigree`](https://github.com/AskKim/Pedigree) — a copy running anywhere else is a development copy |

---

## PART 1 — FOR HUMANS (Plain-English Guide, Beginner Friendly)

### What Is The Free Pedigree Project?
The Free Pedigree Project is a digital pedigree book, breeding planner, and herd management system that works on any phone, tablet, or computer. It is built for real-world breeders, homesteaders, and farmers who need reliable records directly at cage-side or in the facility without needing an internet connection.

### How Does the App Work?
- **100% Offline & Private:** Everything runs directly on your device. There are no logins, passwords, tracking cookies, or monthly subscriptions. (The optional paper-scan OCR engine is fetched once from this app's own origin and then cached, so a scan needs one online visit; nothing else does.)
- **You Own All Your Data:** Your animal records never leave your control. You can export your data anytime into standard spreadsheet files (CSV), printable PDF certificates, or full backup archives.
- **Works Anywhere:** Use it in remote facilities, fairgrounds, or pastures with zero Wi-Fi or cellular reception.

### How Does Your Data Move?
1. **Saving Records:** When you add an animal, record a breeding date, or log a chore, the data is saved into your device's built-in local database.
2. **Backing Up:** You can create a complete backup with 1 click. You can save the backup file onto a USB drive, email it to yourself, or store it in your personal cloud folder.
3. **Sharing Between Breeders:** You can export standard pedigree certificates and print cage cards; each card carries a QR code that jumps straight to that animal's record in the app. Sending a whole pedigree phone-to-phone by QR is planned for `v0.1.0-alpha.4`, not built yet.
4. **Protected on the Device:** The Android app mirrors verified snapshots into its own private folder, so records survive a WebView upgrade or a browser storage eviction. In a plain browser tab, also keep a backup: browsers may clear site storage.

### Simple Folder Guide
- `src/` — The main app code (`components/` UI screens, `domain/` calculation & data engines, `engine/` content-agnostic engine, `features/` reusable modules, `app/` app wiring, `storage/` SQLite/OPFS adapters, `hooks/` state store, `utils/` UI utilities, and `native/` device bridges).
- `android-wrapper/` — The small native Android program that packages the web app into an installable `.apk` file for Android phones.
- `apple-wrapper/` & `ios-wrapper/` — The native Swift blueprint and `WKWebView` SQLite contracts for running on iPhones, iPads, and Mac computers with permanent storage.
- `desktop-wrapper/` — The lightweight blueprint for running as a standalone desktop app on Windows, macOS, and Linux.
- `docs/` — User manuals, release/deployment guides, contracts, decision records, and architecture references. Start at [docs/README.md](./docs/README.md).
- `prompts/` & `scripts/` — Protected engineering prompts, preflight tooling, and the automated verification gates (see [scripts/README.md](./scripts/README.md)).
- Layer and folder READMEs: start at [`src/README.md`](./src/README.md) — every layer and sub-folder (`app/`, `app/ports/`, `components/`, `domain/`, `domain/importers/`, `domain/exporters/`, `engine/`, `features/`, `hooks/`, `hooks/workspaceStore/`, `native/`, `storage/`, `utils/`) has its own.

---

## PART 2 — FOR AI / DEVELOPERS (Architecture & Boundaries)

### Critical Stack Rule: The Web App Stays React

> **Never rewrite the app in Kotlin or another framework.** `/android-wrapper/` adds Kotlin and Gradle files and makes this a hybrid repository, but the web app (`/src/`, `index.html`, `vite.config.ts`) must always stay **React + Vite + TypeScript**.
> - **The web app (`/src/`):** React 19 + Vite + TypeScript + Tailwind CSS, offline-first PWA.
> - **The Android wrapper (`/android-wrapper/`):** strictly a **thin native Kotlin WebView shell** (`WebViewAssetLoader` + IPC bridges) that packages and serves the built `dist/` bundle offline inside an APK. It is a container, not a second implementation.
> - **Why this is written down:** an AI Studio import once disliked how the app booted and recoded the UI in Kotlin. That failure mode is exactly what this rule prevents, including during bootability triage, GitHub imports or emergency fixes. See [AGENTS.md](./AGENTS.md) and [android-wrapper/README.md](./android-wrapper/README.md).
> - **Naming note:** the folder once called `core` is now `src/engine/` (`@engine/*`). "Core" is not a layer or a product here, and the engine is the part that may become its own package someday.

### Three-Layer Modular Boundaries
- **Layer 1: Content-Agnostic Engine (`@engine/*`, `src/engine/`):** Contains **zero livestock or pedigree terms**. Provides pure cryptographic hashing, sanitization, QR encoding, P2P sync primitives, swappable `IStorageAdapter` implementations (`MemoryStorageAdapter`, `IndexedDbStorageAdapter`, `OpfsStorageAdapter`, `SqliteWasmStorageAdapter`, `NativeBridgeStorageAdapter`), and universal `IPlatformBridge` contracts.
- **Layer 2: Reusable Feature Modules (`@features/*`, `src/features/`):** Decoupled, self-contained business engines (`csv-importer`, `csv-exporter`, `backup-vault`, `document-export`, `ics-calendar`, `ocr-parser`, `reminders`). Cross-feature sibling imports are strictly prohibited (`@features/A` cannot import `@features/B`).
- **Layer 3: Domain & Application (`@domain/*` in `src/domain/`, `@app/*` in `src/app/`):** Multi-species terminology dictionaries, animal profile schemas, CSV mapping configs, and composition wiring binding engine and feature layers to The Free Pedigree Project.

### Multi-Platform Storage Routing & Eviction Guardrails
- **Browsers:** `sql.js` (SQLite WASM) backed by `IndexedDbStorageAdapter` or `OpfsStorageAdapter`.
- **Android APK:** Origin-locked WebMessage IPC, SAF document creation, and 5-snapshot native vault rotation in `filesDir/pedigree-vault/`.
- **Apple WKWebView (iOS/macOS):** Browser storage (`IndexedDB`, `localStorage`) is purged after 7 days under WebKit Intelligent Tracking Prevention (ITP). Persistence **must** route through `NativeBridgeStorageAdapter` and `WKScriptMessageHandler` (`nativeStorage` / `pedigreeNative`) to app sandbox SQLite (`Application Support/`).
- **Desktop (Tauri/Electron):** Delegated through `DesktopBridgeAdapter` for native OS filesystem access and system print spooling.

### Key Capabilities

- **Zero Lock-In Unencrypted Local SQLite:** Runs standard relational SQLite locally on your hardware (`sql.js` WebAssembly + IndexedDB in browsers; ready for native SQLite on Android/iOS/desktop) with zero accounts, subscriptions, or proprietary cloud servers.
- **Multi-Species Barn Hub + Startup Pinning:** Configure biological gestation, weaning, rebreeding, and Master Task List rules across 11 built-in species presets (**Rabbit, Goat, Sheep, Swine / Pig, Cattle, Guinea Pig, Chinchilla, Ferret, Alpaca, Dog, Cat**) or custom species. Pin any species hub to launch straight into it on startup, or open on the All-Species Workspace Home page.
- **Strict Per-Species Isolation:** Each species workspace strictly scopes its Herd, Sire/Dam pickers, Breeding & COI Lab, Chores, Cages, Shows, and Pedigree Explorer to that species alone.
- **Automated Master Task List Chore Cascading:** Logging a breeding automatically calculates and schedules downstream chores (e.g., Day 14 Palpation, Day 28 Place Nestbox, Day 31 Expected Kindling, Day 42 Weaning, and Rebreed readiness).
- **Recursive Pedigree & Wright COI Engine:** Interactive 3–8 generation pan/zoom Bezier pedigree trees with exact memoized coancestry COI, shared ancestor path decomposition, and linebreeding occurrence indicators (`2×`, `3×`).
- **Coat Color Genetics & Allele Inference:** Structured multi-species coat color loci (including the ARBA Rabbit `A, B, C, D, E, W, En, V, Du` set, with species-specific presets where the species defines them), hidden recessive allele inference from parents and offspring, genetic conflict detection, and test-breeding Punnett predictions.
- **Open Portability & Multi-Device Sync:** 1-click exports to raw `.sqlite`, `.json` (v6 backups, with backward-compatible import of v3/v4/v5 backups), `.csv`, formal, print-ready `.HTM` pedigrees, printable offline `.pdf` certificates, and 4"×2" thermal cage cards, plus deterministic UUID + ISO-8601 `updatedAt` multi-device file merging.

### Local Development & Verification

```bash
npm ci          # deterministic install from the committed lockfile
npm run prepare # git hooks that keep rendered ledgers in step; run it in every fresh clone
npm run dev     # dev server on http://localhost:3000

# Every gate: typecheck, tests, coverage floor, and the registry / prompt / module /
# layer / engine / extraction / Android / contract / plan invariants
npm run verify

# Build-dependent gates (not part of npm run verify)
npm run build
npm run verify:chunks
```

A module switched to `hidden` leaves the release build but stays auditable: its source, its suite
and `npm run dev` still include it, and `npm run build:audit` builds it into `dist/` on purpose
(`verify:hidden-omission` then checks nothing was omitted). Never publish an audit build.

Individual gates, their allowlists and what each one fails on are listed in
[scripts/README.md](./scripts/README.md). A Pages-subpath build additionally runs
`npm run verify:site-identity -- --base="/<repo-name>/"`.

Start with [KNOWLEDGE_BASE.md](./KNOWLEDGE_BASE.md) — the generated whole-repository map (how every layer
works, every dependency, every route and table, and the bugs behind the rules). Then see
[ARCHITECTURE.md](./ARCHITECTURE.md), [ROADMAP.md](./ROADMAP.md), and
[docs/ARCHITECTURE_GUIDE.md](./docs/ARCHITECTURE_GUIDE.md) for detailed domain architecture, modularity
boundaries, and wrapper specifications. [docs/README.md](./docs/README.md) indexes every document,
including the store contract ([docs/contracts/store-contract.md](./docs/contracts/store-contract.md))
and the decision records ([docs/decisions/](./docs/decisions/)).

### GitHub Actions Workflows (Quick Guide)

All automated checks, builds, website deployments, Android APKs, and codebase exports run in GitHub's **Actions** tab (no local setup needed). See the step-by-step beginner's guide in [.github/WORKFLOWS_GUIDE.md](./.github/WORKFLOWS_GUIDE.md).

- **CI (`ci.yml`)** *(Automatic on push/PR)* — Runs unit tests, improvement checks, layer/engine/extraction gates, TypeScript checks, and production/Pages builds.
- **Deploy to GitHub Pages (`deploy-pages.yml`)** *(Manual only)* — Builds and publishes with Bun after tests/layers/types pass. Publishing is a deliberate press: the automatic trigger is off because AI Studio codes on `main`, and `release` is deliberately kept behind while testing.
- **Build Android APK (`build-android-apk.yml`)** *(Push/PR to `main` or manual)* — Verifies the PWA and packages it into downloadable Debug & Release `.apk` files.
- **Export Codebase to Markdown (`export_repo_to_md.yml`)** *(Manual)* — Splits the repo into <= 100 KB parts, converts each to Markdown, and saves two flat ZIPs inside a dated folder under `export/`.
- **Extract Android Wrapper (`unzip.yml`)** *(Manual)* — Unpacks a root `.zip` into `android-wrapper/` and cleans up the archive.
- **Repo Guardrails & Workflow Validation (`guardrails.yml`)** *(Automatic on push/PR or manual)* — Validates all workflow files, keeps `import/`, `export/`, `upload/`, `old/`, and `master_system_prompt.md` safe, and blocks accidental `/import/` or `/old/` bundling.
- **Repository Operations (`repo-ops.yml`)** *(Weekly on Sundays, or manual)* — Collects the repo health, hygiene and security-data digests into one report, so a weekly drift is read in one place.
- **Security & Dependency Hygiene Audit (`security-audit.yml`)** *(Weekly / dependency edits / manual)* — Checks for leaked secrets/keystores, enforces Android minimal-dependency rules, and runs an advisory `npm audit`.
- **Release PWA & Android Bundle (`release.yml`)** *(Manual dispatch only — never push a `v*` tag)* — Verifies cross-file version sync, packages the built PWA `.zip` and thin Android WebView `.apk` files with `.sha256` checksums, and attaches both to the GitHub Release that the dispatch creates.
- **Preflight CI (`preflight.yml`)** *(Automatic on push/PR or manual)* — Validates the preflight manifest schema, regenerates wiring/TOC helpers, and executes the preflight context runner.

### License

This project is licensed under the **GNU Affero General Public License, version 3 or later (AGPL-3.0-or-later)**. See the [LICENSE](LICENSE) file for full details. Every contribution is dual-licensed inbound (see [CONTRIBUTING.md](./CONTRIBUTING.md)), so the same code can also be distributed under the **Apache License 2.0** — the [LICENSE-APACHE](LICENSE-APACHE) text — for official mobile builds on platforms with restrictive terms (such as the Apple App Store) and for integration with Apache-2.0 public-interest tooling. The copyright and AGPL-3.0-or-later statement live in [NOTICE](./NOTICE); contributor sign-off follows the [DCO](./DCO).

#### Public Agencies and Research Collaborations

We actively welcome collaboration with public agricultural agencies, land-grant universities, and open research initiatives (including the USDA and related breeding programs). Because every contribution is dual-licensed inbound, this work can be distributed under **Apache-2.0** to integrate with Apache-licensed public-interest tools without a separate negotiation; contact the maintainer only for terms other than AGPL-3.0-or-later or Apache-2.0.


