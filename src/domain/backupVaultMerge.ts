/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

export { sha256HexPure } from '@engine/primitives/crypto';

export { buildExportCanaryProbe, verifyExportCanaryRoundTrip, computePedigreeReferencedIds } from './backupVaultMerge/exportCanary';

export { buildColdStoreBundle } from './backupVaultMerge/coldStoreBundle';
export type { ColdStoreIndexEntry, UnpackedColdStoreBundle } from './backupVaultMerge/coldStoreBundle';

export { extractColdIndexMetadataOnly } from './backupVaultMerge/coldStoreBundleUnpack';

export { unpackColdStoreBundle } from './backupVaultMerge/coldStoreBundleUnpack';

export { mergeRestoredBundleIntoSnapshot } from './backupVaultMerge/restoredBundleMerge';

export { rebuildColdStoreBundlesFromRestoredSnapshot, mergeColdStoreBundlesIntoExportSnapshot } from './backupVaultMerge/restoredBundleMerge';
export type { RebuiltColdStoreBundle } from './backupVaultMerge/restoredBundleMerge';
