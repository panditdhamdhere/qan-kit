import { ErrorCodes, QanError } from './errors.js';

export const XLINK_DOCKER_DOCS = 'https://docs.qanplatform.com/testnet/setup/qan-xlink/docker';

export interface XlinkStatus {
  bound: boolean;
  expiresAt: Date | null;
}

/**
 * QAN XLINK is mid-change. Do not call the deprecated xlinkSet RPC and do not
 * pin a contract ABI. Implementations live behind this interface.
 *
 * TODO: swap the default once the public ABI settles.
 * https://docs.qanplatform.com/testnet/setup/qan-xlink/docker
 * https://docs.qanplatform.com/testnet/qan-api-methods/qan_xlinkvalid
 */
export interface XlinkProvider {
  getStatus(address: `0x${string}`): Promise<XlinkStatus>;
}

export class NotImplementedXlinkProvider implements XlinkProvider {
  async getStatus(_address: `0x${string}`): Promise<XlinkStatus> {
    throw new QanError(
      ErrorCodes.XLINK_NOT_IMPLEMENTED,
      'XLINK status is not implemented in this build.',
      `The protocol is still changing, and the contract ABI is not public, so qan-kit does not hardcode it. Docs: ${XLINK_DOCKER_DOCS}`,
    );
  }
}

/**
 * Documented lookup: GET {rpc}/xlinkValid/{address}/ with a string field
 * Validity (unix seconds). This does not call xlinkSet and does not pin an ABI.
 */
export class HttpXlinkProvider implements XlinkProvider {
  constructor(
    private readonly rpcUrl = 'https://rpc-testnet.qanplatform.com',
    private readonly fetchImpl: typeof fetch = globalThis.fetch,
    private readonly now: () => number = Date.now,
  ) {}

  async getStatus(address: `0x${string}`): Promise<XlinkStatus> {
    const url = `${this.rpcUrl.replace(/\/$/, '')}/xlinkValid/${address}/`;
    let response: Response;
    try {
      response = await this.fetchImpl(url);
    } catch (cause) {
      throw rejected('XLINK validity lookup failed.', cause);
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch (cause) {
      throw rejected('XLINK validity response was not JSON.', cause);
    }

    const validity = readValidity(body);
    if (!response.ok || validity === undefined) {
      throw rejected('XLINK validity response did not include a string Validity.');
    }
    if (!/^\d+$/.test(validity)) {
      throw rejected('XLINK Validity was not a unix timestamp.');
    }
    const expiresAt = new Date(Number(validity) * 1000);
    return { bound: expiresAt.getTime() > this.now(), expiresAt };
  }
}

function readValidity(body: unknown): string | undefined {
  if (!body || typeof body !== 'object' || !('Validity' in body)) return undefined;
  const value = (body as { Validity?: unknown }).Validity;
  return typeof value === 'string' ? value : undefined;
}

function rejected(message: string, cause?: unknown): QanError {
  return new QanError(
    ErrorCodes.XLINK_REJECTED,
    message,
    `Start qanplatform/xlink:testnet, fund the address it prints, and keep it running. ${XLINK_DOCKER_DOCS}`,
    cause === undefined ? undefined : { cause },
  );
}
