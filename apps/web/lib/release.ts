import fs from 'node:fs';
import path from 'node:path';

const changelogFiles = [
  'packages/core/CHANGELOG.md',
  'packages/cli/CHANGELOG.md',
  'packages/hardhat-plugin/CHANGELOG.md',
  'packages/sdk/CHANGELOG.md',
];

export function kitVersion(): string {
  const file = path.join(repoRoot(), 'packages', 'cli', 'package.json');
  const pkg = JSON.parse(fs.readFileSync(file, 'utf8')) as { version: string };
  return pkg.version;
}

export function readChangelogs(): string[] {
  return changelogFiles.map((file) => fs.readFileSync(path.join(repoRoot(), file), 'utf8'));
}

function repoRoot(): string {
  const candidates = [path.join(process.cwd(), '..', '..'), process.cwd()];
  const found = candidates.find((dir) => fs.existsSync(path.join(dir, 'packages', 'cli', 'package.json')));
  if (!found) throw new Error('Could not find packages/cli/package.json.');
  return found;
}
