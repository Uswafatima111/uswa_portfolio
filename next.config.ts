import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

/**
 * `next dev` prints a Network address, but refuses connections from it unless
 * it is listed. Without this the page opens there and never becomes interactive.
 */
const ownAddresses = Object.values(networkInterfaces())
  .flatMap((list) => list ?? [])
  .filter((address) => address.family === "IPv4" && !address.internal)
  .map((address) => address.address);

const nextConfig: NextConfig = {
  // Every route is prerendered, so the site can live on any free static host.
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  reactStrictMode: true,
  allowedDevOrigins: ["127.0.0.1", ...ownAddresses],
};

export default nextConfig;
