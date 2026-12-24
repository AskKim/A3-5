SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Divergent helper names — diagnosis — 2026-12-24

**Last-Edited Timestamp:** 2026-12-24
**Finding:** open [LOW] row in `prompts/preflight/uni/reports/spaghetti-audit.md`: same-name helper functions with different bodies in two or more non-test files.
**Base:** fresh `origin/main` `561d65faa` plus engine submodule `b0d65fc8c`, on branch `spaghetti/divergent-helper-names-2026-12-24`.

## PART 1 — FOR HUMANS

The audit reported 34 helper names used in two files for two different jobs. On fresh `main` there are 31 groups. Every app-side pair now either has a different name for each behaviour or stays one name over one shared implementation. Three engine-only pairs stay open because the engine submodule cannot be pushed from here.

## PART 2 — FOR AI / DEVELOPERS

## Method

The audit ran its throwaway script on `f44dddfa3` and reported 34 names. The scan on fresh `origin/main`
`561d65faa` finds **31** top-level function/arrow-helper names defined in two or more non-test files under
`src/` and `packages/engine/src/` with at least two different bodies (comments stripped, whitespace collapsed).
The other three were already resolved by work merged between `f44dddfa3` and `561d65faa` (including the
engine bump to `0.1.0-alpha.4`). That scan is `scripts/scan-duplicate-helpers.ts` plus the engine directory;
re-run with `npm run scan:duplicate-helpers -- --details`.

## Groups (31)

### KeeperActionField — rename

- `src/utils/keeperActionField.tsx:2` (fn)

```ts
return ( <label className="block space-y-1 text-xs text-[#241e18]"> <span className="block font-semibold">What were you doing?</span> <textarea id="keeper-action" rows={2} className="block w-full min-h-16 px-2.5 py-1.5 rounded-lg bg-[#f2e9da] border border-[#cfc0a8] text-xs" /> <span className="block text-[11px] text-[#63584a]"> Optional. Type what you did. It goes in the report. </span> </label> );
```

- `src/components/WipedStorageRecoveryModal.tsx:30` (fn)

```ts
return ( <label> What were you doing? <textarea id="keeper-action" /> Optional. Type what you did. It goes in the report. </label> );
```

### addDaysIso — rename

- `src/domain/calendarImportSample.ts:52` (fn)

```ts
const date = new Date(); date.setDate(date.getDate() + days); const month = String(date.getMonth() + 1).padStart(2, '0'); const day = String(date.getDate()).padStart(2, '0'); return `${date.getFullYear()}${month}${day}`;
```

- `src/domain/models/helpers.ts:264` (fn)

```ts
if (!baseDateIso) return ''; if (!Number.isFinite(daysOffset)) return ''; const parts = baseDateIso.split('-').map(Number); if (parts.length !== 3 || parts.some(Number.isNaN)) return ''; const utc = Date.UTC(parts[0], parts[1] - 1, parts[2] + Math.round(daysOffset)); return utcDateIsoFromDate(new Date(utc));
```

### animalLabel — rename

- `src/domain/importers/evans/evansReader.ts:218` (fn)

```ts
const details = [`CID ${animal.key}`]; if (animal.name !== undefined) details.push(`name "${animal.name}"`); if (animal.earNumber !== undefined) details.push(`ear number "${animal.earNumber}"`); return `Animals record ${recordNumber} (${details.join(', ')})`;
```

- `src/components/CalendarImportModal.tsx:137` (fn)

```ts
if (!animal) return ''; const tattoo = animal.tattoo ? ` · ${animal.tattoo}` : ''; return `${animal.name || '(unnamed)'}${tattoo}`;
```

### canonicalize — rename

- `src/domain/snapshotChecksum.ts:81` (fn)

```ts
if (Array.isArray(value)) { const items = value.map(canonicalize); const allRowsHaveIds = items.length > 0 && items.every( (item) => typeof item === 'object' && item !== null && 'id' in (item as Record<string, unknown>) ); if (!allRowsHaveIds) return items; return [...items].sort((a, b) => String((a as { id: unknown }).id).localeCompare(String((b as { id: unknown }).id)) ); } if (value && typeof value === 'object') { const source = value as Record<string, unknown>; const out: Record<string, unknown> = {}; for (const key of Object.keys(source).sort()) { if (VOLATILE_KEYS.has(key)) continue; const item = canonicalize(source[key]); if (isBlank(item)) continue; out[key] = item; } return out; } return value;
```

- `src/domain/backupStatus.ts:264` (fn)

```ts
if (Array.isArray(value)) return value.map((item) => canonicalize(item, key)); if (value && typeof value === 'object') { const record = value as Record<string, unknown>; const out: Record<string, unknown> = {}; const id = typeof record.id === 'string' ? record.id : key; for (const childKey of Object.keys(record).sort()) { if (BOOKKEEPING_KEYS.has(childKey)) continue; if (SETTINGS_BOOKKEEPING_KEYS.has(childKey)) continue; const child = record[childKey]; out[childKey] = PHOTO_PAYLOAD_KEYS.has(childKey) && typeof child === 'string' ? `sha:${photoPayloadFingerprint(id, child)}` : canonicalize(child, childKey); } return out; } return value;
```

