import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

describe("parseServerEnv", () => {
  it("accepts a PostgreSQL connection string", () => {
    const url = "postgresql://user:pass@localhost:5432/lms_dev";
    expect(parseServerEnv({ DATABASE_URL: url })).toEqual({ DATABASE_URL: url });
  });

  it("explains a missing DATABASE_URL in plain words", () => {
    expect(() => parseServerEnv({})).toThrow(/DATABASE_URL/);
  });

  it("rejects a connection string for another kind of database", () => {
    expect(() => parseServerEnv({ DATABASE_URL: "mysql://localhost/lms" })).toThrow(
      /must start with postgresql/,
    );
  });
});
