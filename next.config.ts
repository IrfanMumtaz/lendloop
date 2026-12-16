import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Photos are originals served from Cloudinary's CDN (strict transformations on),
  // so Next's image optimizer is not used.
  images: { unoptimized: true },
};

export default nextConfig;
