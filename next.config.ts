import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["pdfjs-dist"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "pub-d8ff5d84e47e43f3b6e2f21d4a6ea747.r2.dev",
      },
    ],
  },
};

export default nextConfig;
