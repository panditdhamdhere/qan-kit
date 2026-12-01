import fs from 'node:fs';
import path from 'node:path';

export type DocPage = {
  slug: string[];
  href: string;
  title: string;
  file: string;
};

export const docPages: DocPage[] = [
  { slug: [], href: '/docs', title: 'Quickstart', file: 'index.md' },
  { slug: ['cli'], href: '/docs/cli', title: 'CLI', file: 'cli/reference.md' },
  { slug: ['hardhat'], href: '/docs/hardhat', title: 'Hardhat', file: 'guide/hardhat.md' },
  { slug: ['foundry'], href: '/docs/foundry', title: 'Foundry', file: 'guide/foundry.md' },
  {
    slug: ['apple-silicon'],
    href: '/docs/apple-silicon',
    title: 'Apple Silicon',
    file: 'guide/apple-silicon.md',
  },
  { slug: ['ci'], href: '/docs/ci', title: 'CI', file: 'guide/ci.md' },
  { slug: ['slots'], href: '/docs/slots', title: 'Slots', file: 'guide/slots.md' },
  { slug: ['xlink'], href: '/docs/xlink', title: 'XLINK', file: 'guide/xlink.md' },
  { slug: ['limits'], href: '/docs/limits', title: 'Limits', file: 'ASSUMPTIONS.md' },
];

export function findDoc(slug: string[] = []): DocPage | undefined {
  const href = slug.length === 0 ? '/docs' : `/docs/${slug.join('/')}`;
  return docPages.find((page) => page.href === href);
}

export function readDoc(page: DocPage): string {
  return fs.readFileSync(path.join(docsRoot(), page.file), 'utf8');
}

export function docTitle(markdown: string, fallback: string): string {
  const match = /^#\s+(.+)$/m.exec(markdown);
  return match?.[1] ?? fallback;
}

export function rewriteDocHref(href: string | undefined): string {
  if (!href) return '';
  if (href === '/ASSUMPTIONS' || href.endsWith('/ASSUMPTIONS.md')) return '/docs/limits';
  return href;
}

function docsRoot(): string {
  const candidates = [
    path.join(process.cwd(), '..', '..', 'docs'),
    path.join(process.cwd(), 'docs'),
  ];
  const found = candidates.find((dir) => fs.existsSync(path.join(dir, 'index.md')));
  if (!found) throw new Error('Could not find docs/index.md from the web app.');
  return found;
}
