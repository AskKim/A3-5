# Security Policy

<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->

The Free Pedigree Project is an offline-first registry: your records, photos and backups live on your
own device. That shapes what a vulnerability means here — the interesting failures are the ones that
let a document, an import file or a downloaded asset reach data it should not, not a server breach,
because there is no server.

## Supported versions

| Version | Supported |
| --- | --- |
| `0.1.0-alpha.4` (current development line) | ✅ fixes land on `main` |
| `0.1.0-alpha.3` and older | ❌ superseded; upgrade before reporting |

The web app (`src/`), the Android wrapper (`android-wrapper/`) and the GitHub workflows are in scope.
The live site is served from a protected branch; a fix reaches it only when the owner republishes.

## Reporting a vulnerability

Use **GitHub Private vulnerability reporting** on this repository: *Security → Advisories → Report a
vulnerability* (`https://github.com/AskKim/Pedigree/security/advisories/new`). It keeps the report
private, gives us a place to fix it, and lets you be credited. Filing needs a GitHub account: the
button is visible to everyone, but following it signed out sends you to the sign-in page and back to
the form, which is how GitHub ties a report to a person we can reply to and credit.

If you cannot or will not use GitHub, open an ordinary issue that says only "security report —
contact route needed" and wait for one; never put exploit details, a payload or a live credential in a
public issue.

**Do not** open a public issue containing a working exploit, a private key, an API token or a copy of
someone's records.

## What to expect

- **Acknowledgment within 7 days**, from a person, with a rough severity and whether it is in scope.
- **A fix or a written mitigation plan within 30 days** for anything rated high or critical; lower
  severities are batched into the next release.
- **Credit** in the advisory and in `IMPROVEMENTS.md` if you want it.
- No bug bounty: this is an unpaid, single-maintainer project. Reports are still read and answered.

## How this project handles a confirmed issue

1. The report is reproduced against the current `main` with a test that fails first.
2. The fix lands on `main` with that test; a security gate is never loosened to make a build pass.
3. Anything that needs a repository setting (branch rules, Dependabot, secret scanning) is recorded in
   `docs/THREAT_MODEL.md` under *Owner settings*, because a commit cannot set it.
4. If a credential leaked, it is treated as live until the owner confirms it was rotated.
5. Rotation: the maintainer rotates the leaked credential at its provider, then updates the matching secret under Settings → Secrets and variables → Actions; never commit the new value.
6. Signing keys and store credentials must be rotated if they are ever committed by mistake.

## Safe harbour

Good-faith research on your own copy or your own data is welcome. Do not test against the live site in
a way that affects other people, do not access data that is not yours, and do not run automated
scanners against GitHub-hosted infrastructure.

## Related documents

- `docs/THREAT_MODEL.md` — assets, adversaries, trust boundaries, the egress allowlist and the CSP posture.
- `prompts/preflight/uni/reports/security-audit-deep.md` — the current audit and its open items.
- `src/domain/humanAttentionRegister.ts` — the owner-only queue, tiered as hard or soft; it never gates a release.
