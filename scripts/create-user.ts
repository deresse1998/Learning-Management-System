// Creates (or updates) a person who can sign in, and asks for their password
// without showing it on screen. Run with, for example:
//   npm run user:create -- --email you@college.edu --first Jane --last Doe --role instructor --organization "My College"
// --organization is needed only the first time, to name your college.
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { config } from "dotenv";
import { z } from "zod";
import { createDbClient } from "../src/core/db";
import { hashPassword, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "../src/core/auth/password";
import { MembershipRole, MembershipStatus } from "../src/generated/prisma/enums";

config({ path: [".env.local", ".env"], quiet: true });

const argsSchema = z.object({
  email: z.email("--email must be an email address").transform((e) => e.toLowerCase()),
  first: z.string().trim().min(1, "--first (first name) is required"),
  last: z.string().trim().min(1, "--last (last name) is required"),
  role: z.enum(["instructor", "student", "admin"]).default("instructor"),
  organization: z.string().trim().optional(),
});

function slugify(name: string) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "college"
  );
}

function ask(question: string, hidden: boolean): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
    if (hidden && process.stdin.isTTY) {
      const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput.bind(rl);
      (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) =>
        write(s.startsWith(question) ? s : s.replace(/[^\r\n]/g, ""));
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden && process.stdin.isTTY) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      first: { type: "string" },
      last: { type: "string" },
      role: { type: "string" },
      organization: { type: "string" },
    },
  });
  const parsed = argsSchema.safeParse(values);
  if (!parsed.success) {
    console.error(parsed.error.issues.map((i) => `- ${i.message}`).join("\n"));
    console.error('\nExample: npm run user:create -- --email you@college.edu --first Jane --last Doe --role instructor --organization "My College"');
    process.exit(1);
  }
  const args = parsed.data;

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing. See docs/development.md.");
  const db = createDbClient(url);
  try {
    // Which organization (college) the person belongs to.
    const real = await db.organization.findMany({ where: { isDemo: false }, orderBy: { createdAt: "asc" } });
    let org = args.organization
      ? real.find((o) => o.name.toLowerCase() === args.organization!.toLowerCase() || o.slug === args.organization)
      : real.length === 1
        ? real[0]
        : undefined;
    if (!org) {
      if (!args.organization) {
        console.error(
          real.length === 0
            ? 'No college exists yet. Add --organization "Your College Name" to create it.'
            : `Several colleges exist; add --organization with one of: ${real.map((o) => `"${o.name}"`).join(", ")}`,
        );
        process.exit(1);
      }
      org = await db.organization.create({
        data: { name: args.organization, slug: slugify(args.organization), settings: { create: {} } },
      });
      console.log(`Created college "${org.name}".`);
    }

    const password = await ask(`Password for ${args.email} (at least ${PASSWORD_MIN_LENGTH} characters): `, true);
    if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
      console.error(`The password must be ${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters long. Nothing was changed.`);
      process.exit(1);
    }
    if (process.stdin.isTTY && (await ask("Type it again: ", true)) !== password) {
      console.error("The two passwords did not match. Nothing was changed.");
      process.exit(1);
    }
    const passwordHash = await hashPassword(password);

    const role = { instructor: MembershipRole.INSTRUCTOR, student: MembershipRole.STUDENT, admin: MembershipRole.ADMIN }[args.role];
    const user = await db.user.upsert({
      where: { email: args.email },
      update: { passwordHash, passwordSetAt: new Date() },
      create: {
        email: args.email,
        passwordHash,
        passwordSetAt: new Date(),
        profile: { create: { firstName: args.first, lastName: args.last } },
      },
    });
    await db.userProfile.upsert({
      where: { userId: user.id },
      update: { firstName: args.first, lastName: args.last },
      create: { userId: user.id, firstName: args.first, lastName: args.last },
    });
    await db.membership.upsert({
      where: { organizationId_userId: { organizationId: org.id, userId: user.id } },
      update: { role, status: MembershipStatus.ACTIVE },
      create: { organizationId: org.id, userId: user.id, role, status: MembershipStatus.ACTIVE, joinedAt: new Date() },
    });
    console.log(`Done. ${args.first} ${args.last} (${args.email}) can now sign in as ${args.role} at ${org.name}.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
