import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

describe("parseServerEnv", () => {
  it("accepts a PostgreSQL connection string", () => {
    const url = "postgresql://user:pass@localhost:5432/lms_dev";
    expect(parseServerEnv({ DATABASE_URL: url })).toEqual({ DATABASE_URL: url, UPLOAD_DIR: "./uploads", MAX_UPLOAD_MB: 1024 });
  });

  it("reads the upload folder and size limit", () => {
    const url = "postgresql://user:pass@localhost:5432/lms_dev";
    expect(parseServerEnv({ DATABASE_URL: url, UPLOAD_DIR: "/srv/lms-files", MAX_UPLOAD_MB: "200" })).toMatchObject({
      UPLOAD_DIR: "/srv/lms-files",
      MAX_UPLOAD_MB: 200,
    });
    expect(() => parseServerEnv({ DATABASE_URL: url, MAX_UPLOAD_MB: "lots" })).toThrow(/MAX_UPLOAD_MB/);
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
