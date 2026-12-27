import type { NextConfig } from 'next';
import { assertDeployEnv } from '@/lib/api/config';

// Stops a wrong deploy before it replaces a good one
assertDeployEnv(process.env);

const nextConfig: NextConfig = {
  // Lets Sentry show our files and lines; the repo is public
  productionBrowserSourceMaps: true,
  env: {
    // Names the deploy an error came from
    NEXT_PUBLIC_RELEASE: process.env.VERCEL_GIT_COMMIT_SHA,
  },
  experimental: {
    // A restored dev cache served stale Tailwind CSS
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;