### createDefaultSubunitOpenMap — rename

- `src/domain/developmentGuardrails.ts:335` (fn)

```ts
return { telemetry: expanded, tier_hierarchy: expanded, storage_protection: expanded, opfs_inspector: expanded, collection_footprint: expanded, connectivity_clock: expanded, update_release_gate: expanded, browser_matrix: expanded, handles_freeze: expanded, sync_outbox: expanded, diagnostics_logs: expanded, manual_trigger: expanded, testing_fixtures: expanded, diagnostics_maintenance: expanded, destructive_lab: expanded, };
```

- `src/components/settings-sync/settingsSyncTypes.tsx:43` (fn)

```ts
return { top_overview: true, identity: false, species_standards: false, appearance: false, calendar: false, storage_memory: false, backup_install_shortcuts: false, };
```

### detectCurrentDeviceTier — same-behaviour facade (delegates to one implementation)

- `src/storage/webImageOptimizer.ts:56` (fn)

```ts
return detectCurrentDeviceCapability().tier;
```

- `src/app/ports/imageOptimizer.ts:9` (fn)

```ts
return detectDeviceTier();
```

### deterministicEntityId — rename

- `src/domain/importers/herdBossNormalization.ts:275` (fn)

```ts
return `hb-${prefix}-${slugifySegment(species, '')}-${slugifySegment(rawKey, '')}`;
```

- `src/domain/importers/pedigreeImportEngine.ts:72` (fn)

```ts
const sSlug = slugifySegment(species, 'item'); const cleanSeed = seed.trim().toLowerCase(); return `${prefix}-${sSlug}-${fnv1a32Base36(cleanSeed)}`;
```

### diffCalendarDaysIso — rename

- `src/domain/alerts.ts:46` (fn)

```ts
return diffCalendarDaysIsoOrNull(fromIso, toIso) ?? Number.NaN;
```

- `src/domain/models/helpers.ts:291` (fn)

```ts
const base = parseIsoUtcMs(baseIso); const target = parseIsoUtcMs(targetIso); if (base === null || target === null) return null; return Math.round((target - base) / 86_400_000);
```

### escapeCsvCell — engine-blocked (different limits: 20k vs 32k)

- `packages/engine/src/engine/codecs/csvCells.ts:84` (fn)

```ts
return escapeCsvCellWithLimit(value, DEFAULT_CSV_CELL_MAX_LENGTH);
```

- `packages/engine/src/features/csv-exporter/csvExporter.ts:19` (fn)

```ts
return escapeCsvCellWithLimit(value, FEATURE_CSV_CELL_MAX_LENGTH);
```

### formatBytes — rename

- `src/app/installerBuilds.ts:215` (fn)

