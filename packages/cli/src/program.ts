import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Command, CommanderError } from 'commander';
import { registerCommands } from './register.js';

function cliVersion(): string {
  const file = join(dirname(fileURLToPath(import.meta.url)), '../package.json');
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as { version: string };
  return parsed.version;
}

export function createProgram(): Command {
  const program = new Command();
  program
    .name('qan')
    .description('Deploy to QAN testnet')
    .version(cliVersion())
    .option('--json', 'machine-readable output')
    .option('--verbose', 'print docker commands with secrets redacted')
    .option('--network <network>', 'qan-testnet, or qan-mainnet (disabled)');

  registerCommands(program);
  program.exitOverride();
  return program;
}

export function isHelpExit(error: unknown): boolean {
  return error instanceof CommanderError && error.exitCode === 0;
}
