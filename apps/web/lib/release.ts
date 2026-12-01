import fs from 'node:fs';
import path from 'node:path';

export function kitVersion(): string {
  const pkg = JSON.parse(readRepoFile('packages/cli/package.json')) as { version: string };
  return pkg.version;
}

export function readChangelogs(): string[] {
  return [
    readRepoFile('packages/core/CHANGELOG.md'),
    readRepoFile('packages/cli/CHANGELOG.md'),
    readRepoFile('packages/hardhat-plugin/CHANGELOG.md'),
    readRepoFile('packages/sdk/CHANGELOG.md'),
  ];
}

function readRepoFile(file: string): string {
  const fromApp = path.join(/*turbopackIgnore: true*/ process.cwd(), '..', '..', file);
  const fromRoot = path.join(/*turbopackIgnore: true*/ process.cwd(), file);
  const found = fs.existsSync(fromApp) ? fromApp : fromRoot;
  if (!fs.existsSync(found)) throw new Error(`Could not find ${file}.`);
  return fs.readFileSync(/*turbopackIgnore: true*/ found, 'utf8');
}
