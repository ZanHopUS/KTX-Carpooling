import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.KTX_LOCAL_TEST === '1' ? '.next-local' : '.next',
  experimental: {
    // Allow a 3 MiB image plus multipart metadata within Vercel's standard payload limit.
    serverActions: { bodySizeLimit: '3500kb' },
  },
};

export default nextConfig;
