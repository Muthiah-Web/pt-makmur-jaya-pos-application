import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite (database in-memory untuk mode demo saat DATABASE_URL kosong) tidak boleh di-bundle.
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
};

export default nextConfig;
