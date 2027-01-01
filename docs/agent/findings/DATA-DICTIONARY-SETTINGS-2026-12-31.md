# Data dictionary — Settings and identity
## PART 1 — FOR HUMANS

Data dictionary for Settings and identity fields.

## PART 2 — FOR AI / DEVELOPERS

Internal reference.

Date: 2026-12-31
Source read: `origin/main` tip `e2eb3f22c` (fetched before reading)
Scope: the Farm & Breeder Identity fields on the Settings screen and the stored records they sit in. Read-only source inspection; no app run, no edits outside this file.

## 1. Fields a keeper sees or saves

Labels and form symbols: `src/components/settings-sync/IdentitySection.tsx` (`IdentitySection`, `IdentityField`).
Save path unless named otherwise: `useSettingsSaveFeedback.ts` (`identityPreferencePatch`, `saveIdentityPreferences`, `handleSavePreferences`) → `useSettingsActions.ts` (`updateSettingsInternalAction`, `settings` entity) → `herdRows.ts` (`upsertSettingsRow`).
Read path for every field unless named otherwise: `settingsRows.ts` (`mapSettingsRow`) and `workspaceBackupParsing/settings.ts` (`parseWorkspaceBackupSettings`).
Backup column: all 11 fields sit in the whole `settings` object written by `syncAndExports/backupEnvelope.ts` (`exportWorkspaceBackupJson`, `generateWorkspaceBackupJsonChunks`) and by the vault ZIP path (`backupVault.ts`), and in the `workspace_settings` row copied by the raw SQLite backup (`backupFileTransferUnits.ts` `exportSqliteBytesAction`).

### `workspaceName`
- Keeper label: **Farm / Rabbitry Name**.
- Settings key: `workspaceName`. Type: `string`. Optional: no; blank save becomes `'My Workspace'` (`useSettingsSaveFeedback.ts`).
- Read: `IdentitySection.tsx` (field and summary); `SettingsOverviewPanel.tsx` (`SettingsOverviewTopPanel`, status ribbon); `alternativeCertificates.ts` (`resolveCertificateWorkspaceName`); `pdf/pedigreePdf/pageOps.ts`; `pdf/blankPedigreePdf.ts`; `pdf/breedingCertificatePdf.ts`; `breederShowcase.ts` (`buildBreederShowcaseResult`); `barnSitterSheet.ts`; `fullBinderPack.ts`; `taskListPrint.ts`; `exporters/registry/builtinExporters.ts` (file names and headers); `useBreeding.ts` (`planLitterKitRecords` copies it to kit `ownerName`); `backupEnvelope.ts` (`workspaceSummary.workspaceName`); `opfsStorage.ts` (`markPriorUseSentinelFromSnapshot`, `readPriorUseSentinel`); `opfs/vault.ts` (vault index metadata).
- Written: Settings identity form; `speciesDataActionUnits.ts` (`completeGettingStartedAction` with `onboarding.ts` `buildSetupCompletionPatch`); `updateSettingsInternalAction`; `upsertSettingsRow` (column `workspace_name`); `parseWorkspaceBackupSettings`; `syncOutbox/merge.ts` (`applySettingsOp`).
- In a backup: **yes** (settings object, raw SQLite row, vault metadata and `workspaceSummary`). Also in the localStorage sentinel, which is not a backup.

### `breederName`
- Keeper label: **Breeder**. Help text: "Your name or kennel name, as it should print on the certificate."
- Settings key: `breederName`. Type: `string`. Optional: yes (empty string is valid).
- Read: `IdentitySection.tsx`; `alternativeCertificates.ts` (`resolveCertificateWorkspaceName` fallback, `breederNameWarning`); `pdf/pedigreePdf/pageOps.ts`; `pdf/blankPedigreePdf.ts`; `breederShowcase.ts`; `HerdSaleSheetModal.tsx` (`defaultContactLine`); `ReportsScreen.tsx` (care sheet emergency contact); `barnSitterSheet.ts`; `fullBinderPack.ts`; `useBreeding.ts` (`planLitterKitRecords` copies it to kit `breederName`); `builtinExporters.ts` (animal `breederName` first, then settings); `backupEnvelope.ts` (`workspaceSummary.breederName`).
- Written: Settings identity form; `updateSettingsInternalAction`; `upsertSettingsRow` (column `breeder_name`); `parseWorkspaceBackupSettings`; `applySettingsOp`. Also copied into new `Animal.breederName` rows at litter creation (`useBreeding.ts`).
- In a backup: **yes** (settings object and raw SQLite row; copies on animals also travel in animal rows).

