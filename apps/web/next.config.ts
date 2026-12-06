import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source; Next.js compiles them.
  transpilePackages: ['@postcards/core', '@postcards/data', '@postcards/i18n', '@postcards/tokens'],
  // The link preview reads its fonts from disk; make sure they ship with the route.
  outputFileTracingIncludes: { '/api/og/compare': ['./og-fonts/**'] },
};

export default nextConfig;
