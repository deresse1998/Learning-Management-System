import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Database tests: run with `npm run test:db` against a database whose name ends
// in _test. Set TEST_DATABASE_URL (app login role) and TEST_DATABASE_ADMIN_URL
// (migration user) in .env.local; CI sets DATABASE_URL and DATABASE_ADMIN_URL.
config({ path: [".env.local", ".env"], quiet: true });
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
if (process.env.TEST_DATABASE_ADMIN_URL) {
  process.env.DATABASE_ADMIN_URL = process.env.TEST_DATABASE_ADMIN_URL;
}

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/db/**/*.test.ts"],
    fileParallelism: false,
    globalSetup: ["tests/db/global-setup.ts"],
  },
});
