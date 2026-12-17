import { describe, expect, it } from "vitest";
import { clearFailures, isLockedOut, recordFailure } from "./attempts";

describe("sign-in attempt limit", () => {
  it("locks an email after 5 failures and unlocks after 15 minutes", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 4; i++) recordFailure("Someone@Example.edu", t0);
    expect(isLockedOut("someone@example.edu", t0)).toBe(false);
    recordFailure("someone@example.edu", t0);
    expect(isLockedOut("someone@example.edu", t0 + 1000)).toBe(true);
    expect(isLockedOut("someone@example.edu", t0 + 15 * 60 * 1000 + 1)).toBe(false);
  });

  it("clears after a successful sign-in", () => {
    for (let i = 0; i < 5; i++) recordFailure("other@example.edu");
    clearFailures("other@example.edu");
    expect(isLockedOut("other@example.edu")).toBe(false);
  });
});
