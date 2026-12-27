import type { NextConfig } from 'next';
import { assertDeployEnv } from '@/lib/api/config';

// Stops a wrong deploy before it replaces a good one
assertDeployEnv(process.env);

const nextConfig: NextConfig = {
  experimental: {
    // A restored dev cache served stale Tailwind CSS
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;
