import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: { qualities: [75, 90] },
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  partialPrefetching: true,
};

export default nextConfig;