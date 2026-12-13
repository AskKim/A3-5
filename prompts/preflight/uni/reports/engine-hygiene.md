# Engine Hygiene & PII Check | 2026-12-03T05:20:00Z | freebuff | freebuff/c6d4b256055330dd8245c665 @ 0.1.0-alpha.3

## Verdict

FLAG (flagged=1 unresolved=2)

## Inventory

Track A (content-specific names in core layers): `verify:naming` PASS, exit 0 — no retired pre-rename
brand spelling in 2,614 tracked files. `verify:inventory` PASS, exit 0 — 1,314 listed files match the
catalog (37 engine, 1,170 domain, 21 features, 37 app, 37 storage, 12 utils). No core file was renamed:
`src/engine/` and `src/features/` names describe their technical role, and the domain-named modules live
under `src/domain/`, `src/app/`, `src/storage/`, `src/hooks/` and `src/components/`, where the exemption
applies. Nothing was edited.

Track B (PII, committed content only):

- Declared maintainer identity: `package.json` author is `AskKim <AskKim@users.noreply.github.com>`, a
  GitHub privacy relay — exempt and left untouched. `homepage` is `https://askkim.github.io/Pedigree/`.
- Emails: three non-example literals remain — `secretary@club.org` (`src/components/SpeciesDashboardScreen.tsx:1779`
  placeholder and `src/domain/__tests__/showDocuments.test.ts:117`), `help@workspaceproject.org`
  (`src/domain/__tests__/developmentGuardrails.test.ts:159-163`), and the deliberately hostile
  `bad\nheader@evil.com` in the same spec (an injection fixture, not a mailbox). No personal mailbox and
  no `mailto:` to a real address.
- Human names: none in fixtures, seed data or docs beyond the declared identity; commit authors are the
  owner, bots and agents.
- Phones and addresses: `555` placeholders (`(555) 123-4567`, `(555) 234-5678`, `(555) 010-2000`) are
  synthetic; the `1-800-`/`1-866-`/`1-888-` lines in `src/domain/feedManufacturerDirectory.ts` are
  published manufacturer hotlines in a reference directory, not personal numbers. No street address,
  PO box, real city/state pair or postal code was found: the sample dataset names venues
  ("County Fairgrounds Pavilion", "State Agricultural Park") and fictional establishments
  ("Copper Creek Rabbitry", "Heritage Oak Farm"), never an address.
- Local paths: `/Users/kim/…`, `/home/kim/…` and `C:\Users\Keeper\…` appear only inside support-bundle
  redaction **tests** that assert those strings are removed from diagnostics — fixtures proving the
  redaction, not a leak of a real path.
- Secrets: no hardcoded API key, token, password or private key in the scanned surface; the only
  high-signal matches were the pattern list inside `prompts/preflight/uni/run/security-setup.md` and a
  false positive inside the committed `public/ocr/tesseract-core-simd-lstm.wasm.js` blob.
- Image metadata: `exiftool` is absent here, so the 37 committed images under `public/` were not read
  for GPS or device tags (Track B item 6) — recorded as unresolved, never as clean.

## Unresolved

| Finding | Owner action |
| --- | --- |
| `secretary@club.org` (component placeholder + test fixture) and `help@workspaceproject.org` (test fixture) use real registrable domains instead of RFC 2606 reserved ones | replace with `@example.org` / `@example.invalid` (source edits, out of this step's write scope) |
| Committed image metadata not inspected — `exiftool` absent from this environment (37 images under `public/`) | run `exiftool -GPSLatitude -GPSLongitude -Make -Model` over them where tooling exists |

## Files Changed

`prompts/preflight/uni/reports/engine-hygiene.md`

SEVERITY: crit=0 high=0 med=0 low=1 info=1
