import { createPublicClient, http, type Address, type Hash } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import type { QanConfig } from '../config/schema.js';
import { chainFromConfig } from '../evm/chain.js';

export interface CreationTx {
  hash: Hash;
  from: Address;
  to: Address | null;
}

export interface CreationBlock {
  number: bigint;
  timestamp: bigint;
  transactions: readonly CreationTx[];
}

const LOOKBACK = 120n;
const ZERO = '0x0000000000000000000000000000000000000000';

function isCreation(to: Address | null): boolean {
  return to === null || to.toLowerCase() === ZERO;
}
const SLACK_SECONDS = 30n;
const PASSES = 2;
const PAUSE_MS = 4_000;

/** Newest contract creation from `from` whose block is inside the deploy window. */
export function selectCreationHash(
  blocks: readonly CreationBlock[],
  from: Address,
  minTimestamp: bigint,
): Hash | null {
  const sender = from.toLowerCase();
  const found = blocks
    .filter((block) => block.timestamp >= minTimestamp)
    .flatMap((block) =>
      block.transactions
        .filter((tx) => isCreation(tx.to) && tx.from.toLowerCase() === sender)
        .map((tx, index) => ({ hash: tx.hash, number: block.number, index })),
    )
    .sort((left, right) => {
      if (left.number === right.number) return right.index - left.index;
      return left.number > right.number ? -1 : 1;
    });
  return found[0]?.hash ?? null;
}

export async function findRecentContractCreation(input: {
  config: Pick<QanConfig, 'chainId' | 'rpcUrl'>;
  privateKey: string;
  startedAtMs: number;
  sleep?: (ms: number) => Promise<void>;
}): Promise<Hash | null> {
  const account = privateKeyToAccount(`0x${input.privateKey.replace(/^0x/i, '')}`);
  const client = createPublicClient({
    chain: chainFromConfig(input.config),
    transport: http(input.config.rpcUrl, { timeout: 20_000 }),
  });
  const minTimestamp = BigInt(Math.floor(input.startedAtMs / 1000)) - SLACK_SECONDS;
  const sleep = input.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));

  for (let pass = 0; pass < PASSES; pass += 1) {
    const latest = await client.getBlockNumber();
    const blocks: CreationBlock[] = [];
    for (let offset = 0n; offset < LOOKBACK && latest >= offset; offset += 1n) {
      const block = await client.getBlock({
        blockNumber: latest - offset,
        includeTransactions: true,
      });
      blocks.push({
        number: block.number ?? latest - offset,
        timestamp: block.timestamp,
        transactions: block.transactions.flatMap((tx) =>
          typeof tx === 'string' ? [] : [{ hash: tx.hash, from: tx.from, to: tx.to }],
        ),
      });
      if (block.timestamp < minTimestamp) break;
    }
    const hash = selectCreationHash(blocks, account.address, minTimestamp);
    if (hash) return hash;
    if (pass < PASSES - 1) await sleep(PAUSE_MS);
  }
  return null;
}
