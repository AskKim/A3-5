/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the Google Drive AppFolder and OneDrive AppRoot connections for optional cloud app-folder sync so backups can be listed, downloaded, uploaded and deleted.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cloud App-Folder Sync transports: `createGoogleDriveAppFolderTransport`, `createOneDriveAppRootTransport` and `createCloudSyncTransport(provider)`; each implements `CloudSyncTransport` for its provider.
 */

import {
  CloudRemoteFileEntry,
  CloudSyncProvider,
  getCloudSyncMemoryToken,
  nowEpochMs,
  recordAcceptedResponseDateSkew,
} from './shared';
import {
  fetchWithTimeout,
  assertCloudResponseOk,
  requireCloudSyncToken,
  listPagedFiles,
  readBoundedResponseText,
} from './httpHelpers';
import type { CloudSyncTransport } from './httpHelpers';

const JSON_CONTENT_TYPE = 'Content-Type: application/json; charset=UTF-8';

export function createGoogleDriveAppFolderTransport(
  getAccessToken: () => string | null = () => getCloudSyncMemoryToken('google_drive')
): CloudSyncTransport {
  const requireToken = () =>
    requireCloudSyncToken('google_drive', getAccessToken, 'Google Drive AppFolder access token is missing.');

  return {
    provider: 'google_drive',
    listFiles: () =>
      listPagedFiles(
        'google_drive',
        requireToken,
        'https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=nextPageToken,files(id,name,size,modifiedTime)&pageSize=200&orderBy=modifiedTime%20desc',
        (data, url) => {
          const files = (data.files ?? []) as Array<{ id?: string; name?: string; size?: string; modifiedTime?: string }>;
          const token = data.nextPageToken as string | undefined;
          return {
            entries: files.filter((f) => f.id && f.name).map((f) => ({ id: f.id!, name: f.name!, sizeBytes: f.size ? Number(f.size) || undefined : undefined, modifiedAtIso: f.modifiedTime })),
            next: token ? `${url.split('&pageToken=')[0]}&pageToken=${encodeURIComponent(token)}` : undefined,
          };
        }
      ),

    async downloadFileText(file: CloudRemoteFileEntry, maxBytes?: number): Promise<string> {
      const token = requireToken();
      const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`;
      const res = await fetchWithTimeout(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      await assertCloudResponseOk('google_drive', res, false);
      const text = maxBytes === undefined
        ? await res.text()
        : await readBoundedResponseText('google_drive', res, maxBytes);
      recordAcceptedResponseDateSkew(res);
      return text;
    },

    async uploadJsonFile(
      fileName: string,
      jsonText: string,
      existingFileId?: string
    ): Promise<CloudRemoteFileEntry> {
      const token = requireToken();
      if (existingFileId) {
        const url = `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
          existingFileId
        )}?uploadType=media&fields=id,name,size,modifiedTime`;
        const res = await fetchWithTimeout(url, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: jsonText,
        });
        await assertCloudResponseOk('google_drive', res, true);
        const created = (await res.json()) as {
          id?: string;
          name?: string;
          size?: string;
          modifiedTime?: string;
        };
        recordAcceptedResponseDateSkew(res);
        return {
          id: created.id || existingFileId,
          name: created.name || fileName,
          sizeBytes: created.size ? Number(created.size) || undefined : undefined,
          modifiedAtIso: created.modifiedTime,
        };
      }

      const boundary = `cp_drive_boundary_${nowEpochMs().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
      const metadata = JSON.stringify({
        name: fileName,
        parents: ['appDataFolder'],
        mimeType: 'application/json',
      });
      const multipartBody = [
        `--${boundary}`,
        JSON_CONTENT_TYPE,
        '',
        metadata,
        `--${boundary}`,
        JSON_CONTENT_TYPE,
        '',
        jsonText,
        `--${boundary}--`,
      ].join('\r\n');

      const res = await fetchWithTimeout(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,modifiedTime',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body: multipartBody,
        }
      );
      await assertCloudResponseOk('google_drive', res, true);
      const created = (await res.json()) as {
        id?: string;
        name?: string;
        size?: string;
        modifiedTime?: string;
      };
      recordAcceptedResponseDateSkew(res);
      return {
        id: created.id || fileName,
        name: created.name || fileName,
        sizeBytes: created.size ? Number(created.size) || undefined : undefined,
        modifiedAtIso: created.modifiedTime,
      };
    },

    async deleteFile(file: CloudRemoteFileEntry): Promise<void> {
      const token = requireToken();
      const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}`;
      const res = await fetchWithTimeout(url, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      await assertCloudResponseOk('google_drive', res, false);
      recordAcceptedResponseDateSkew(res);
    },
  };
}

export function createOneDriveAppRootTransport(
  getAccessToken: () => string | null = () => getCloudSyncMemoryToken('onedrive')
): CloudSyncTransport {
  const requireToken = () =>
    requireCloudSyncToken('onedrive', getAccessToken, 'OneDrive AppRoot access token is missing.');

  return {
    provider: 'onedrive',
    listFiles: () =>
      listPagedFiles(
        'onedrive',
        requireToken,
        'https://graph.microsoft.com/v1.0/me/drive/special/approot/children?$select=id,name,size,lastModifiedDateTime&$top=200',
        (data) => {
          const files = (data.value ?? []) as Array<{ id?: string; name?: string; size?: number; lastModifiedDateTime?: string }>;
          const next = data['@odata.nextLink'] as string | undefined;
          return {
            entries: files.filter((f) => f.id && f.name).map((f) => ({ id: f.id!, name: f.name!, sizeBytes: typeof f.size === 'number' ? f.size : undefined, modifiedAtIso: f.lastModifiedDateTime })),
            // Only ever follow a nextLink back to Graph, so the token cannot leak to another host.
            next: next?.startsWith('https://graph.microsoft.com/') ? next : undefined,
          };
        }
      ),

    async downloadFileText(file: CloudRemoteFileEntry, maxBytes?: number): Promise<string> {
      const token = requireToken();
      const url = `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(
        file.id
      )}/content`;
      const res = await fetchWithTimeout(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      await assertCloudResponseOk('onedrive', res, false);
      const text = maxBytes === undefined
        ? await res.text()
        : await readBoundedResponseText('onedrive', res, maxBytes);
      recordAcceptedResponseDateSkew(res);
      return text;
    },

    async uploadJsonFile(
      fileName: string,
      jsonText: string
    ): Promise<CloudRemoteFileEntry> {
      const token = requireToken();
      const url = `https://graph.microsoft.com/v1.0/me/drive/special/approot:/${encodeURIComponent(
        fileName
      )}:/content`;
      const res = await fetchWithTimeout(url, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: jsonText,
      });
      await assertCloudResponseOk('onedrive', res, true);
      const created = (await res.json()) as {
        id?: string;
        name?: string;
        size?: number;
        lastModifiedDateTime?: string;
      };
      recordAcceptedResponseDateSkew(res);
      return {
        id: created.id || fileName,
        name: created.name || fileName,
        sizeBytes: typeof created.size === 'number' ? created.size : undefined,
        modifiedAtIso: created.lastModifiedDateTime,
      };
    },

    async deleteFile(file: CloudRemoteFileEntry): Promise<void> {
      const token = requireToken();
      const url = `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(file.id)}`;
      const res = await fetchWithTimeout(url, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      await assertCloudResponseOk('onedrive', res, false);
      recordAcceptedResponseDateSkew(res);
    },
  };
}

export function createCloudSyncTransport(provider: CloudSyncProvider): CloudSyncTransport {
  return provider === 'onedrive'
    ? createOneDriveAppRootTransport()
    : createGoogleDriveAppFolderTransport();
}
