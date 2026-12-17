import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FileTooLargeError, makeStorageKey, parseRange, resolveStoragePath, writeStream } from "./storage";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "lms-upload-"));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

describe("file storage", () => {
  it("writes a stream to disk and reports its size", async () => {
    const key = makeStorageKey("org", "course", "pdf");
    const size = await writeStream(dir, key, Readable.from([Buffer.from("hello "), Buffer.from("world")]), 1000);
    expect(size).toBe(11);
    expect(await readFile(resolveStoragePath(dir, key), "utf8")).toBe("hello world");
  });

  it("refuses files over the limit and leaves nothing behind", async () => {
    const key = makeStorageKey("org", "course", "mp4");
    await expect(writeStream(dir, key, Readable.from([Buffer.alloc(600), Buffer.alloc(600)]), 1000)).rejects.toBeInstanceOf(
      FileTooLargeError,
    );
    expect(await readdir(path.join(dir, "org", "course"))).toEqual([]);
  });

  it("never resolves a key outside the upload folder", () => {
    expect(() => resolveStoragePath(dir, "../../etc/passwd")).toThrow();
    expect(() => resolveStoragePath(dir, "/etc/passwd")).toThrow();
  });

  it("reads byte ranges the way video players ask for them", () => {
    expect(parseRange(null, 100)).toBeNull();
    expect(parseRange("bytes=0-9", 100)).toEqual({ start: 0, end: 9 });
    expect(parseRange("bytes=90-", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=0-500", 100)).toEqual({ start: 0, end: 99 });
    expect(parseRange("bytes=200-300", 100)).toBe("invalid");
    expect(parseRange("items=0-1", 100)).toBe("invalid");
  });
});
