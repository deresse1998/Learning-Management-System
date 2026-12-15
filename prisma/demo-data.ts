/**
 * Made-up demonstration data (ADR 0005: manufacturing examples are demo only).
 * Every organization here has isDemo = true. Every email uses example.com or
 * example.edu, domains reserved for examples, so no real person is involved.
 * Safe to run again: it updates the same records instead of adding copies.
 */
import type { PrismaClient } from "../src/generated/prisma/client";
import { Market, MembershipStatus } from "../src/generated/prisma/enums";
import { withPlatform, type PlatformTx } from "../src/core/platform-db";

interface DemoPerson {
  email: string;
  firstName: string;
  lastName: string;
  department: string;
  externalId: string;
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
      { email: "admin@demo-college.example.edu", firstName: "Avery", lastName: "Admin", department: "Industrial Technology (demo)", externalId: "DTC-0001" },
      { email: "instructor@demo-college.example.edu", firstName: "Jordan", lastName: "Instructor", department: "Industrial Technology (demo)", externalId: "DTC-0002" },
      { email: "student1@demo-college.example.edu", firstName: "Sam", lastName: "Student", department: "Industrial Technology (demo)", externalId: "DTC-1001" },
      { email: "student2@demo-college.example.edu", firstName: "Riley", lastName: "Learner", department: "General Education (demo)", externalId: "DTC-1002" },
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
      { email: "trainer@demo-company.example.com", firstName: "Casey", lastName: "Trainer", department: "Production (demo)", externalId: "DMC-0001" },
      { email: "operator@demo-company.example.com", firstName: "Morgan", lastName: "Operator", department: "Production (demo)", externalId: "DMC-0101" },
    ],
  },
];

/** Loads the demo data as platform work (it spans several organizations). */
export async function seedDemoData(client: PrismaClient): Promise<void> {
  await withPlatform(async (db) => {
    for (const demo of DEMO_ORGANIZATIONS) await seedOrganization(db, demo);
  }, client);
}

async function seedOrganization(db: PlatformTx, demo: DemoOrganization): Promise<void> {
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
    const user = await db.user.upsert({
      where: { email: person.email },
      update: {},
      create: {
        email: person.email,
        profile: { create: { firstName: person.firstName, lastName: person.lastName } },
      },
    });
    const membership = {
      status: MembershipStatus.ACTIVE,
      departmentId: departmentIds.get(person.department) ?? null,
      campusId: campusIds[0] ?? null,
      externalId: person.externalId,
    };
    await db.membership.upsert({
      where: { organizationId_userId: { organizationId: org.id, userId: user.id } },
      update: membership,
      create: { organizationId: org.id, userId: user.id, joinedAt: new Date(), ...membership },
    });
  }
}
