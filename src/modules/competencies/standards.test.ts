import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Enforces the course standards rules in standards/README.md.
const dir = join(process.cwd(), "standards");

type Outcome = { id: string; text: string };
type Competency = { id: string; title: string; outcomes: Outcome[] };
type StandardsFile = {
  course: { code: string; title: string };
  status: string;
  official: boolean;
  version: string;
  last_updated: string;
  source: Record<string, string>;
  note: string;
  competencies: Competency[];
};

const files = readdirSync(dir)
  .filter((name) => name.endsWith(".json"))
  .map((name) => ({
    name,
    data: JSON.parse(readFileSync(join(dir, name), "utf8")) as StandardsFile,
  }));

const changelog = readFileSync(join(dir, "CHANGELOG.md"), "utf8");

const register = readFileSync(join(dir, "outcome-ids.tsv"), "utf8")
  .split("\n")
  .filter((line) => line && !line.startsWith("#") && !line.startsWith("outcome_id\t"))
  .map((line) => {
    const [outcomeId, courseCode] = line.split("\t");
    return { outcomeId, courseCode };
  });

const outcomesInFiles = new Map<string, string>();
for (const { data } of files) {
  for (const comp of data.competencies) {
    for (const outcome of comp.outcomes) outcomesInFiles.set(outcome.id, data.course.code);
  }
}

describe("course standards", () => {
  it("has course files", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)("$name is named after its course code", ({ name, data }) => {
    expect(name).toBe(`${data.course.code.replace(/\s+/g, "")}.json`);
  });

  it.each(files)("$name has required fields and well-formed ids", ({ data }) => {
    const key = data.course.code.replace(/\s+/g, "");
    expect(data.course.title).toBeTruthy();
    expect(data.competencies.length).toBeGreaterThan(0);
    for (const comp of data.competencies) {
      expect(comp.id).toMatch(new RegExp(`^${key}-\\d{2}$`));
      expect(comp.title).toBeTruthy();
      for (const outcome of comp.outcomes) {
        expect(outcome.id.startsWith(`${comp.id}.`)).toBe(true);
        expect(outcome.text).toBeTruthy();
      }
    }
  });

  it.each(files)("$name has a version, date and source", ({ data }) => {
    expect(data.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(data.last_updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(changelog).toContain(`## ${data.version} `);
    expect(data.source.url).toMatch(/^https:\/\//);
    expect(data.source.retrieved).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it.each(files)("$name is labeled official or provisional consistently", ({ data }) => {
    expect(["official", "provisional"]).toContain(data.status);
    expect(data.official).toBe(data.status === "official");
    if (data.official) {
      expect(data.source.authority).toMatch(/TCSG|Technical College System of Georgia/);
      expect(data.source.published_by).toBeTruthy();
      expect(data.source.catalog_year).toBeTruthy();
    } else {
      expect(data.note).toMatch(/^PROVISIONAL:/);
      expect(data.note).toMatch(/not officially approved/);
    }
  });

  it("never uses an outcome id twice", () => {
    const seen = new Set<string>();
    for (const { data } of files) {
      for (const comp of data.competencies) {
        for (const outcome of comp.outcomes) {
          expect(seen.has(outcome.id), outcome.id).toBe(false);
          seen.add(outcome.id);
        }
      }
    }
  });

  it("lists every outcome id in the permanent register", () => {
    const registered = new Map(register.map((r) => [r.outcomeId, r.courseCode]));
    for (const [id, course] of outcomesInFiles) {
      expect(registered.get(id), `${id} missing from outcome-ids.tsv`).toBe(course);
    }
  });

  it("keeps every registered id, unless the changelog retires it", () => {
    const ids = register.map((r) => r.outcomeId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { outcomeId } of register) {
      if (!outcomesInFiles.has(outcomeId)) {
        expect(changelog, `${outcomeId} removed without a changelog entry`).toMatch(
          new RegExp(`[Rr]etired[^\\n]*${outcomeId.replace(".", "\\.")}`),
        );
      }
    }
  });
});