### `breederEmail`
- Keeper label: **Inquiry Email**. Input `type="email"`.
- Settings key: `breederEmail`. Type: `string | undefined` (`WorkspaceSettings.breederEmail?`). Optional: yes (blank saves `undefined`).
- Read: `IdentitySection.tsx`; `HerdSaleSheetModal.tsx` (`defaultContactLine`); `ReportsScreen.tsx` (care sheet contact); `barnSitterSheet.ts`; `fullBinderPack.ts`; `breederShowcase.ts` (`buildBreederShowcaseResult`, `sanitizeSafeEmail`); `syncExportBuilders.ts` (`buildDefaultBreederContactLine`, used by `usePedigreeDialogs.ts`, `useHerdScreenView.ts`, `BlankTemplatePrintPreview.tsx`, `blankPedigreePdf.ts`).
- Written: Settings identity form; `updateSettingsInternalAction`; `upsertSettingsRow` (`extra_settings_json`); `parseWorkspaceBackupSettings`; `applySettingsOp`.
- In a backup: **yes**.

### `breederPhone`
- Keeper label: **Phone Number**. Input `type="tel"`.
- Settings key: `breederPhone`. Type: `string | undefined`. Optional: yes.
- Read: `IdentitySection.tsx`; `HerdSaleSheetModal.tsx` (`defaultContactLine`); `ReportsScreen.tsx`; `barnSitterSheet.ts`; `fullBinderPack.ts`; `breederShowcase.ts` (`sanitizeSafeTelHref`); `syncExportBuilders.ts` (`buildDefaultBreederContactLine`).
- Written: Settings identity form; `updateSettingsInternalAction`; `upsertSettingsRow`; `parseWorkspaceBackupSettings`; `applySettingsOp`.
- In a backup: **yes**.

### `breederAddress`
- Keeper label: **Street Address**.
- Settings key: `breederAddress`. Type: `string | undefined`. Optional: yes.
- Read: `IdentitySection.tsx`; `ReportsScreen.tsx` (care sheet contact); `barnSitterSheet.ts`; `fullBinderPack.ts`; `syncExportBuilders.ts` (`buildDefaultBreederContactLine`, the default pedigree footer/PDF contact line). Not read by `HerdSaleSheetModal.tsx` or `breederShowcase.ts`.
- Written: Settings identity form; `updateSettingsInternalAction`; `upsertSettingsRow`; `parseWorkspaceBackupSettings`; `applySettingsOp`.
- In a backup: **yes**.

### `breederLocation`
- Keeper label: **City / State / Region**.
- Settings key: `breederLocation`. Type: `string | undefined`. Optional: yes.
- Read: `IdentitySection.tsx`; `breederShowcase.ts` (`safeLocation` contact chip); `syncExportBuilders.ts` (`buildDefaultBreederContactLine`). Not read by `HerdSaleSheetModal.tsx`, `ReportsScreen.tsx`, `barnSitterSheet.ts` or `fullBinderPack.ts`.
- Written: Settings identity form; `updateSettingsInternalAction`; `upsertSettingsRow`; `parseWorkspaceBackupSettings`; `applySettingsOp`.
- In a backup: **yes**.

### `breederZip`
- Keeper label: **ZIP / Postal Code**.
- Settings key: `breederZip`. Type: `string | undefined`. Optional: yes.
- Read: `IdentitySection.tsx`; `syncExportBuilders.ts` (`buildDefaultBreederContactLine`) only.
- Written: Settings identity form; `updateSettingsInternalAction`; `upsertSettingsRow`; `parseWorkspaceBackupSettings`; `applySettingsOp`.
- In a backup: **yes**.

### `breederCountry`
- Keeper label: **Country**.
- Settings key: `breederCountry`. Type: `string | undefined`. Optional: yes.
- Read: `IdentitySection.tsx`; `syncExportBuilders.ts` (`buildDefaultBreederContactLine`) only.
- Written: Settings identity form; `updateSettingsInternalAction`; `upsertSettingsRow`; `parseWorkspaceBackupSettings`; `applySettingsOp`.
- In a backup: **yes**.

