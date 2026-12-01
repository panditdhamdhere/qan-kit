import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Next writes an AGENTS.md on startup unless this is off.
  agentRules: false,
  devIndicators: false,
  // The guides live in the repo docs/ directory, one level above apps/.
  outputFileTracingRoot: path.join(__dirname, '../..'),
  outputFileTracingIncludes: {
    '/docs/[[...slug]]': ['../../docs/**/*.md'],
    '/changelog': ['../../packages/*/CHANGELOG.md', '../../packages/cli/package.json'],
  },
};

export default nextConfig;
