import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Allow a 3 MiB image plus multipart metadata within Vercel's standard payload limit.
    serverActions: { bodySizeLimit: '3500kb' },
  },
};

export default nextConfig;
