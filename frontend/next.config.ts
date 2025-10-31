import type { NextConfig } from "next";

const computedBasePath = process.env.NEXT_BASE_PATH || "";
const computedAssetPrefix = computedBasePath || undefined;

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: computedBasePath || undefined,
  assetPrefix: computedAssetPrefix,
  images: {
    unoptimized: true,
  },
  async headers() {
    // Required by FHEVM
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
    ];
  }
};

export default nextConfig;


