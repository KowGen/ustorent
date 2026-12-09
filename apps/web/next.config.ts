import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@ustorent/shared", "@ustorent/api-contract"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
