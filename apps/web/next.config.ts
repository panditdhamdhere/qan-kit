import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Next writes an AGENTS.md on startup unless this is off.
  agentRules: false,
  devIndicators: false,
};

export default nextConfig;
