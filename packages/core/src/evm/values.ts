import type { Abi, AbiFunction, AbiParameter } from 'viem';
import { ErrorCodes, QanError } from '../errors.js';

export function parseAbiArgs(
  abi: Abi,
  method: string,
  args: readonly string[],
): readonly unknown[] {
  const functions = abi.filter(
    (item): item is AbiFunction => item.type === 'function' && item.name === method,
  );
  const match =
    functions.find((item) => item.inputs.length === args.length) ??
    (functions.length === 1 ? functions[0] : undefined);
  if (!match || match.inputs.length !== args.length) {
    throw new QanError(
      ErrorCodes.CONTRACT_NOT_FOUND,
      `No ${method} function matches ${args.length} argument(s).`,
      'Check the function name and argument count against the ABI stored in deployments/.',
    );
  }
  return match.inputs.map((input, index) => parseAbiValue(input, args[index] ?? ''));
}

function parseAbiValue(param: AbiParameter, raw: string): unknown {
  if (param.type === 'tuple') {
    if (!('components' in param)) {
      throw bad(param.type, raw, 'Tuple components were missing from the ABI.');
    }
    const parts = splitComposite(raw);
    if (parts.length !== param.components.length) {
      throw bad(
        param.type,
        raw,
        `Pass ${param.components.length} fields as (field,field) or [field,field].`,
      );
    }
    return param.components.map((component, index) => parseAbiValue(component, parts[index] ?? ''));
  }

  if (param.type.endsWith('[]')) {
    const inner = { ...param, type: param.type.slice(0, -2) } as AbiParameter;
    return splitComposite(raw).map((part) => parseAbiValue(inner, part));
  }

  if (/^u?int(\d+)?$/.test(param.type)) {
    if (!/^-?(0x[0-9a-fA-F]+|\d+)$/.test(raw)) throw bad(param.type, raw);
    return BigInt(raw);
  }
  if (param.type === 'bool') {
    if (raw !== 'true' && raw !== 'false') throw bad(param.type, raw);
    return raw === 'true';
  }
  if (param.type === 'address') {
    if (!/^0x[0-9a-fA-F]{40}$/.test(raw)) throw bad(param.type, raw);
    return raw;
  }
  if (param.type === 'string') return unwrapQuotes(raw);
  if (/^bytes\d*$/.test(param.type)) {
    if (!/^0x[0-9a-fA-F]*$/.test(raw) || raw.length % 2 !== 0) throw bad(param.type, raw);
    return raw;
  }
  throw bad(param.type, raw, `qan does not know how to parse ${param.type}.`);
}

function splitComposite(raw: string): string[] {
  const trimmed = raw.trim();
  const open = trimmed[0];
  const close = trimmed[trimmed.length - 1];
  const wrapped = (open === '(' && close === ')') || (open === '[' && close === ']');
  const body = wrapped ? trimmed.slice(1, -1) : trimmed;
  if (body.trim().length === 0) return [];

  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let quote: '"' | "'" | undefined;
  for (let index = 0; index < body.length; index += 1) {
    const char = body[index] ?? '';
    if (quote) {
      current += char;
      if (char === quote && body[index - 1] !== '\\') quote = undefined;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      current += char;
      continue;
    }
    if (char === '(' || char === '[') {
      depth += 1;
      current += char;
      continue;
    }
    if (char === ')' || char === ']') {
      depth = Math.max(0, depth - 1);
      current += char;
      continue;
    }
    if (char === ',' && depth === 0) {
      parts.push(unwrapQuotes(current.trim()));
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(unwrapQuotes(current.trim()));
  return parts;
}

function unwrapQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function bad(type: string, raw: string, hint?: string): QanError {
  return new QanError(
    ErrorCodes.CONTRACT_NOT_FOUND,
    `Could not parse ${JSON.stringify(raw)} as ${type}.`,
    hint ?? 'Check the argument against the ABI stored in deployments/.',
  );
}
