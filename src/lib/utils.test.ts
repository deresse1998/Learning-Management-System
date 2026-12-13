import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("joins class names and drops empty values", () => {
    expect(cn("p-4", false && "hidden", undefined, "text-sm")).toBe("p-4 text-sm");
  });

  it("lets the later Tailwind class win a conflict", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });
});
