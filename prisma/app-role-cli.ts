// npm run db:app-role : create or update the app's restricted login role.
import { config } from "dotenv";
import { createDbClient } from "../src/core/db";
import { ensureAppLoginRole } from "./app-role";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const adminUrl = process.env.DATABASE_ADMIN_URL;
  const appUrl = process.env.DATABASE_URL;
  if (!adminUrl || !appUrl) {
    throw new Error("Set both DATABASE_ADMIN_URL and DATABASE_URL. See docs/development.md.");
  }
  const admin = createDbClient(adminUrl);
  try {
    const role = await ensureAppLoginRole(admin, appUrl);
    console.log(`App database role "${role}" is ready.`);
  } finally {
    await admin.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
