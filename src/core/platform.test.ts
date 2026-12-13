import { describe, expect, it } from "vitest";
import { getHealthStatus, MARKETS } from "./platform";

describe("MARKETS", () => {
  it("lists all four approved markets exactly once", () => {
    const ids = MARKETS.map((m) => m.id);
    expect(ids).toEqual([
      "higher-education",
      "technical-education",
      "corporate",
      "workforce",
    ]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("getHealthStatus", () => {
  it("reports ok with the given version", () => {
    expect(getHealthStatus("1.2.3")).toEqual({
      status: "ok",
      service: "lms",
      version: "1.2.3",
    });
  });
});
