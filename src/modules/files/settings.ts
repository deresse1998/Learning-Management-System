import path from "node:path";
import { getServerEnv } from "@/core/env";
import type { StorageSettings } from "./service";

/** Upload settings from .env.local (UPLOAD_DIR, MAX_UPLOAD_MB). */
export function getStorageSettings(): StorageSettings {
  const env = getServerEnv();
  return { uploadDir: path.resolve(env.UPLOAD_DIR), maxBytes: env.MAX_UPLOAD_MB * 1024 * 1024 };
}
