<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Attribution Audit | 2026-12-03T02:48:00Z | Buffy (Codebuff, Freebuff) | freebuff/02e04065791bceafa64f341c @ bae76063

## Verdict

PASS — flagged=0 unresolved=0. No legal item needs a person this run, and nothing in the tree was rewritten.

## Inventory

- **Project licence:** `LICENSE` carries the full GNU AGPL v3 text; `package.json` says `AGPL-3.0-or-later`; `README.md:25` and the notices header both offer `https://github.com/AskKim/Pedigree` as the network-use source link.
- **Lockfile vs notices:** parsed `package-lock.json` directly (533 package entries, 23 not marked dev). `THIRD_PARTY_NOTICES.md` carries 100 component rows: all 100 exist in the lockfile with exactly the version the lock states (`stale=0`, `version drift=0`), and every one of the 23 production entries is present. The extra rows are the non-dev portion of the full tree, which §2 lists as preferred ("production dependencies at minimum, full tree preferred"), so they are not stale.
- **Licence classes:** every lockfile entry with a licence field resolves to MIT/BSD/ISC/Apache-2.0/OFL/0BSD-family text; no empty licence field and no unclassifiable licence.
- **Bundled runtime assets:** `sql.js` 1.17.0 (MIT), `tesseract.js` / `tesseract.js-core` 7.0.0 (Apache-2.0) and `lucide-react` (ISC) are named in the components table and again in the runtime-assets section, beside the OCR model. The three brand faces (Fraunces, Plus Jakarta Sans, JetBrains Mono; SIL OFL 1.1) are named, and `public/fonts/OFL.txt` ships with the three `*-latin.woff2` files.
- **No font CDN:** `fonts.googleapis.com` / `fonts.gstatic.com` appear nowhere in `src/`, `public/` or `index.html`; the only matches in the tree are the rule text in prompts, reports and the improvement registry that forbids them.
- **`public/THIRD_PARTY_NOTICES.txt`:** absent, so the byte-identity rule does not apply.

## Unresolved

None.

## Files Changed

- `prompts/preflight/uni/reports/attribution-audit.md` (this report, the run's only write)
- `prompts/preflight/uni/reports/_triage.md` (one appended line, by the launcher)

SEVERITY: crit=0 high=0 med=0 low=0 info=0
