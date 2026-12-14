import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Database tests: run with `npm run test:db` against a database whose name ends
// in _test (set TEST_DATABASE_URL in .env.local, or DATABASE_URL in CI).
config({ path: [".env.local", ".env"], quiet: true });
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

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
