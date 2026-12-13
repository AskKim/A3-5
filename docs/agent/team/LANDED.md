# A3-5 — Landed

Newest first. `main` tip in bold. A landing is proven by ancestry and by no `failed-*` branch, never by the commit id matching, because the train adds its own commits.

## 2026-12-13

- **`1c6930794`** — `#33`, delete an animal that is in use, the backup reader fix, and the every-field round-trip check. Also the flake: the test released its promise before the reset port was called, so the write never resolved, and the 1 s wait timed out under a different test name each run. Fixed in its own commit in the test file: wait for the port call, then release, then assert. Proven with 20 runs of that file twice over, and three full suites. Suite on the landed tip: 6,962 ran, 3 skipped, 0 failed.

- **`7ae47fc7a`** — `#36`, one suite run per pull request, and a new red test now blocks a landing. The known-red list is empty, and `allow-red-tests` is owner-only and records the tests by name.

## 2026-12-12

- **`4a0e5a34`** — `#35`, the four V3 blockers. Suite 6,936, 0 failed.

- **`2e94a1b7`** — `#38`, six stale tests that were red on `main` for days. Main stopped being red here. Tip after the registry commit: `f014b9a57`.

## How a landing happens

1. The branch is on top of `main`.

2. `npm run land -- --dry-run`.

3. `npm run land`.

4. The new `main` tip is the proof. A `failed-*` branch is a quarantine: name the gate and stop. Never retry, force, or delete it.
