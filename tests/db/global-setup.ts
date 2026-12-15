import { execSync } from "node:child_process";
import { createDbClient } from "@/core/db";
import { ensureAppLoginRole } from "../../prisma/app-role";

// Before any test: bring the test database to the latest migration (as the
// admin), then create the app's restricted login role, as in production.
export default async function setup() {
  execSync("npx prisma migrate deploy", { stdio: "inherit", env: process.env });
  const admin = createDbClient(process.env.DATABASE_ADMIN_URL!);
  try {
    await ensureAppLoginRole(admin, process.env.DATABASE_URL!);
  } finally {
    await admin.$disconnect();
  }
}
