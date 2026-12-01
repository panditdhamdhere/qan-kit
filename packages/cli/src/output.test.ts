import { describe, expect, it } from 'vitest';
import { renderInvoke, toJson } from './output.js';

describe('toJson', () => {
  it('prints a uint256 read as a decimal string', () => {
    expect(toJson({ result: 0n })).toBe('{\n  "result": "0"\n}');
    expect(renderInvoke({ result: 0n })).toBe('0\n');
    expect(
      renderInvoke({ txHash: '0xabc', explorer: 'https://testnet.qanscan.com/tx/0xabc' }),
    ).toBe('0xabc\nhttps://testnet.qanscan.com/tx/0xabc\n');
  });
});
