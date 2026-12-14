// Loads made-up demo data into the database named by DATABASE_URL.
// Run with: npm run db:seed
import { config } from "dotenv";
import { createDbClient } from "../src/core/db";
import { seedDemoData } from "./demo-data";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing. See docs/development.md.");
  const db = createDbClient(url);
  try {
    await seedDemoData(db);
    console.log("Demo data loaded.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
