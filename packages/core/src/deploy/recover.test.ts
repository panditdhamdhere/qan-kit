import { describe, expect, it } from 'vitest';
import { selectCreationHash, type CreationBlock } from './recover.js';

const FROM = '0xFed578b7Acb4D353440a067bed3b18404E59d4D0';
const HASH = '0x96b7251f1f099e37fda93815ddd4a49eb8debd7a826d0cb7a582a2fb6c11d5ec';
const OLDER = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

describe('selectCreationHash', () => {
  it('picks the newest contract creation from this key inside the window', () => {
    const blocks: CreationBlock[] = [
      {
        number: 10n,
        timestamp: 100n,
        transactions: [{ hash: OLDER, from: FROM, to: null }],
      },
      {
        number: 11n,
        timestamp: 110n,
        transactions: [
          {
            hash: '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
            from: FROM,
            to: '0x1111111111111111111111111111111111111111',
          },
          { hash: HASH, from: FROM, to: null },
        ],
      },
    ];
    expect(selectCreationHash(blocks, FROM, 100n)).toBe(HASH);
  });

  it('ignores a creation from before this deploy started', () => {
    const blocks: CreationBlock[] = [
      {
        number: 10n,
        timestamp: 50n,
        transactions: [{ hash: OLDER, from: FROM, to: null }],
      },
    ];
    expect(selectCreationHash(blocks, FROM, 100n)).toBeNull();
  });
});
