SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# iOS native storage routing

## PART 1 — FOR HUMANS

On an iPhone or iPad, Apple's browser can erase a website's saved data after seven days without a
visit. This page explains why the app must therefore save through native Apple storage, and how that
bridge works without changing the web app.

## PART 2 — FOR AI / DEVELOPERS

The detail behind [`AGENTS.md` §4.2](../../../AGENTS.md#42-ios-native-bridge--native-sqlite-storage-routing-guardrail). The rule that must bite stays there; this page holds the reason
and the mechanism.

## WebKit eviction vulnerability

On iOS (`WebKit` / Safari / PWA / `WKWebView`), browser-managed storage (`IndexedDB`, Web SQL and
`localStorage`) is subject to aggressive automated eviction:

- Apple `WebKit` purges all client-side storage for sites unvisited for 7 days under Intelligent
  Tracking Prevention (`ITP`).
- Storage is also discarded under memory or disk pressure.

A registry that lives only in WebKit storage is therefore not durable on iOS, however healthy it
looks in a desktop browser.

## Mandatory native SQLite routing

The rule is [`AGENTS.md` §4.2](../../../AGENTS.md#42-ios-native-bridge--native-sqlite-storage-routing-guardrail); the mechanism it leaves here:

- Native `SQLite` lives in the app sandbox — `Documents/` or the Application Support container —
  reached through the `IStorageAdapter` seam in `@engine/bridge/*`, so offline registries and records
  survive OS eviction policies permanently.
- Desktop shells (Electron / Tauri) use the same adapter seam with their own filesystem
  permission model; the bridge contract is unchanged, only the host implementation differs.
