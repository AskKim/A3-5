/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The direct phone-to-phone LAN channel wraps the shared WebRTC transport with
 * this app's signalling tokens and sync folder handoff. These tests pin the wiring without a
 * real network.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/p2pLanChannel.ts` delegates transport to `@engine/storage/lanWebRtcTransport` and
 * folder reconciliation to `src/storage/localSyncChannels.ts`; both are mocked here so the
 * adapter's message decoding, ack routing and resume/fallback branches run directly.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createSession: vi.fn(),
  supports: vi.fn(),
  encode: vi.fn(),
  decode: vi.fn(),
  parse: vi.fn(),
  resume: vi.fn(),
  sync: vi.fn(),
  nowIso: vi.fn(() => '2026-12-27T00:00:00.000Z'),
}));

vi.mock('@engine/storage/lanWebRtcTransport', () => ({
  createGenericLanWebRtcSession: mocks.createSession,
  supportsLanWebRtcP2p: mocks.supports,
}));

vi.mock('../localSyncChannels', () => ({
  resumePersistedDirectorySyncIfGranted: mocks.resume,
  syncWithPickedDirectory: mocks.sync,
}));

vi.mock('../../domain/p2pSyncProtocol', () => ({
  encodeP2pSignalToken: mocks.encode,
  decodeP2pSignalToken: mocks.decode,
  parseP2pWireOrDeltaPayload: mocks.parse,
}));

vi.mock('../../domain/models', () => ({
  nowIsoUtc: mocks.nowIso,
}));

import {
  createLanP2pSession,
  reconcileWithPickedSyncFolder,
  supportsLanWebRtcP2p,
} from '../p2pLanChannel';

interface CapturedTransportOptions {
  deviceId: string;
  dataChannelLabel: string;
  chunkKind: string;
  signalPrefixLabel: string;
  getNowIso: () => string;
  encodeSignal: (envelope: unknown) => string;
  decodeSignal: (token: string) => unknown;
  onTextMessage: (rawText: string) => void;
  onStateChange?: (state: string, detail?: string) => void;
  onError?: (message: string) => void;
}

function captureTransportOptions(): CapturedTransportOptions {
  const transport = {
    getState: vi.fn(() => 'idle'),
    createOfferToken: vi.fn(async () => 'offer-token'),
    acceptOfferAndCreateAnswerToken: vi.fn(async () => 'answer-token'),
    completeHandshakeWithAnswer: vi.fn(async () => undefined),
    sendMessage: vi.fn(),
    close: vi.fn(),
  };
  mocks.createSession.mockReturnValue(transport);
  createLanP2pSession({
    deviceId: 'device-a',
    onDeltaOperations: vi.fn(),
    onAckReceived: vi.fn(),
    onStateChange: vi.fn(),
    onError: vi.fn(),
  });
  return mocks.createSession.mock.calls[0]?.[0] as CapturedTransportOptions;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.nowIso.mockReturnValue('2026-12-27T00:00:00.000Z');
  mocks.supports.mockReturnValue(true);
  mocks.encode.mockReturnValue('encoded-token');
  mocks.decode.mockReturnValue({ decoded: true });
});

describe('supportsLanWebRtcP2p', () => {
  it('delegates the capability probe to the shared transport', () => {
    mocks.supports.mockReturnValueOnce(false);
    expect(supportsLanWebRtcP2p()).toBe(false);
    mocks.supports.mockReturnValueOnce(true);
    expect(supportsLanWebRtcP2p()).toBe(true);
  });
});

describe('createLanP2pSession', () => {
  it('configures the transport with local-only framing and the app signal codec', () => {
    const options = captureTransportOptions();

    expect(options.deviceId).toBe('device-a');
    expect(options.dataChannelLabel).toBe('pedigree-sync');
    expect(options.chunkKind).toBe('cp-lan-chunk-v1');
    expect(options.signalPrefixLabel).toBe('CP-LAN1:...');
    expect(options.getNowIso()).toBe('2026-12-27T00:00:00.000Z');
    expect(options.encodeSignal({ a: 1 })).toBe('encoded-token');
    expect(mocks.encode).toHaveBeenCalledWith({ a: 1 });
    expect(options.decodeSignal('token')).toEqual({ decoded: true });
    expect(mocks.decode).toHaveBeenCalledWith('token');
  });

  it('returns controller methods that forward to the transport', async () => {
    const transport = {
      getState: vi.fn(() => 'open'),
      createOfferToken: vi.fn(async () => 'offer'),
      acceptOfferAndCreateAnswerToken: vi.fn(async () => 'answer'),
      completeHandshakeWithAnswer: vi.fn(async () => undefined),
      sendMessage: vi.fn(),
      close: vi.fn(),
    };
    mocks.createSession.mockReturnValue(transport);
    const controller = createLanP2pSession({
      deviceId: 'device-b',
      onDeltaOperations: vi.fn(),
    });

    expect(controller.getState()).toBe('open');
    await expect(controller.createOfferToken()).resolves.toBe('offer');
    await expect(controller.acceptOfferAndCreateAnswerToken('offer-in')).resolves.toBe('answer');
    await controller.completeHandshakeWithAnswer('answer-in');
    controller.sendWireMessage({ kind: 'pedigree-p2p-delta-v1', operations: [] } as never);
    controller.close();

    expect(transport.acceptOfferAndCreateAnswerToken).toHaveBeenCalledWith('offer-in');
    expect(transport.completeHandshakeWithAnswer).toHaveBeenCalledWith('answer-in');
    expect(transport.sendMessage).toHaveBeenCalledTimes(1);
    expect(transport.close).toHaveBeenCalledTimes(1);
  });

  it('routes an ack message to onAckReceived and not to delta delivery', () => {
    const ack = { kind: 'pedigree-p2p-ack-v1', messageId: 'm1' };
    mocks.parse.mockReturnValueOnce({ messageKind: 'ack', ack });
    const onDelta = vi.fn();
    const onAck = vi.fn();
    mocks.createSession.mockReturnValue({});
    createLanP2pSession({ deviceId: 'd', onDeltaOperations: onDelta, onAckReceived: onAck });
    const options = mocks.createSession.mock.calls[0]?.[0] as CapturedTransportOptions;

    options.onTextMessage('{"ack":true}');

    expect(onAck).toHaveBeenCalledWith(ack);
    expect(onDelta).not.toHaveBeenCalled();
  });

  it('delivers delta operations with the sender device id', () => {
    const operations = [{ op: 'upsert' }];
    mocks.parse.mockReturnValueOnce({
      messageKind: 'delta',
      operations,
      senderDeviceId: 'device-z',
    });
    const onDelta = vi.fn();
    mocks.createSession.mockReturnValue({});
    createLanP2pSession({ deviceId: 'd', onDeltaOperations: onDelta });
    const options = mocks.createSession.mock.calls[0]?.[0] as CapturedTransportOptions;

    options.onTextMessage('raw');

    expect(onDelta).toHaveBeenCalledWith(operations, 'device-z');
  });

  it('reports a decode failure to onError with its message, or a fallback sentence', () => {
    mocks.parse.mockImplementationOnce(() => {
      throw new Error('bad frame');
    });
    const errors: string[] = [];
    mocks.createSession.mockReturnValue({});
    createLanP2pSession({
      deviceId: 'd',
      onDeltaOperations: vi.fn(),
      onError: (message) => errors.push(message),
    });
    const first = mocks.createSession.mock.calls[0]?.[0] as CapturedTransportOptions;
    first.onTextMessage('nonsense');

    mocks.parse.mockImplementationOnce(() => {
      throw 'not an Error';
    });
    createLanP2pSession({
      deviceId: 'd',
      onDeltaOperations: vi.fn(),
      onError: (message) => errors.push(message),
    });
    const second = mocks.createSession.mock.calls[1]?.[0] as CapturedTransportOptions;
    second.onTextMessage('nonsense');

    expect(errors).toEqual(['bad frame', 'Invalid incoming LAN sync message.']);
  });
});

describe('reconcileWithPickedSyncFolder', () => {
  const baseParams = {
    deviceId: 'device-a',
    localOperations: [],
    masterBackupJson: '{"v":1}',
    passphrase: 'secret',
  };

  it('returns the resumed folder result without opening the directory picker', async () => {
    mocks.resume.mockResolvedValueOnce({
      resumed: true,
      folderName: 'LAN-shared',
      peerFilesRead: 3,
      incomingOps: [{ op: 'upsert' }],
      encryptedPeersSkipped: 1,
      wroteEncrypted: true,
    });

    const result = await reconcileWithPickedSyncFolder(baseParams);

    expect(result).toEqual({
      folderName: 'LAN-shared',
      peerFilesRead: 3,
      incomingOps: [{ op: 'upsert' }],
      encryptedPeersSkipped: 1,
      wroteEncrypted: true,
    });
    expect(mocks.resume).toHaveBeenCalledWith(baseParams);
    expect(mocks.sync).not.toHaveBeenCalled();
  });

  it('falls back to a freshly picked folder when no persisted grant resumed', async () => {
    mocks.resume.mockResolvedValueOnce({ resumed: false });
    mocks.sync.mockResolvedValueOnce({
      folderName: 'Picked-folder',
      peerFilesRead: 0,
      incomingOps: [],
      encryptedPeersSkipped: 0,
      wroteEncrypted: false,
    });

    const result = await reconcileWithPickedSyncFolder(baseParams);

    expect(mocks.sync).toHaveBeenCalledWith(baseParams);
    expect(result.folderName).toBe('Picked-folder');
  });
});
