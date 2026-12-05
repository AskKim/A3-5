# Contributor Vision & Extensibility Roadmap

## PART 1 — FOR HUMANS

This guide captures how The Free Pedigree Project plans to welcome outside contributors around Beta—and how the shared Engine is designed to grow cleanly without drowning the maintainer or fracturing user upgrades.

### 1. Opening Up Around Beta (Simple, Protective Rules)
- **Small Fixes Welcome; Talk First for Big Work:** Bug fixes and typos are always welcome. Anyone wanting to add a feature, change workflows, or add a species should open a quick issue first so everyone agrees on the direction before code is written.
- **Follow the Charter & Automated Checks:** Respect offline-first, zero tracking/central server, plain-English copy, and the Real-Breeder Data Rule—and keep all automated checks green.
- **Founder Keeps Final Say & Dual-License:** The founder holds final merge approval, and contributions follow the repository's dual-license terms (`AGPL-3.0-or-later` with `Apache-2.0` relicensing flexibility).

### 2. Long-Term Extensibility: Shared Engine Surfaces & "Bolt-On" Modules
- **Beyond Plain Forks:** Plain code forks force customizers to manually merge upstream updates forever. Keeping features isolated behind clean Engine registration contracts sets the stage (post-V4/Beta) for **package-level bolt-on modules** that people can share without modifying core files.
- **Engine vs. Content Boundary:** Generic, content-agnostic machinery—such as **QR encoding/scanning**, **OCR/Tesseract text extraction**, and **Quick-Entry action slots**—belongs in the shared Engine as reusable surfaces, while Pedigree and feature modules only define what the livestock data *means*.

---

## PART 2 — FOR AI / DEVELOPERS

### Extensibility & Governance Guardrails
- **Keep Generic Machinery in `@engine/*`:** Route QR encoding/decoding/budgeting, OCR/Tesseract plumbing, and generic Quick-Entry slot contracts into `@engine/*` (zero livestock/pedigree terms) so Full Pedigree, Mini/Express (if built), and future apps share one implementation.
- **Stage Plugin Contracts After Extraction:** Complete V4 Engine extraction first using the existing V4-prep surfaces (`boundary-hooks`, `diagnostic-sink-and-event-bus`, `schema-migrator`, `content-importer-exporter`, `route-descriptors`), then introduce `QR / Share-Payload` and `Quick-Entry Action Slot` surfaces after extraction rather than blocking V4.
