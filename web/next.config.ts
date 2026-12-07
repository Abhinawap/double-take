import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Saved runs live in ../replays (outside web/), read at runtime; Vercel only ships traced files.
  outputFileTracingRoot: path.join(__dirname, ".."),
  outputFileTracingIncludes: { "/*": ["../replays/*.json"] },
};

export default nextConfig;
