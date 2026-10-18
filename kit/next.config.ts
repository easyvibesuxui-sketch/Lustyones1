import path from "node:path";
import type { NextConfig } from "next";

// The kit sits inside the showroom repository; build it as its own project, not part of the parent.
const root = path.resolve(__dirname);

const nextConfig: NextConfig = {
  // A self-contained server in .next/standalone, which the Dockerfile copies into the image.
  output: "standalone",
  outputFileTracingRoot: root,
  turbopack: { root },
  // sharp ships native binaries; keep it out of the bundle.
  serverExternalPackages: ["sharp"],
  experimental: {
    serverActions: {
      // Post uploads go through a Server Action: up to 10 photos of ~8MB each.
      bodySizeLimit: "90mb",
    },
  },
};

export default nextConfig;