### `breederWebsite`
- Keeper label: **Website / Public Link**.
- Settings key: `breederWebsite`. Type: `string | undefined`. Optional: yes.
- Read: `IdentitySection.tsx`; `HerdSaleSheetModal.tsx` (`defaultContactLine`); `breederShowcase.ts` (`sanitizeSafeExternalHttpUrl`); `syncExportBuilders.ts` (`buildDefaultBreederContactLine`). Not read by `ReportsScreen.tsx` care sheet, `barnSitterSheet.ts` or `fullBinderPack.ts`.
- Written: Settings identity form; `updateSettingsInternalAction`; `upsertSettingsRow`; `parseWorkspaceBackupSettings`; `applySettingsOp`.
- In a backup: **yes**.

### `showcaseTagline`
- Keeper label: **Showcase Tagline / Pickup Terms**.
- Settings key: `showcaseTagline`. Type: `string | undefined`. Optional: yes. Rendered only when `isAppRouteEnabled('pedigree-cards')` is true (`IdentitySection.tsx`).
- Read: `IdentitySection.tsx`; `breederShowcase.ts` (`buildBreederShowcaseResult`: `options.subtitle || settings.showcaseTagline`). The exporters that call it (`breeder-showcase-html`, `shareable-pedigree-card`) are mapped to the `pedigree-cards` module in `exporters/registry/catalog.ts` and `ImportExportHubScreen.tsx`.
- Written: Settings identity form; `updateSettingsInternalAction`; `upsertSettingsRow`; `parseWorkspaceBackupSettings`; `applySettingsOp`.
- In a backup: **yes**.

### `breederLogoDataUrl`
- Keeper label: **Farm Logo (Printed Pedigree Header)**; buttons **Upload Logo / Change Logo / Remove** in Settings, **Upload Farm Logo / Change Logo / Clear Logo** in print preview.
- Settings key: `breederLogoDataUrl`. Type: `string | undefined` (safe raster data URL). Optional: yes.
- Read: `IdentitySection.tsx` (`safeBreederLogoDataUrl`); `useSettingsAppearanceBindings.ts`; `usePrintPreviewLogoSummary.ts`; `printPreview/PedigreeStylePanel.tsx`; `pedigreePdfActions.ts`; `shareablePedigreeCard.ts`; `alternativeCertificates.ts`; `breederShowcase.ts`; `pedigree/PedigreeLinkParentDialog.tsx`; `pedigree/BlankTemplatePrintPreview.tsx`; `herd/HerdOverlays.tsx`; `useSettingsViewDerived.tsx` (storage summary); `pdf/blankPedigreePdf.ts`; `mapSettingsRow`; `parseWorkspaceBackupSettings`; `merge.ts` `MEDIA_FIELDS.settings`.
- Written: Settings upload/clear (`useSettingsAppearanceBindings.ts` `handleUploadBreederLogo`, `handleClearBreederLogo`); print preview upload/clear through `onUpdateBreederLogo` (`usePrintPreviewLogoSummary.ts` `handleUploadPreviewLogo`, `PedigreeStylePanel.tsx` Clear Logo → `HerdOverlays.tsx` / `routes/pedigree.tsx` → `store.updateSettings`); `updateSettingsInternalAction`; `upsertSettingsRow`; backup import; `applySettingsOp`.
- In a backup: **yes**.

## 2. Other stored records these fields sit in

