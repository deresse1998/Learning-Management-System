/**
 * Platform-wide facts shared by every module.
 * The four markets come from the approved architecture (docs/decisions/0004).
 */

export type MarketId =
  | "higher-education"
  | "technical-education"
  | "corporate"
  | "workforce";

export interface Market {
  id: MarketId;
  name: string;
  summary: string;
}

export const MARKETS: readonly Market[] = [
  {
    id: "higher-education",
    name: "Higher education",
    summary: "Colleges and universities: terms, sections, rosters and gradebooks.",
  },
  {
    id: "technical-education",
    name: "Technical education",
    summary: "Labs, practical assessments, competency checklists and certifications.",
  },
  {
    id: "corporate",
    name: "Corporate learning",
    summary: "Onboarding, compliance training, renewals and manager approvals.",
  },
  {
    id: "workforce",
    name: "Workforce development",
    summary: "Apprenticeships, career pathways and industry credentials.",
  },
];

export interface HealthStatus {
  status: "ok";
  service: "lms";
  version: string;
}

/** The body of GET /api/v1/health, used by hosting platforms and monitoring. */
export function getHealthStatus(version: string): HealthStatus {
  return { status: "ok", service: "lms", version };
}
