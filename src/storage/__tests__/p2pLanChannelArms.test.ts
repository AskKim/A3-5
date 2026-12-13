/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the direct phone-to-phone sync channel. These tests stand in for the radio:
 * they check what the channel is told to listen for, and what it does with each message that arrives
 * on the wire — an acknowledgement, a bundle of changes, or rubbish.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S3 of `workorder-coverage-repo-sweep-3`. This file was at ZERO coverage: every suite mocks the
 * channel one level up, so nothing ever built it. The row's shape (a LAN folder, a browser without
 * WebRTC) was not the gap — the gap was that no test stood in for the transport, so the three message
 * branches in `onTextMessage` and the folder-reconcile hand-off never ran. Fixture note: the old
 * shape was "call the app, which mocks the channel away"; the new shape is a STAND-IN TRANSPORT that
 * keeps the options object it was handed, so the callbacks can be driven directly. Nothing about the
 * real WebRTC path is claimed here — only the wiring this file owns.
 */

import { describe, expect, it, vi } from 'vitest';

const transportState: {
  options: null | {
    dataChannelLabel: string;
    chunkKind: string;
    getNowIso: () => string;
    encodeSignal: (value: unknown) => string;
    decodeSignal: (token: string) => unknown;
    onTextMessage: (raw: string) => void;
  };
  sendMessage: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;
} = { options: null, sendMessage: vi.fn(), close: vi.fn() };

vi.mock('@engine/storage/lanWebRtcTransport', () => ({
  supportsLanWebRtcP2p: () => true,
  createGenericLanWebRtcSession: (options: typeof transportState.options) => {
    transportState.options = options;
    return {
      getState: () => 'idle',
      createOfferToken: async () => 'offer-token',
      acceptOfferAndCreateAnswerToken: async () => 'answer-token',
      completeHandshakeWithAnswer: async () => undefined,
      sendMessage: transportState.sendMessage,
      close: transportState.close,
    };
  },
}));

const folderCalls = { resume: vi.fn(), sync: vi.fn() };
vi.mock('../localSyncChannels', () => ({
  resumePersistedDirectorySyncIfGranted: (...args: unknown[]) => folderCalls.resume(...args),
  syncWithPickedDirectory: (...args: unknown[]) => folderCalls.sync(...args),
}));

import {
  createP2pAckWireMessage,
  createP2pDeltaWireMessage,
  type P2pWireMessage,
} from '../../domain/p2pSyncProtocol';
import type { SyncOperation } from '../../domain/syncOutbox';

type DeltaFn = (ops: SyncOperation[], senderDeviceId: string) => void;
type AckFn = (ack: Extract<P2pWireMessage, { kind: 'pedigree-p2p-ack-v1' }>) => void;
type ErrorFn = (message: string) => void;
import {
  createLanP2pSession,
  reconcileWithPickedSyncFolder,
  supportsLanWebRtcP2p,
} from '../p2pLanChannel';

describe('LAN channel — what it is built with', () => {
  it('asks for the LAN channel under its own label and hands the controller to the caller', async () => {
    const session = createLanP2pSession({
      deviceId: 'device-a',
      onDeltaOperations: () => undefined,
    });

    expect(supportsLanWebRtcP2p()).toBe(true);
    expect(transportState.options?.dataChannelLabel).toBe('pedigree-sync');
    expect(transportState.options?.chunkKind).toBe('cp-lan-chunk-v1');
    expect(transportState.options?.getNowIso()).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    expect(session.getState()).toBe('idle');
    await expect(session.createOfferToken()).resolves.toBe('offer-token');
    await expect(session.acceptOfferAndCreateAnswerToken('offer')).resolves.toBe('answer-token');
    session.sendWireMessage(createP2pAckWireMessage({
      senderDeviceId: 'device-a',
      receivedCount: 0,
      appliedCount: 0,
      taskOpsCount: 0,
      conflictCount: 0,
    }));
    expect(transportState.sendMessage).toHaveBeenCalledTimes(1);
    session.close();
    expect(transportState.close).toHaveBeenCalledTimes(1);
  });
});

