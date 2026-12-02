# Core Hygiene & PII Check | 2026-12-02 | freebuff

## Verdict

FLAG (flagged=2 unresolved=2) — two non-reserved placeholder email domains are committed. No real
person's name, street address, phone number, home path or image metadata was found in the committed
tree.

## Inventory

**Track A — content-specific names in core/reusable layers** (`src/engine`, `src/features`,
`src/utils` only)

| Check | Command | Exit | Result |
| --- | --- | --- | --- |
| Filenames | `find src/{engine,features,utils}` + domain-word filter | 0 | one hit: `src/utils/useSpeciesReset.ts` — cross-referenced to `reusability-check` row R-6, not counted twice here |
| Brand/domain strings in production shared code | `grep -rniE 'pedigree\|herd\|animal\|breed\|litter\|…'` | 0 | none outside `__tests__`; the 10 fixture-string hits are test data |
| Naming gate | `npm run -s verify:naming` | 0 | 2,251 tracked files clean of retired brand spelling |
| Inventory gate | `npm run -s verify:inventory` | 0 | every file classified |

Classified **content-specific, deliberately untouched**: `src/domain` (1,127), `src/app` (44),
`src/storage` (85), `src/hooks` (142), `src/components` (184) — these layers exist to hold domain
logic and were not renamed or stripped.

**Track B — PII and contact scan** (committed content only)

| Category | Result |
| --- | --- |
| Declared maintainer identity | `AskKim <AskKim@users.noreply.github.com>` from `package.json` — exempt per Track B item 0; not redacted |
| Email addresses | 2 findings (below). Every other address is RFC 2606/6761 synthetic (`*.example`, `ada@example.test`) or the noreply relay |
| Phone numbers | `src/domain/feedManufacturerDirectory.ts` holds 11 real **manufacturer business hotlines** (public corporate contacts, the directory's purpose — kept, not personal PII); `supportBundle.ts` and the tests use `555-01xx`/`555-123-4567` synthetic ranges |
| Street addresses, PO boxes, city/state/ZIP | none found |
| Human names | none beyond the declared author; no third-party contributor names committed |
| Local paths / machine names | `supportBundle.test.ts:220-221` (`/Users/kim`, `/home/kim`) and `supportBundleRedaction.test.ts:65,107` (`/Users/keeper`) — synthetic fixtures that the same tests assert are redacted (lines 235-236); INFO, no leak |
| Secrets and credentials | `grep -E 'sk-…\|ghp_…\|AKIA…\|BEGIN … PRIVATE KEY'` → 0 live secrets. `AKIA` hits are inside the third-party `public/ocr/tesseract-core-simd-lstm.wasm.js` base64 blob; the private-key string in `run/security-setup.md` is a quoted scan pattern |
| Image metadata (EXIF/GPS) | 37 committed images under `public/` read with `/tmp/exif-scan.mjs` (JPEG APP1 + PNG `eXIf`/`tEXt`); 37 clean, 0 camera model, timestamp or GPS tags. `exiftool` is not installed here, so the reader is a byte-level substitute — `BLOCKED (exiftool)` for the tool, not for the result |

Duplicate/alias note from the same pass: the four `escapeHtml` names in `src/domain` are one-line
delegations to `src/engine/primitives/sanitization.ts:escapeSafeHtml`. No escaping logic is
duplicated.

## Unresolved

| # | Severity | Finding | Owner action that closes it |
| --- | --- | --- | --- |
| H-1 | LOW | `src/components/SpeciesDashboardScreen.tsx:2223` uses `secretary@club.org` as a user-visible placeholder, and `src/domain/__tests__/showDocuments.test.ts:117` asserts a `mailto:` against it. `club.org` is a real registrable domain, so a user can be nudged into mailing a stranger. | Replace with `secretary@example.org` in both places; the `mailto:` assertion follows. |
| H-2 | LOW | `src/domain/__tests__/developmentGuardrails.test.ts:159-161` validates `help@workspaceproject.org`. `workspaceproject.org` is not an RFC 2606 reserved domain. | Use `help@example.org`; the validator under test accepts any well-formed address. |

Inspected and kept, deliberately not counted: `nheader@evil.com` is a malicious-input fixture;
`feedManufacturerDirectory` hotlines are published business contacts; the `/Users/kim` paths are
redaction-test fixtures proving the scrubber works; the maintainer identity is attribution.

## Files Changed

None — report-only sweep.

SEVERITY: crit=0 high=0 med=0 low=2 info=0
