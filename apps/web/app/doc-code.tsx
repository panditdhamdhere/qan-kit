'use client';

import type { ReactNode } from 'react';
import { CopyCommand } from './copy-command';

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    const props = (node as { props?: { children?: ReactNode } }).props;
    return textOf(props?.children);
  }
  return '';
}

export function DocCode({ children }: { children?: ReactNode }) {
  const command = textOf(children).replace(/\n$/, '');
  return <CopyCommand command={command} />;
}