```ts
if (bytes === null || bytes < 0) return null; if (bytes < 1024) return `${bytes} B`; if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`; return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
```

- `src/components/StorageStressPage.tsx:320` (fn)

```ts
if (bytes === null || !Number.isFinite(bytes)) return 'not reported'; return formatStorageStressBytes(bytes);
```

### getSafeLocalStorage — same-behaviour facade (binds probe key; engine implementation)

- `src/storage/storageProbes.ts:41` (fn)

```ts
return getSafeLocalStorageCore(PEDIGREE_PROBE_KEY);
```

- `packages/engine/src/engine/storage/browserProbes.ts:17` (fn)

```ts
try { const g = globalThis as unknown as { localStorage?: Storage; window?: { localStorage?: Storage } }; const ls = g.localStorage ?? g.window?.localStorage; if (!ls || typeof ls.getItem !== 'function') { return null; } ls.getItem(probeKey); return ls; } catch { return null; }
```

### getSafeSessionStorage — same-behaviour facade (binds probe key; engine implementation)

- `src/storage/storageProbes.ts:51` (fn)

```ts
return getSafeSessionStorageCore(PEDIGREE_PROBE_KEY);
```

- `packages/engine/src/engine/storage/browserProbes.ts:51` (fn)

```ts
try { const g = globalThis as unknown as { sessionStorage?: Storage; window?: { sessionStorage?: Storage } }; const ss = g.sessionStorage ?? g.window?.sessionStorage; if (!ss || typeof ss.getItem !== 'function') { return null; } ss.getItem(probeKey); return ss; } catch { return null; }
```

### gfMultiply — same-behaviour equivalent (GF(256) multiply; engine merge blocked by submodule push)

- `packages/engine/src/engine/primitives/qrCodec.ts:121` (fn)

```ts
let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z;
```

- `packages/engine/src/engine/primitives/qrDecoder.ts:118` (fn)

```ts
if (a === 0 || b === 0) return 0; return GF_EXP[GF_LOG[a] + GF_LOG[b]];
```

### logBreedingAction — same-behaviour facade (dynamic import wrapper)

- `src/hooks/workspaceStore/logBreedingActionLazy.ts:20` (fn)

```ts
const { addDaysIso, buildSpeciesHerdMap, calculatePairingCoi, downloadTextFile, findCoveringTask, generateCascadedTasksForBreeding, generateUuid, isAppRouteEnabled, normalizeCalendarSyncSettings, normalizeServiceFeeDirection, resolveEffectiveSpeciesProfileForBreeding, resolveSpeciesProfile, } = logBreedingExternalRuntime; if (params.editBreeding) { const { default: editPairing } = await loadSyncAndExports(); return editPairing( { ...deps, notify: (message: string) => deps.notify(localSaveNotice(message)) }, params.editBreeding, params ); } return runMutation(deps, async () => { const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot; if (!currentSnapshot) return false; const targetSpeciesName = params.dam?.species || params.sire?.species || deps.activeSpeciesName; const sp = resolveSpeciesProfile(targetSpeciesName, currentSnapshot.speciesProfiles); const ts = deps.nowIsoUtc(); const newlyCreatedParents: Animal[] = []; let resolvedSire = params.sire; if (!resolvedSire && params.quickSireName?.trim()) { resolvedSire = buildQuickParentAnimal(params.quickSireName, 'Male', sp.name, ts); newlyCreatedParents.push(resolvedSire); } let resolvedDam = params.dam; if (!resolvedDam && params.quickDamName?.trim()) { resolvedDam = buildQuickParentAnimal(params.quickDamName, 'Female', sp.name, ts); newlyCreatedParents.push(resolvedDam); } if (!resolvedSire || !resolvedDam) return false; const herdMap = buildSpeciesHerdMap( [...currentSnapshot.animals, ...newlyCreatedParents], sp.name ); const coi = calculatePairingCoi(resolvedSire.id, resolvedDam.id, herdMap).coiPercent; const { profile: effectiveSp } = resolveEffectiveSpeciesProfileForBreeding( sp, resolvedDam, resolvedSire ); const breeding: BreedingRecord = { id: generateUuid(), species: sp.name, sireId: resolvedSire.id, damId: resolvedDam.id, sireName: resolvedSire.name, damName: resolvedDam.name, bredDateIso: params.bredDateIso, expectedDueDateIso: addDaysIso(params.bredDateIso, effectiveSp.gestationDays), actualBirthDateIso: '', projectedCoiPercent: Math.round(coi * 100) / 100, liveCount: 0, stillbornCount: 0, fosteredCount: 0, weanedCount: 0, offspringCreated: false, status: params.status, serviceFeeCents: Math.max(0, Math.round(Number(params.serviceFeeCents) || 0)), serviceFeeDirection: normalizeServiceFeeDirection(params.serviceFeeDirection), notes: params.notes.trim(), _rev: 1, createdAt: ts, updatedAt: ts, }; try { let cascaded: WorkspaceTask[] = []; let taskCount = 0; if (params.autoScheduleChores) { cascaded = generateCascadedTasksForBreeding(breeding, effectiveSp).map((t) => ({ ...t, _rev: 1, })); if (params.dedupeCascadedTasks) { const existingTasks = currentSnapshot.tasks ?? []; cascaded = cascaded.filter((task) => !findCoveringTask(task, existingTasks)); } taskCount = cascaded.length; } const patch: SnapshotWritePatch = { animals: newlyCreatedParents, breedings: [breeding], tasks: cascaded, }; if (deps.adapter.saveBreedingWithTasks) { await deps.adapter.saveBreedingWithTasks( breeding, newlyCreatedParents, cascaded, applySnapshotWritePatch(currentSnapshot, patch) ); } else { if (newlyCreatedParents.length > 0) { await deps.adapter.saveAnimalsBatch(newlyCreatedParents); } await deps.adapter.saveBreeding(breeding); if (cascaded.length > 0) await deps.adapter.saveTasksBatch(cascaded); } const ops: SyncOperation[] = []; for (const created of newlyCreatedParents) { ops.push( ...diffEntityFieldsToOperations({ entityType: 'animal', previous: undefined, next: created, deviceId: deps.deviceId, nextCounter: deps.allocateNextLogicalCounter, timestamp: ts, recordRev: 1, }) ); } ops.push( ...diffEntityFieldsToOperations({ entityType: 'breeding', previous: undefined, next: breeding, deviceId: deps.deviceId, nextCounter: deps.allocateNextLogicalCounter, timestamp: ts, recordRev: 1, }) ); for (const t of cascaded) { ops.push( ...diffEntityFieldsToOperations({ entityType: 'task', previous: undefined, next: t, deviceId: deps.deviceId, nextCounter: deps.allocateNextLogicalCounter, timestamp: ts, recordRev: 1, }) ); } await deps.recordOutboxOps(ops); await deps.reloadFromAdapter(patch); let calendarResultMsg = ''; const calConfig = normalizeCalendarSyncSettings(currentSnapshot.settings.calendarSync); if (calConfig.autoAddNewTasks && calConfig.includeBreedingTasks && cascaded.length > 0) { const dated = cascaded.filter((t) => YMD_DATE.test(t.dueDateIso || '')); if (dated.length > 0) { const isOnline = deps.isOnline(); if ( calConfig.deliveryMode === 'google_calendar' && isOnline && isAppRouteEnabled('ics-calendar') ) { deps.setPendingCalendarSync({ tasks: dated, filenameHint: `${resolvedDam.name}-breeding-tasks`, }); calendarResultMsg = ` & queued ${dated.length} event(s) for Google Calendar.`; } else { const appBaseUrl = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : ''; const { buildIcsCalendarForTasks } = await loadCalendarExport(); const ics = buildIcsCalendarForTasks( dated, calConfig, currentSnapshot.settings.workspaceName, `${resolvedDam.name}-breeding-tasks`, { animals: [...currentSnapshot.animals, ...newlyCreatedParents], breedings: [...currentSnapshot.breedings, breeding], speciesProfiles: currentSnapshot.speciesProfiles, appBaseUrl, } ); if (ics) { await downloadTextFile(ics.filename, ics.icsContent, 'text/calendar'); calendarResultMsg = calConfig.deliveryMode === 'google_calendar' && !isOnline ? ` & downloaded offline .ICS fallback (${ics.eventCount} event(s)).` : ` & exported ${ics.eventCount} calendar event(s) (.ICS).`; } } } } const quickAddNote = newlyCreatedParents.length > 0 ? ` Added ${newlyCreatedParents.map((p) => p.name).join(' & ')} (Needs Attention).` : ''; if (!params.suppressStatusMessage) { deps.notify( localSaveNotice( (taskCount > 0 ? calendarResultMsg ? `Logged ${resolvedSire.name} × ${resolvedDam.name}, cascaded ${taskCount} tasks${calendarResultMsg}` : `Logged ${resolvedSire.name} × ${resolvedDam.name} and cascaded ${taskCount} tasks.` : `Logged pairing ${resolvedSire.name} × ${resolvedDam.name}.`) + quickAddNote ) ); } return true; } catch (err) { deps.reportPersistenceFailure('save breeding record', err); return false; } });
```

- `src/hooks/workspaceStore/useBreeding.ts:97` (fn)

```ts
const { logBreedingAction: runLogBreedingAction } = await import('./logBreedingActionLazy'); return runLogBreedingAction(deps, params);
```

### markOfflineHelperDownloaded — rename

- `src/sw.ts:217` (fn)

```ts
try { const cache = await caches.open(MANUAL_OFFLINE_CACHE); await cache.put( new URL(OFFLINE_HELPER_MARKER, scopeUrl()).toString(), new Response('1') ); } catch { }
```

- `src/storage/pwaUpdateManager.ts:684` (fn)

```ts
if (getEffectiveOnlineStatus() || currentState.offlineHelperDownloaded) return; setState({ offlineHelperDownloaded: true });
```

### notify — rename

- `src/storage/pwaUpdateManager.ts:128` (fn)

```ts
for (const listener of listeners) { listener(); }
```

- `src/app/pdfPrintWarningStore.ts:11` (fn)

```ts
for (const listener of listeners) listener();
```

### probeBroadcastChannelSupport — same-behaviour facade (binds probe channel name; engine implementation)

- `src/storage/storageProbes.ts:56` (fn)

```ts
return probeBroadcastChannelSupportCore(PEDIGREE_BC_PROBE_NAME);
```

- `packages/engine/src/engine/storage/browserProbes.ts:161` (fn)

```ts
const Ctor = getSafeBroadcastChannelCtor(); if (!Ctor) return false; try { const ch = new Ctor(probeChannelName); try { ch.close(); } catch { } return true; } catch { return false; }
```

### publish — rename

- `src/app/simulatedFaults.ts:66` (fn)

```ts
snapshot = [...active]; for (const listener of listeners) listener();
```

- `packages/engine/src/engine/storage/storageWatch.ts:14` (fn)

```ts
current = next; for (const listener of listeners) listener(next);
```

### purgeOpfsTmp — same-behaviour facade (delegates to engine core)

- `src/storage/opfsTempStream.ts:62` (fn)

```ts
return purgeOpfsTmpCore(options);
```

- `packages/engine/src/engine/storage/opfsStream.ts:770` (fn)

```ts
const includeActive = Boolean(options.includeActive); const tmpDir = await getOpfsSubdir('tmp', false); if (!tmpDir) return { filesRemoved: 0, bytesFreed: 0 }; let filesRemoved = 0; let bytesFreed = 0; try { const entries = await listDirEntries(tmpDir); for (const item of entries) { if (item.handle.kind === 'directory') continue; if (!includeActive && activeTempFiles.has(item.name)) continue; try { const file = await (item.handle as OpfsFileHandle).getFile(); bytesFreed += Number(file.size) || 0; } catch { } if (await removeOpfsEntrySafe(tmpDir, item.name)) { filesRemoved++; } } } catch { } return { filesRemoved, bytesFreed };
```

### readKeeperAction — rename

- `src/utils/keeperActionField.tsx:18` (fn)

```ts
const el = typeof document !== 'undefined' ? document.getElementById('keeper-action') : null; return el instanceof HTMLTextAreaElement ? el.value : '';
```

- `src/components/WipedStorageRecoveryModal.tsx:29` (arrow-any)

```ts
(document.getElementById('keeper-action') as HTMLTextAreaElement).value
```

### readTempOpfsFileAsBlob — same-behaviour facade (delegates to engine core)

- `src/storage/opfsTempStream.ts:89` (fn)

```ts
return readTempOpfsFileAsBlobCore(fileName);
```

- `packages/engine/src/engine/storage/opfsStream.ts:924` (fn)

```ts
const tmpDir = await getOpfsSubdir('tmp', false); if (!tmpDir) return null; try { const fh = await tmpDir.getFileHandle(fileName, { create: false }); return await fh.getFile(); } catch (error) { onReadError?.(error); return null; }
```

### registerIndexedDbOpfsDumper — same-behaviour facade (delegates to engine core)

- `src/storage/storageProbes.ts:72` (fn)

```ts
registerIndexedDbOpfsDumperCore(fn);
```

- `packages/engine/src/engine/storage/browserProbes.ts:376` (fn)

```ts
registeredIndexedDbOpfsDumper = fn;
```

### resetOpfsProbesForTests — rename (app wrapper also reconfigures namespace/id generator)

- `src/storage/opfsTempStream.ts:56` (fn)

```ts
resetOpfsProbesForTestsCore(); configureOpfsIdGenerator(generateUuid); configureOpfsNamespacePrefix(getStorageNamespacePrefix());
```

- `packages/engine/src/engine/storage/opfsStream.ts:269` (fn)

```ts
blockedStorageManagers = new WeakSet<object>(); activeOpfsHandles.clear(); activeTempFiles.clear(); diagnosticLogger = null; customIdGenerator = null; opfsNamespacePrefix = ''; resetForegroundTransferLeasesForTests();
```

### resolveStorage — rename

- `src/hooks/useLastRouteMemory.ts:10` (fn)

```ts
try { if (typeof window === 'undefined' || !window.localStorage) return null; return window.localStorage; } catch { return null; }
```

- `src/hooks/workspaceStore/useRollingBackupActions.ts:35` (arrow-any)

```ts
deps.storage ?? ROLLING_BACKUP_STORAGE_PORT
```

- `src/hooks/workspaceStore/useOpfsColdOffload.ts:56` (arrow-any)

```ts
deps.storage ?? OPFS_COLD_STORE_PORT
```

- `src/hooks/workspaceStore/useOpfsVaultActions.ts:83` (arrow-any)

```ts
deps.storage ?? OPFS_VAULT_STORAGE_PORT
```

### safeUnzipArchive — rename

- `src/domain/inputSanitization.ts:105` (fn)

```ts
const entries = engineSafeUnzipArchive(bytes, options); for (const entryPath in entries) { if (/^[\\/]|^[A-Za-z]:|\.\.|\0/.test(entryPath)) { throw new Error('ZIP archive has an entry that escapes the archive root.'); } } return entries;
```

- `packages/engine/src/engine/primitives/sanitization.ts:174` (fn)

```ts
const archiveName = sanitizeSingleLineText(options.archiveName || 'archive.zip', 180) || 'archive.zip'; const maxArchiveBytes = options.maxArchiveBytes ?? MAX_ZIP_ARCHIVE_BYTES; const maxEntries = options.maxEntries ?? MAX_ZIP_ENTRY_COUNT; const maxEntryBytes = options.maxEntryBytes ?? MAX_ZIP_ENTRY_BYTES; const maxTotalUncompressedBytes = options.maxTotalUncompressedBytes ?? MAX_ZIP_UNCOMPRESSED_TOTAL_BYTES; const entryFilter = options.entryFilter; const sizeCheck = validateUploadFileSize( archiveName, bytes.byteLength, maxArchiveBytes, 'a ZIP archive' ); if (!sizeCheck.ok) { throw new Error(sizeCheck.error); } let entryCount = 0; let declaredTotalBytes = 0; let actualTotalBytes = 0; const sanitizedMap: Record<string, Uint8Array> = Object.create(null); class ZipRefusalError extends Error {} const entryDamagedMessage = (entryName: string): string => `Entry "${sanitizeSingleLineText(entryName, 120)}" inside "${archiveName}" is damaged: its size does not match its header. Check the backup file.`; const entries: Array<{ name: string; declaredSize: number; actualSize: number; ended: boolean; }> = []; try { const unzip = new Unzip(); unzip.register(UnzipPassThrough); unzip.register(UnzipInflate); unzip.onfile = (file) => { entryCount++; if (entryCount > maxEntries) { throw new ZipRefusalError( `ZIP archive "${archiveName}" contains more than ${maxEntries.toLocaleString('en-US')} entries and was rejected to prevent resource exhaustion.` ); } const declaredSize = Number(file.originalSize) || 0; if (declaredSize > maxEntryBytes) { throw new ZipRefusalError( `Entry "${sanitizeSingleLineText(file.name, 120)}" inside "${archiveName}" expands to ${formatReadableByteLimit(declaredSize)}, exceeding the ${formatReadableByteLimit(maxEntryBytes)} per-file limit.` ); } declaredTotalBytes += declaredSize; if (declaredTotalBytes > maxTotalUncompressedBytes) { throw new ZipRefusalError( `ZIP archive "${archiveName}" expands beyond the ${formatReadableByteLimit(maxTotalUncompressedBytes)} safety limit.` ); } const keep = entryFilter ? Boolean(entryFilter(file.name)) : true; const state = { name: file.name, declaredSize, actualSize: 0, ended: false }; entries.push(state); const chunks: Uint8Array[] = []; file.ondata = (_err, data, final) => { if (_err) throw _err; if (data && data.byteLength > 0) { state.actualSize += data.byteLength; if (state.actualSize > maxEntryBytes) { throw new ZipRefusalError( `Entry "${sanitizeSingleLineText(file.name, 120)}" inside "${archiveName}" exceeds the ${formatReadableByteLimit(maxEntryBytes)} decompressed file limit.` ); } if (state.actualSize > declaredSize) { throw new ZipRefusalError(entryDamagedMessage(file.name)); } if (keep) chunks.push(data); } if (final) { state.ended = true; if (state.actualSize !== declaredSize) { throw new ZipRefusalError(entryDamagedMessage(file.name)); } if (keep && isSafeRecordKey(file.name)) { actualTotalBytes += state.actualSize; if (actualTotalBytes > maxTotalUncompressedBytes) { throw new ZipRefusalError( `ZIP archive "${archiveName}" decompressed to more than ${formatReadableByteLimit(maxTotalUncompressedBytes)} and was rejected.` ); } const out = new Uint8Array(state.actualSize); let at = 0; for (const chunk of chunks) { out.set(chunk, at); at += chunk.byteLength; } sanitizedMap[file.name] = out; } } }; file.start(); }; unzip.push(bytes, true); for (const entry of entries) { if (!entry.ended || entry.actualSize !== entry.declaredSize) { throw new ZipRefusalError(entryDamagedMessage(entry.name)); } } } catch (err) { if (err instanceof ZipRefusalError) throw err; throw new Error( `Could not open ZIP archive "${archiveName}". Ensure the file is a valid, uncorrupted .zip archive.` ); } if (entryCount === 0) { const min = Math.max(0, bytes.byteLength - 65557); let hasEndRecord = false; for (let i = bytes.byteLength - 22; i >= min; i--) { if ( bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06 ) { hasEndRecord = true; break; } } if (!hasEndRecord) { throw new Error( `Could not open ZIP archive "${archiveName}". Ensure the file is a valid, uncorrupted .zip archive.` ); } } return sanitizedMap;
```

### shouldMaskFlip — same-behaviour equivalent (same ISO mask formula; engine merge blocked by submodule push)

- `packages/engine/src/engine/primitives/qrCodec.ts:393` (fn)

```ts
switch (mask) { case 0: return (r + c) % 2 === 0; case 1: return r % 2 === 0; case 2: return c % 3 === 0; case 3: return (r + c) % 3 === 0; case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; case 5: return ((r * c) % 2) + ((r * c) % 3) === 0; case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0; case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0; default: return false; }
```

- `packages/engine/src/engine/primitives/qrDecoder.ts:282` (fn)

```ts
switch (mask) { case 0: return (row + col) % 2 === 0; case 1: return row % 2 === 0; case 2: return col % 3 === 0; case 3: return (row + col) % 3 === 0; case 4: return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0; case 5: return ((row * col) % 2) + ((row * col) % 3) === 0; case 6: return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0; case 7: return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0; default: return false; }
```

### supportsLanWebRtcP2p — same-behaviour facade (delegates to engine core)

- `src/storage/p2pLanChannel.ts:34` (fn)

```ts
return supportsLanWebRtcP2pCore();
```

- `packages/engine/src/engine/storage/lanWebRtcTransport.ts:58` (fn)

```ts
return typeof RTCPeerConnection !== 'undefined';
```

### triggerIndexedDbOpfsDump — same-behaviour facade (delegates to engine core)

- `src/storage/storageProbes.ts:77` (fn)

```ts
triggerIndexedDbOpfsDumpCore(dbName, reason);
```

- `packages/engine/src/engine/storage/browserProbes.ts:380` (fn)

```ts
if (!registeredIndexedDbOpfsDumper) return; try { void registeredIndexedDbOpfsDumper(dbName, reason).catch(() => {}); } catch { }
```

### withCrossTabLock — same-behaviour facade (delegates to engine core)

- `src/storage/localSyncFolderHandles.ts:46` (fn)

```ts
return withCrossTabLockCore(lockName, task, options);
```

- `packages/engine/src/engine/storage/crossTabSync.ts:20` (fn)

```ts
const prev = inTabLockQueues.get(lockName) ?? Promise.resolve(); const lockTimeoutMs = Math.max(10, options?.timeoutMs ?? DEFAULT_WEB_LOCK_TIMEOUT_MS); const executeWithWebLock = async (): Promise<T> => { const locks = getSafeWebLocks(); if (!locks) { return task(); } let callbackEntered = false; let timedOutFallback = false; let timer: ReturnType<typeof setTimeout> | null = null; let graceTimer: ReturnType<typeof setTimeout> | null = null; const controller = typeof AbortController === 'function' ? new AbortController() : null; const cleanupTimers = () => { if (timer !== null) { clearTimeout(timer); timer = null; } if (graceTimer !== null) { clearTimeout(graceTimer); graceTimer = null; } }; const runWithRequest = async (useSignal: boolean): Promise<T> => { return new Promise<T>((resolve, reject) => { let settled = false; const finishResolve = (val: T) => { if (settled) return; settled = true; cleanupTimers(); untrackPending(); resolve(val); }; const finishReject = (err: unknown) => { if (settled) return; settled = true; cleanupTimers(); untrackPending(); reject(err); }; const triggerFallback = () => { if (settled || callbackEntered) return; timedOutFallback = true; if (controller && !controller.signal.aborted) { try { controller.abort(); } catch { } } task().then(finishResolve, finishReject); }; const untrackPending = registerPendingWebLockAbort(() => { if (callbackEntered || settled) return; if (controller && !controller.signal.aborted) { try { controller.abort(); } catch { } } graceTimer = setTimeout(triggerFallback, 25); }); timer = setTimeout(triggerFallback, lockTimeoutMs); const reqOpts: { mode?: 'exclusive' | 'shared'; signal?: AbortSignal } = useSignal && controller ? { mode: 'exclusive', signal: controller.signal } : { mode: 'exclusive' }; try { const reqPromise = locks.request(lockName, reqOpts, async () => { if (timedOutFallback || settled) { return undefined as unknown as T; } callbackEntered = true; cleanupTimers(); untrackPending(); return await task(); }); Promise.resolve(reqPromise).then( (val) => { if (!timedOutFallback) { finishResolve(val); } }, (err) => { if (timedOutFallback || settled) return; if (callbackEntered) { finishReject(err); return; } if (useSignal && controller && err instanceof TypeError) { cleanupTimers(); untrackPending(); runWithRequest(false).then(finishResolve, finishReject); return; } timedOutFallback = true; task().then(finishResolve, finishReject); } ); } catch (syncErr) { if (callbackEntered || timedOutFallback) { finishReject(syncErr); return; } if (useSignal && controller && syncErr instanceof TypeError) { cleanupTimers(); untrackPending(); runWithRequest(false).then(finishResolve, finishReject); return; } timedOutFallback = true; task().then(finishResolve, finishReject); } }); }; return runWithRequest(Boolean(controller)); }; const run = prev.catch(() => undefined).then(executeWithWebLock); const settled = run.then( () => undefined, () => undefined ); inTabLockQueues.set(lockName, settled); return run.finally(() => { if (inTabLockQueues.get(lockName) === settled) { inTabLockQueues.delete(lockName); } });
```

### writeTempOpfsFile — same-behaviour facade (delegates to engine core)

- `src/storage/opfsTempStream.ts:80` (fn)

```ts
return writeTempOpfsFileCore(prefix, data, extension, options);
```

- `packages/engine/src/engine/storage/opfsStream.ts:897` (fn)

```ts
const releaseLease = acquireForegroundTransferLease(); try { const tmpDir = await getOpfsSubdir('tmp', true); if (!tmpDir) return null; const fileName = buildTempOpfsFileName(prefix, extension); markTempOpfsFileActive(fileName); let writeSucceeded = false; try { await writeFileToOpfsDir(tmpDir, fileName, data); writeSucceeded = true; return { fileName }; } finally { if (!writeSucceeded || !options?.keepActiveAfterWrite) { unmarkTempOpfsFileActive(fileName); } } } finally { releaseLease(); }
```

### writeTempOpfsFileStreamed — same-behaviour facade (delegates to engine core)

- `src/storage/opfsTempStream.ts:69` (fn)

```ts
return writeTempOpfsFileStreamedCore(prefix, extension, produceChunks, options);
```

- `packages/engine/src/engine/storage/opfsStream.ts:825` (fn)

```ts
const releaseLease = acquireForegroundTransferLease(); try { const tmpDir = await getOpfsSubdir('tmp', true); if (!tmpDir) return null; const fileName = buildTempOpfsFileName(prefix, extension); markTempOpfsFileActive(fileName); let writeSucceeded = false; const runAttempt = async (): Promise<StreamedOpfsTempFileResult<T>> => { const fh = await tmpDir.getFileHandle(fileName, { create: true }); const sink = await openOpfsHandleSink(fh); let meta!: T; let flushedSize: number | null = null; await runOpfsHandleBody(sink.handle, async () => { meta = await produceChunks(async (chunk) => { if (typeof chunk === 'string' && chunk.length === 0) return; if (chunk instanceof Uint8Array && chunk.byteLength === 0) return; await sink.writeChunk(chunk); }); flushedSize = await sink.flushAndSize(); }); const file = await fh.getFile(); return { fileName, byteSize: Number(file.size) || flushedSize || 0, blob: file, meta, }; }; try { let result!: StreamedOpfsTempFileResult<T>; let quotaCleanupPending = false; await runOpfsWriteWithQuotaRetry( async () => { try { result = await runAttempt(); } catch (err) { if (isOpfsQuotaError(err) && !quotaCleanupPending) { quotaCleanupPending = true; await removeOpfsEntrySafe(tmpDir, fileName); } throw err; } }, (filesRemoved) => `Corrective action: QuotaExceededError during streamed OPFS export "${fileName}" — purged ${filesRemoved} /tmp file(s) and retrying once` ); writeSucceeded = true; return result; } finally { if (!writeSucceeded) { unmarkTempOpfsFileActive(fileName); await removeOpfsEntrySafe(tmpDir, fileName); } else if (!options?.keepActiveAfterWrite) { unmarkTempOpfsFileActive(fileName); } } } finally { releaseLease(); }
```

## Engine-only pairs that this branch cannot change

`packages/engine` is the `AskKim/offline-pwa-engine` submodule. It has no push credentials in this chat, so an
engine commit cannot land through this branch. The engine-internal pairs are:

- `escapeCsvCell` — `packages/engine/src/engine/codecs/csvCells.ts` (20,000-char cap) vs `packages/engine/src/features/csv-exporter/csvExporter.ts` (32,000-char cap). Different caps: rename one in the engine repo (for example `escapeExportCsvCell` in the feature).
- `gfMultiply` — `qrCodec.ts` (bitwise) vs `qrDecoder.ts` (GF log/exp tables); same GF(256) polynomial 0x11d. Merge into one engine helper.
- `shouldMaskFlip` — `qrCodec.ts` vs `qrDecoder.ts`; same eight ISO/IEC 18004 mask formulas, parameter names only differ. Merge into one engine helper.

## Resolution (same branch)

- Renamed (different behaviour, one name now means one thing): `KeeperActionField` → `RecoveryKeeperActionField` (Wiped recovery dialog); `addDaysIso` in `calendarImportSample.ts` → `compactDayOffsetIso`; `animalLabel` → `evansAnimalRecordLabel` in `evansReader.ts` and `formatCalendarAnimalLabel` in `CalendarImportModal.tsx`; `canonicalize` in `backupStatus.ts` → `canonicalizeFingerprintValue`; `createDefaultSubunitOpenMap` in `settingsSyncTypes.tsx` → `createDefaultSettingsSectionOpenMap`; `deterministicEntityId` → `herdBossEntityId` (HerdBoss) and `pedigreeImportEntityId` (pedigree importer); `diffCalendarDaysIso` in `alerts.ts` → `calendarDaysBetweenOrNaN`; `formatBytes` in `StorageStressPage.tsx` → `formatStressBytes`; `markOfflineHelperDownloaded` → `cacheOfflineHelperMarker` (`sw.ts`) and `markOfflineHelperStateDownloaded` (`pwaUpdateManager.ts`); `notify` → `notifyPwaUpdateSubscribers` (`pwaUpdateManager.ts`) and `notifyPdfPrintWarningSubscribers` (`pdfPrintWarningStore.ts`); `publish` in `simulatedFaults.ts` → `publishSimulatedFaults`; `readKeeperAction` in `WipedStorageRecoveryModal.tsx` → `readRecoveryKeeperAction`; `resolveStorage` → `resolveRouteStorage`, `resolveOpfsVaultStorage`, `resolveRollingBackupStorage` (a merge from main removed `useOpfsColdOffload`'s `resolveStorage` before landing); `safeUnzipArchive` domain wrapper → `safeUnzipArchiveStrict`; `resetOpfsProbesForTests` app wrapper → `resetPedigreeOpfsProbesForTests`; lazy `logBreedingAction` export → `lazyBreeding` (the public `useBreeding` wrapper keeps its name).
- Same behaviour kept under one name because the single implementation is the shared engine/lazy helper and the app copy is the deliberate thin facade: `detectCurrentDeviceTier`, `getSafeLocalStorage`, `getSafeSessionStorage`, `probeBroadcastChannelSupport`, `purgeOpfsTmp`, `readTempOpfsFileAsBlob`, `registerIndexedDbOpfsDumper`, `supportsLanWebRtcP2p`, `triggerIndexedDbOpfsDump`, `withCrossTabLock`, `writeTempOpfsFile`, `writeTempOpfsFileStreamed`, `logBreedingAction`. `src/app/__tests__/imageOptimizerTierParity.test.ts` pins the tier delegation.
- Re-scan after the renames: 15 names remain, all in the same-behaviour facade list plus the 3 engine-internal pairs below.

## Decisions taken

- Different behaviour: rename each one so one name means one thing, update callers and tests, keep exported entry points used by other modules stable where they are shared barrels.
- Same behaviour: the thin app-side facades already delegate to the one engine implementation; `logBreedingAction` delegates to the lazy implementation; `detectCurrentDeviceTier` delegates to the storage implementation. The engine copy stays the single body. Tests that cover these paths stay as the behaviour pins.
- `resetOpfsProbesForTests` in `src/storage/opfsTempStream.ts` is renamed because it also re-applies the app namespace prefix and id generator after the engine reset, which the engine core does not do.

