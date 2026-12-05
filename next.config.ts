import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Database drivers use native Node.js features, so load them with plain
  // `require` instead of bundling them.
  serverExternalPackages: ["knex", "mysql2", "better-sqlite3"],
  experimental: {
    // Spreadsheet uploads go through a Server Action; allow up to 4 MB.
    serverActions: { bodySizeLimit: "4mb" },
    // Hostinger's build servers block local network connections, which
    // Turbopack's default child processes need (the Tailwind step failed).
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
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
