import { isQanError } from '@qan-kit/core';
import pc from 'picocolors';

export interface GlobalFlags {
  json: boolean;
  verbose: boolean;
  network?: string;
}

export function readGlobals(opts: {
  json?: boolean;
  verbose?: boolean;
  network?: string;
}): GlobalFlags {
  return {
    json: opts.json ?? false,
    verbose: opts.verbose ?? false,
    network: opts.network,
  };
}

export function toJson(value: unknown): string {
  return JSON.stringify(
    value,
    (_key, item) => (typeof item === 'bigint' ? item.toString() : item),
    2,
  );
}

export function printJson(value: unknown): void {
  process.stdout.write(`${toJson(value)}\n`);
}

export function formatValue(value: unknown): string {
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'string') return value;
  if (value === undefined) return '';
  if (typeof value === 'number' || typeof value === 'boolean' || value === null)
    return String(value);
  return toJson(value);
}

export interface InvokePayload {
  result?: unknown;
  warnings?: string[];
  txHash?: string;
  explorer?: string;
  output?: string;
  slots?: string[];
}

export function renderInvoke(value: InvokePayload): string {
  if ('result' in value && !('txHash' in value)) return `${formatValue(value.result)}\n`;
  const lines: string[] = [];
  if (value.txHash) lines.push(value.txHash);
  if (value.explorer) lines.push(value.explorer);
  if (value.output) lines.push(value.output);
  return lines.length > 0 ? `${lines.join('\n')}\n` : '';
}

export function reportError(error: unknown, json: boolean): number {
  if (isQanError(error)) {
    const payload = { error: { code: error.code, message: error.message, hint: error.hint } };
    if (json) {
      process.stdout.write(`${JSON.stringify(payload)}\n`);
    } else {
      process.stderr.write(`${pc.red(error.code)}\n${error.message}\n${pc.dim(error.hint)}\n`);
    }
    return 1;
  }

  const message = error instanceof Error ? error.message : 'Unknown failure';
  if (json) {
    process.stdout.write(
      `${JSON.stringify({ error: { code: 'UNEXPECTED', message, hint: 'Rerun with --verbose and keep the log.' } })}\n`,
    );
  } else {
    process.stderr.write(`${pc.red('UNEXPECTED')}\n${message}\n`);
  }
  return 1;
}
