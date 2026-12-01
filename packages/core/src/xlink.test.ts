import { describe, expect, it } from 'vitest';
import { HttpXlinkProvider, XLINK_DOCKER_DOCS } from './xlink.js';

const address = `0x${'ab'.repeat(20)}` as const;

describe('HttpXlinkProvider', () => {
  it('treats a future Validity string as bound', async () => {
    const expiry = Math.floor(Date.now() / 1000) + 3600;
    const seen: string[] = [];
    const provider = new HttpXlinkProvider(
      'https://rpc-testnet.qanplatform.com/',
      async (input) => {
        seen.push(String(input));
        return Response.json({ Validity: String(expiry) });
      },
    );
    const status = await provider.getStatus(address);
    expect(seen).toEqual([`https://rpc-testnet.qanplatform.com/xlinkValid/${address}/`]);
    expect(status.bound).toBe(true);
    expect(status.expiresAt?.toISOString()).toBe(new Date(expiry * 1000).toISOString());
  });

  it('treats an expired Validity string as unbound', async () => {
    const expiry = Math.floor(Date.now() / 1000) - 60;
    const provider = new HttpXlinkProvider('https://rpc-testnet.qanplatform.com', async () =>
      Response.json({ Validity: String(expiry) }),
    );
    const status = await provider.getStatus(address);
    expect(status.bound).toBe(false);
    expect(status.expiresAt?.getTime()).toBe(expiry * 1000);
  });

  it('fails closed when the body is not a string Validity', async () => {
    const bodies = [
      { Validity: 1_700_000_000 },
      { title: 'Internal Server Error', status: 500 },
      {},
    ];
    for (const body of bodies) {
      const provider = new HttpXlinkProvider('https://rpc-testnet.qanplatform.com', async () =>
        Response.json(body, { status: body.status ?? 200 }),
      );
      await expect(provider.getStatus(address)).rejects.toMatchObject({
        code: 'XLINK_REJECTED',
        hint: expect.stringContaining(XLINK_DOCKER_DOCS),
      });
    }
  });

  it('fails closed when the lookup itself throws', async () => {
    const provider = new HttpXlinkProvider('https://rpc-testnet.qanplatform.com', async () => {
      throw new Error('timeout');
    });
    await expect(provider.getStatus(address)).rejects.toMatchObject({
      code: 'XLINK_REJECTED',
      hint: expect.stringContaining(XLINK_DOCKER_DOCS),
    });
  });
});
