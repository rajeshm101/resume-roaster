import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {},
  webpack: (config) => {
    // pdfjs-dist optionally requires canvas for server-side rendering;
    // aliasing to false prevents the build error in browser-only usage.
    config.resolve.alias.canvas = false;
    return config;
  },
};

export default nextConfig;
