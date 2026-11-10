import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
  turbopack: {
    // React Three Fiber 9 builds a deprecated THREE.Clock; give every importer of "three" the Timer-backed one.
    resolveAlias: { three: "./lib/three/threeWithTimerClock.ts" },
  },
};

export default nextConfig;
