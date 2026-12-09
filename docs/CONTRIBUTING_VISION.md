# Contributor Vision & Extensibility Roadmap

## PART 1 — FOR HUMANS

- **Beta Contribution Rules:** Bug fixes/typos welcome anytime; open an issue before adding features, workflows, or species. All contributions follow the Charter (offline-first, zero tracking/server, plain English, Real-Breeder Data Rule), pass automated checks, and use the `AGPL-3.0-or-later` + inbound `Apache-2.0` dual-license; founder keeps final merge approval.
- **Bolt-On Extensibility:** Isolating features behind Engine registration contracts sets up post-V4/Beta **package-level bolt-on modules** without manual fork merges. Generic **QR**, **OCR/Tesseract**, and **Quick-Entry action slots** live in the shared Engine; Pedigree/feature modules define livestock meaning.

---

## PART 2 — FOR AI / DEVELOPERS

### Extensibility & Governance Guardrails
- **Generic Machinery in `@engine/*`:** Route QR encoding/decoding/budgeting, OCR/Tesseract plumbing, and Quick-Entry slot contracts into `@engine/*` (zero livestock terms) so Full Pedigree, Mini/Express, and future apps share one implementation.
- **Stage After V4 Extraction:** Land V4 extraction first using existing V4-prep surfaces (`boundary-hooks`, `diagnostic-sink-and-event-bus`, `schema-migrator`, `content-importer-exporter`, `route-descriptors`), then add `QR / Share-Payload` and `Quick-Entry Action Slot` contracts.