| Record | Where | Fields held | Written by | In a backup |
|---|---|---|---|---|
| SQLite `workspace_settings` row | `sqliteSchema.ts`; `herdRows.ts` `upsertSettingsRow`; `settingsRows.ts` `mapSettingsRow` | `workspace_name`, `breeder_name` columns; other 9 identity fields in `extra_settings_json`; unknown newer keys also kept in `extra_settings_json` via `extractUnknownFields`/`attachUnknownFields` | every settings save | **yes** (raw `.sqlite` and snapshot backups) |
| Backup `settings` object / vault envelope | `syncAndExports/backupEnvelope.ts`; `backupVault.ts` | all 11 keys; `workspaceSummary.workspaceName`, `workspaceSummary.breederName`; parser also reads legacy `profile`, `barnName` (`LEGACY_BACKUP_WORKSPACE_FIELD`), `warrenName` | `exportWorkspaceBackupJson`, vault ZIP writer | this is the backup |
| Raw SQLite database file | `backupFileTransferUnits.ts` `exportSqliteBytesAction` / `importSqliteBytesAction` | full `workspace_settings` row | adapter export/import | this is the backup |
| OPFS/IDB vault index metadata | `opfs/vault.ts`; `backupVault.ts` `VaultBackupMetadata` | `workspaceName` (stamped at backup write, not live) | `buildVaultBackupMetadata`, `writeVaultIndex` | metadata about a backup |
| Prior-use sentinel in localStorage | key `scopeStorageKey('pedigree.priorUseSentinel.v1')`; `opfsStorage.ts` | `workspaceName`, counts, `lastSeenIso` | `markPriorUseSentinelFromSnapshot` from startup and snapshot watcher | **no** |
| Sync outbox operations | `useSettingsActions.ts`; `syncOutbox/merge.ts` | entity `settings`, field per key; `breederLogoDataUrl` is the only media field | `updateSettingsInternalAction` (`diffEntityFieldsToOperations`), replay `applySettingsOp` | **no** |
| Animal rows (copy outside settings) | `sqliteSchema.ts` `animals.breeder_name`, `owner_name`; `useBreeding.ts` | `breederName` and `workspaceName` copied at litter creation | `planLitterKitRecords` / `planLitterStillbornRecords` | **yes** (animal rows) |

## 3. Seams and gaps

