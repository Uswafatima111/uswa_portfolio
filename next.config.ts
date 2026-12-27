import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every route is prerendered, so the site can live on any free static host.
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  reactStrictMode: true,
};

export default nextConfig;
