# Core Hygiene & PII Check

## Verdict

FLAG (flagged=1 unresolved=2)

## Inventory

Track A (content-specific names in core layers): `verify:naming` PASS — no retired brand spelling in
2,585 tracked files; `verify:inventory` PASS — 1,306 listed files. No core file was renamed: `src/engine/`
and `src/features/` names describe their technical role, and the domain-named modules live under
`src/domain/`, `src/app/`, `src/storage/`, `src/hooks/` and `src/components/`, where the exemption
applies. Nothing was edited.

Track B (PII, committed content only):

- Declared maintainer identity: `package.json` author is `AskKim <AskKim@users.noreply.github.com>`,
  a GitHub privacy relay — exempt, and left untouched. `homepage` is `https://askkim.github.io/Pedigree/`.
- Emails: every match outside the exemption is either a reserved example domain
  (`sales@briarpatch.example`, `breeder@meadow.example`, `contact@meadowbrook.example`,
  `breeder@secret.example`) or the UI placeholder below. No personal mailbox, no `mailto:` to a real
  address.
- Human names: none found in fixtures, seed data or docs beyond the declared identity; commit authors
  are the owner, bots and agents.
- Phones and addresses: the `800-`/`866-`/`888-` numbers in `src/domain/feedManufacturerDirectory.ts`
  are published manufacturer customer-service lines in a reference directory, not personal numbers.
  No street address, PO box, city/state or postal code was found in committed content.
- Local paths: `/Users/kim/…` and `/home/kim/…` appear only inside support-bundle redaction **tests**
  that assert those strings are removed from diagnostics — they are fixtures proving the redaction,
  not a leak of a real path.
- Secrets: no hardcoded API key, token or password found in the scanned surface.

## Unresolved

| Finding | Owner action |
| --- | --- |
| `src/components/SpeciesDashboardScreen.tsx:1779` — placeholder `secretary@club.org` uses a real registrable domain, not an RFC 2606 example domain | replace with `secretary@example.org` (source edit, out of this step's write scope) |
| Committed image metadata not inspected — `exiftool` absent from this environment | run `exiftool -GPSLatitude -GPSLongitude -Make -Model` over the 39 committed `public/` images where tooling exists |

## Files Changed

`prompts/preflight/uni/reports/core-hygiene.md`

SEVERITY: crit=0 high=0 med=0 low=1 info=2
