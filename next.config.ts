import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,
  distDir: process.env.HUNTTRACK_BUILD_DIR || ".next"
};

export default nextConfig;
