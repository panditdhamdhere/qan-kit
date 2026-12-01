import { encodeFunctionData, type Abi } from 'viem';
import { describe, expect, it } from 'vitest';
import { parseAbiArgs } from './values.js';

const abi = [
  {
    type: 'function',
    name: 'go',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'amount', type: 'uint256' },
      { name: 'ok', type: 'bool' },
      { name: 'to', type: 'address' },
      {
        name: 'pair',
        type: 'tuple',
        components: [
          { name: 'amount', type: 'uint256' },
          { name: 'ok', type: 'bool' },
        ],
      },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'nums',
    stateMutability: 'view',
    inputs: [{ name: 'values', type: 'uint256[]' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const satisfies Abi;

const account = `0x${'ab'.repeat(20)}`;

describe('parseAbiArgs', () => {
  it('parses uint256, bool, address, and tuples before encoding', () => {
    const args = parseAbiArgs(abi, 'go', ['42', 'true', account, '(7,false)']);
    expect(args).toEqual([42n, true, account, [7n, false]]);
    expect(encodeFunctionData({ abi, functionName: 'go', args: args as never })).toMatch(/^0x/);
  });

  it('parses a uint256 array', () => {
    expect(parseAbiArgs(abi, 'nums', ['[1,2,3]'])).toEqual([[1n, 2n, 3n]]);
  });

  it('rejects a bool that is not true or false', () => {
    expect(() => parseAbiArgs(abi, 'go', ['1', 'yes', account, '(1,true)'])).toThrow(/bool/);
  });
});
