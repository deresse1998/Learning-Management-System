import { getHealthStatus } from "@/core/platform";
import packageJson from "../../../../../package.json";

// GET /api/v1/health: a simple "is the app running?" check for hosting and monitoring.
export async function GET() {
  return Response.json(getHealthStatus(packageJson.version));
}
