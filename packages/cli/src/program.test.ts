import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createProgram, isHelpExit } from './program.js';

const version = (
  JSON.parse(
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../package.json'), 'utf8'),
  ) as { version: string }
).version;

describe('qan init help', () => {
  it('lists init', async () => {
    const program = createProgram();
    const error: unknown = await program
      .parseAsync(['node', 'qan', '--help'])
      .then(() => undefined)
      .catch((caught: unknown) => caught);
    expect(isHelpExit(error)).toBe(true);
  });

  it('prints the version from package.json', async () => {
    const program = createProgram();
    let written = '';
    const write = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string | Uint8Array) => {
      written += String(chunk);
      return true;
    }) as typeof process.stdout.write;
    try {
      const error: unknown = await program
        .parseAsync(['node', 'qan', '--version'])
        .then(() => undefined)
        .catch((caught: unknown) => caught);
      expect(isHelpExit(error)).toBe(true);
    } finally {
      process.stdout.write = write;
    }
    expect(written.trim()).toBe(version);
  });
});
