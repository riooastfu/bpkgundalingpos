import os from "node:os";
import type { NextConfig } from "next";

function getLocalNetworkIps(): string[] {
  const ips: string[] = [];
  const nets = os.networkInterfaces();
  for (const iface of Object.values(nets)) {
    if (!iface) continue;
    for (const net of iface) {
      if (net.family === "IPv4" && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: [
    ...getLocalNetworkIps(),
    "*.*.*.*",
    "*.local",
    "*.trycloudflare.com",
    "*.ngrok-free.app",
  ],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