describe('LAN channel — the handshake token', () => {
  it('wraps an envelope into a CP-LAN1 token and reads it back', () => {
    createLanP2pSession({ deviceId: 'device-a', onDeltaOperations: () => undefined });

    const envelope = { kind: 'offer', deviceId: 'device-a', sdp: 'v=0' };
    const token = transportState.options?.encodeSignal(envelope as never);

    expect(typeof token).toBe('string');
    expect(token).toContain('CP-LAN1:');
    // Reading it back runs the codec. This hand-made envelope has no real SDP, so the codec refuses
    // it with its keeper-facing message — that refusal IS the proof the decode arm ran.
    expect(() => transportState.options?.decodeSignal(String(token))).toThrow(
      /Invalid LAN P2P pairing code/
    );
  });
});

describe('LAN channel — what arrives on the wire', () => {
  function sessionWith(spy: { onDelta?: DeltaFn; onAck?: AckFn; onError?: ErrorFn }) {
    return createLanP2pSession({
      deviceId: 'device-a',
      onDeltaOperations: spy.onDelta ?? (() => undefined),
      onAckReceived: spy.onAck,
      onError: spy.onError,
    });
  }

  it('sends an acknowledgement to the ack handler and the operations to the delta handler', () => {
    const set = { onDelta: vi.fn<DeltaFn>(), onAck: vi.fn<AckFn>(), onError: vi.fn<ErrorFn>() };
    sessionWith(set);

    transportState.options?.onTextMessage(
      JSON.stringify(
        createP2pAckWireMessage({
          senderDeviceId: 'device-b',
          receivedCount: 3,
          appliedCount: 2,
          taskOpsCount: 1,
          conflictCount: 0,
        })
      )
    );
    expect(set.onAck).toHaveBeenCalledTimes(1);
    expect(set.onDelta).not.toHaveBeenCalled();

    transportState.options?.onTextMessage(
      JSON.stringify(createP2pDeltaWireMessage({ senderDeviceId: 'device-b', operations: [] }))
    );
    expect(set.onDelta).toHaveBeenCalledTimes(1);
    expect(set.onAck).toHaveBeenCalledTimes(1);
  });

  it('reports rubbish on the wire instead of throwing', () => {
    const set = { onDelta: vi.fn<DeltaFn>(), onAck: vi.fn<AckFn>(), onError: vi.fn<ErrorFn>() };
    sessionWith(set);

    expect(() => transportState.options?.onTextMessage('not a sync message')).not.toThrow();
    expect(set.onError).toHaveBeenCalledTimes(1);
    expect(String(set.onError.mock.calls[0][0])).toMatch(/\S/);
  });
});

describe('LAN channel — the folder hand-off', () => {
  it('uses the granted folder when there is one', async () => {
    folderCalls.resume.mockResolvedValue({
      resumed: true,
      folderName: 'Herd Sync',
      peerFilesRead: 2,
      incomingOps: [],
      encryptedPeersSkipped: 0,
      wroteEncrypted: false,
    });

    const result = await reconcileWithPickedSyncFolder({
      deviceId: 'device-a',
      localOperations: [],
      masterBackupJson: '{}',
    });

    expect(result.folderName).toBe('Herd Sync');
    expect(folderCalls.sync).not.toHaveBeenCalled();
  });

  it('asks for a folder when none is granted', async () => {
    folderCalls.resume.mockReset();
    folderCalls.sync.mockReset();
    folderCalls.resume.mockResolvedValue({ resumed: false });
    folderCalls.sync.mockResolvedValue({
      folderName: 'Picked',
      peerFilesRead: 1,
      incomingOps: [],
      encryptedPeersSkipped: 0,
      wroteEncrypted: false,
    });

    const result = await reconcileWithPickedSyncFolder({
      deviceId: 'device-a',
      localOperations: [],
      masterBackupJson: '{}',
      passphrase: 'secret',
    });

    expect(folderCalls.sync).toHaveBeenCalledTimes(1);
    expect(folderCalls.sync.mock.calls[0][0]).toMatchObject({ passphrase: 'secret' });
    expect(result.folderName).toBe('Picked');
  });
});
