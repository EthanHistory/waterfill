import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // No Next.js badge in the corner of the dev screens (it covers the mobile tab bar).
  devIndicators: false,
};

export default nextConfig;
