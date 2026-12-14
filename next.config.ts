import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.100.2", "*.trycloudflare.com"]
};

export default nextConfig;
