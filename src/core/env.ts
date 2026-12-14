import { z } from "zod";

/**
 * Server settings, read from environment variables and checked once.
 * Never import this from browser code: it may hold secrets.
 */
const MISSING_DATABASE_URL =
  "DATABASE_URL is missing. Copy .env.example to .env.local and fill it in.";

const serverEnvSchema = z.object({
  DATABASE_URL: z
    .string({ error: MISSING_DATABASE_URL })
    .min(1, MISSING_DATABASE_URL)
    .refine((value) => /^postgres(ql)?:\/\//.test(value), {
      message: "DATABASE_URL must start with postgresql://",
    }),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `- ${issue.path.join(".")}: ${issue.message}`).join("\n");
    throw new Error(`Invalid server settings:\n${problems}`);
  }
  return result.data;
}

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
