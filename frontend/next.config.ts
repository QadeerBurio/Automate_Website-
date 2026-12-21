import path from 'node:path';
import type { NextConfig } from 'next';

// The Docker build sets NEXT_OUTPUT=standalone: a self-contained server with only the
// files it needs (much smaller image). Local `next build` / `next start` are unchanged.
const standalone = process.env.NEXT_OUTPUT === 'standalone';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@devos/shared'],
  poweredByHeader: false,
  ...(standalone ? { output: 'standalone' as const, outputFileTracingRoot: path.join(__dirname, '..') } : {}),
};

export default nextConfig;
