import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // One Docker image for every environment: the API URL is read at runtime
  // (see src/shared/config/env.ts), never baked into the bundle.
  output: 'standalone',
};

export default nextConfig;