1. **Default workspace name disagrees by entry point.** `sqliteRowMappers/settingsRows.ts` `mapSettingsRow` (no row) returns `workspaceName: 'Copper Creek'`; `models/helpers/schemaAndSnapshots.ts` `buildEmptyFallbackSettings`, `onboarding.ts` `DEFAULT_WORKSPACE_NAME`, `useSettingsSaveFeedback.ts` `identityPreferencePatch`, `workspaceBackupParsing/settings.ts` `parseWorkspaceBackupSettings`, and `opfsStorage.ts` sentinel all use `'My Workspace'`; `wipedStorageRecovery/useWipedStorageRecovery.ts` uses `'Your Workspace'`; `sampleData/buildFullPredefinedSampleSnapshot.ts` writes `'Copper Creek'` as its default. A fresh workspace with no settings row and a fresh empty workspace can show different names.
2. **Blank-name output fallback differs across printers.** `alternativeCertificates.ts` `resolveCertificateWorkspaceName`, `breederShowcase.ts` `buildBreederShowcaseResult`, `builtinExporters.ts` and `taskListPrint.ts` fall back to `'The Free Pedigree Project'`; `pdf/pedigreePdf/pageOps.ts` uses `'Pedigree'`; `pdf/blankPedigreePdf.ts` uses `'Blank Pedigree Certificate'`; Settings uses `'My Workspace'`. The same empty name prints four different strings.
3. **`breederName` has two owners: settings and each animal.** `useBreeding.ts` (`planLitterKitRecords`, `planLitterStillbornRecords`) copies `settings.breederName` into new kits' `Animal.breederName`; `alternativeCertificates.ts` (`breederText`, `breederNameWarning`) and `breedingCertificatePdf.ts` read `animal.breederName`; `builtinExporters.ts` prefers animal `breederName` then settings; `HerdSaleSheetModal.tsx` (`defaultContactLine`), `ReportsScreen.tsx`, `barnSitterSheet.ts` and `fullBinderPack.ts` read `settings.breederName`. Editing Settings changes the sale sheet and care sheet but not the printed certificate for existing animals. The certificate warning also tells the keeper to set "Breeder Name" in Settings → Farm & Breeder Identity, while `IdentitySection.tsx` labels that field **Breeder** and the certificate does not read it for that line.
4. **Backup import shortens identity fields that live save/read do not.** `parseWorkspaceBackupSettings` calls `sanitizeSingleLineText` with limits: `workspaceName` 160, `breederName` 160, `breederEmail` 160, `breederPhone` 80, `breederAddress` 180, `breederLocation` 160, `breederZip` 40, `breederCountry` 100, `breederWebsite` 300, `showcaseTagline` 240. `IdentitySection.tsx` `IdentityField` has no `maxLength`; `upsertSettingsRow`/`mapSettingsRow` only trim and sanitize the logo. A long value survives local saves but comes back shorter after backup restore.
5. **A cleared or invalid logo can come back on a merge import.** `useSettingsAppearanceBindings.ts` saves a cleared logo as `undefined`; `herdRows.ts` `upsertSettingsRow` omits it from `extra_settings_json`, and JSON serialization drops it. `workspaceBackupParsing/settings.ts` `parseWorkspaceBackupSettings` uses `rawSettings.breederLogoDataUrl === '' ? undefined : sanitizeSafeRasterImageDataUrl(...) || fallbackSettings.breederLogoDataUrl`. `collectionJsonBackupImport.ts` passes the current settings as fallback in merge mode (`mode === 'replace' ? buildEmptyFallbackSettings() : currentSnapshot.settings`), so a backup with no logo key, or with an invalid logo, keeps the old logo. `mapSettingsRow` instead maps an invalid logo to `undefined`. The clear is not preserved in merge.
6. **Logo write paths disagree on reporting a failed save.** Settings: `useSettingsAppearanceBindings.ts` `handleUploadBreederLogo` / `handleClearBreederLogo` await `onUpdateSettings` and show an error when it returns `false` or rejects. Print preview: `usePrintPreviewLogoSummary.ts` `handleUploadPreviewLogo` calls `onUpdateBreederLogo?.(nextUrl)` without awaiting, and `PedigreeStylePanel.tsx` Clear Logo calls `onUpdateBreederLogo(undefined)` without awaiting; `HerdOverlays.tsx` and `routes/pedigree.tsx` pass `store.updateSettings` as `onUpdateBreederLogo`. The preview shows the new or removed logo even when the settings save fails.
7. **Saved values are validated in some readers and printed raw in others.** `IdentityField` uses `type="email"`/`type="tel"` but saves on blur through `saveIdentityPreferences`, before HTML form validation, and `handleSavePreferences` saves the same text; storage only trims. `breederShowcase.ts` drops an invalid email (`sanitizeSafeEmail`) and a non-http website (`sanitizeSafeExternalHttpUrl`); `HerdSaleSheetModal.tsx` `defaultContactLine` and `syncExportBuilders.ts` `buildDefaultBreederContactLine` print the raw trimmed strings. The same saved email or website can be absent in the showcase and present in the sale sheet or pedigree footer.
8. **Read coverage is uneven for the optional address fields.** `breederZip` and `breederCountry` are read only by `syncExportBuilders.ts` `buildDefaultBreederContactLine`; `breederLocation` is also read by `breederShowcase.ts` but not by `HerdSaleSheetModal.tsx`, `ReportsScreen.tsx` care sheet, `barnSitterSheet.ts` or `fullBinderPack.ts`; `breederAddress` is not in the showcase or sale sheet; `breederWebsite` is not in the care sheet or binder contact fallback. No identity field is saved but never read, and no identity field is read but never saved.
9. **Legacy workspace-name keys are read but never written.** `workspaceBackupParsing/shared.ts` `LEGACY_BACKUP_WORKSPACE_FIELD` is `'barnName'`; `parseWorkspaceBackupSettings` also reads legacy `profile` and `warrenName`. `backupEnvelope.ts` writes only `settings`; these aliases are read-only migration inputs by design.
10. **`showcaseTagline` is editable and exported only when the `pedigree-cards` module is on.** `IdentitySection.tsx` hides the field when `isAppRouteEnabled('pedigree-cards')` is false; `exporters/registry/catalog.ts` and `ImportExportHubScreen.tsx` map the showcase/card exporters to the same module, while `breederShowcase.ts` reads the stored tagline whenever called. With the module off the stored value is kept in the settings record and backups but cannot be seen or changed in Settings.

## 4. What could not be determined

- Not checked in a running app at phone or desktop width; all rows come from source at `e2eb3f22c`.
- Did not test runtime backup merge, SQLite file restore, or sync-merge paths; seams 5–7 come from the code paths named above.
- `builtinExporters.ts` has many call sites; the rows name the identity readers found, not every export format that may print a farm name.
