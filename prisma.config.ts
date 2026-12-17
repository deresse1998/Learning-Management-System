// Prisma command-line settings. Reads DATABASE_ADMIN_URL from .env.local (or .env).
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations run as the admin (table owner); the app uses DATABASE_URL.
    url: process.env.DATABASE_ADMIN_URL ?? process.env.DATABASE_URL ?? "",
  },
});
