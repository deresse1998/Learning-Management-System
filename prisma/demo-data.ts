/**
 * Made-up demonstration data (ADR 0005: manufacturing examples are demo only).
 * Every organization here has isDemo = true. Every email uses example.com or
 * example.edu, domains reserved for examples, so no real person is involved.
 * Safe to run again: it updates the same records instead of adding copies.
 */
import type { PrismaClient } from "../src/generated/prisma/client";
import { Market, MembershipRole, MembershipStatus } from "../src/generated/prisma/enums";
import { hashPassword } from "../src/core/auth/password";

interface DemoPerson {
  email: string;
  firstName: string;
  lastName: string;
  department: string;
  externalId: string;
  role: MembershipRole;
}

interface DemoOrganization {
  slug: string;
  name: string;
  markets: Market[];
  primaryColor: string;
  campuses: string[];
  departments: string[];
  people: DemoPerson[];
}

export const DEMO_ORGANIZATIONS: DemoOrganization[] = [
  {
    slug: "demo-technical-college",
    name: "Demo Technical College",
    markets: [Market.TECHNICAL_EDUCATION, Market.HIGHER_EDUCATION],
    primaryColor: "#1D4ED8",
    campuses: ["Main Campus (demo)", "Training Center (demo)"],
    departments: ["Industrial Technology (demo)", "General Education (demo)"],
    people: [
      { email: "admin@demo-college.example.edu", firstName: "Avery", lastName: "Admin", department: "Industrial Technology (demo)", externalId: "DTC-0001", role: MembershipRole.ADMIN },
      { email: "instructor@demo-college.example.edu", firstName: "Jordan", lastName: "Instructor", department: "Industrial Technology (demo)", externalId: "DTC-0002", role: MembershipRole.INSTRUCTOR },
      { email: "student1@demo-college.example.edu", firstName: "Sam", lastName: "Student", department: "Industrial Technology (demo)", externalId: "DTC-1001", role: MembershipRole.STUDENT },
      { email: "student2@demo-college.example.edu", firstName: "Riley", lastName: "Learner", department: "General Education (demo)", externalId: "DTC-1002", role: MembershipRole.STUDENT },
    ],
  },
  {
    slug: "demo-manufacturing-company",
    name: "Demo Manufacturing Company",
    markets: [Market.CORPORATE, Market.WORKFORCE],
    primaryColor: "#047857",
    campuses: ["Plant 1 (demo)"],
    departments: ["Production (demo)", "Quality (demo)"],
    people: [
      { email: "trainer@demo-company.example.com", firstName: "Casey", lastName: "Trainer", department: "Production (demo)", externalId: "DMC-0001", role: MembershipRole.INSTRUCTOR },
      { email: "operator@demo-company.example.com", firstName: "Morgan", lastName: "Operator", department: "Production (demo)", externalId: "DMC-0101", role: MembershipRole.STUDENT },
    ],
  },
];

/**
 * Loads the demo data. When a demo password is given (DEMO_PASSWORD in
 * .env.local), every demo account gets it so you can sign in and try the
 * app; without one, demo accounts cannot sign in.
 */
export async function seedDemoData(db: PrismaClient, options: { demoPassword?: string } = {}): Promise<void> {
  const passwordHash = options.demoPassword ? await hashPassword(options.demoPassword) : undefined;
  for (const demo of DEMO_ORGANIZATIONS) {
    const org = await db.organization.upsert({
      where: { slug: demo.slug },
      update: { name: demo.name, markets: demo.markets, primaryColor: demo.primaryColor, isDemo: true },
      create: {
        slug: demo.slug,
        name: demo.name,
        markets: demo.markets,
        primaryColor: demo.primaryColor,
        isDemo: true,
        settings: { create: {} },
      },
    });

    const campusIds: string[] = [];
    for (const name of demo.campuses) {
      const campus = await db.campus.upsert({
        where: { organizationId_name: { organizationId: org.id, name } },
        update: {},
        create: { organizationId: org.id, name },
      });
      campusIds.push(campus.id);
    }

    const departmentIds = new Map<string, string>();
    for (const name of demo.departments) {
      const department = await db.department.upsert({
        where: { organizationId_name: { organizationId: org.id, name } },
        update: {},
        create: { organizationId: org.id, name },
      });
      departmentIds.set(name, department.id);
    }

    for (const person of demo.people) {
      const password = passwordHash ? { passwordHash, passwordSetAt: new Date() } : {};
      const user = await db.user.upsert({
        where: { email: person.email },
        update: password,
        create: {
          email: person.email,
          ...password,
          profile: { create: { firstName: person.firstName, lastName: person.lastName } },
        },
      });
      const membership = {
        status: MembershipStatus.ACTIVE,
        departmentId: departmentIds.get(person.department) ?? null,
        campusId: campusIds[0] ?? null,
        externalId: person.externalId,
        role: person.role,
      };
      await db.membership.upsert({
        where: { organizationId_userId: { organizationId: org.id, userId: user.id } },
        update: membership,
        create: { organizationId: org.id, userId: user.id, joinedAt: new Date(), ...membership },
      });
    }
  }
}
