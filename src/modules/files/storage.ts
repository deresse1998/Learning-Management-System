import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import path from "node:path";
import { Transform, type Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

/**
 * Stores uploaded files on the server's own disk, under one folder
 * (UPLOAD_DIR). The database keeps only a "storage key", a path under that
 * folder made from ids, so a file name typed by a user never becomes a path.
 */
export class FileTooLargeError extends Error {
  constructor(public readonly maxBytes: number) {
    super("That file is larger than the upload limit.");
    this.name = "FileTooLargeError";
  }
}

export function resolveStoragePath(uploadDir: string, storageKey: string): string {
  const root = path.resolve(uploadDir);
  const full = path.resolve(root, storageKey);
  if (!full.startsWith(root + path.sep)) throw new Error("Storage key points outside the upload folder.");
  return full;
}

export function makeStorageKey(organizationId: string, courseId: string, extension: string): string {
  return [organizationId, courseId, `${randomUUID()}${extension ? `.${extension}` : ""}`].join("/");
}

/**
 * Streams a file to disk without holding it in memory. Writes to a temporary
 * name first and renames it at the end, so a cut-off upload never leaves a
 * half file behind. Returns the number of bytes written.
 */
export async function writeStream(uploadDir: string, storageKey: string, body: Readable, maxBytes: number): Promise<number> {
  const target = resolveStoragePath(uploadDir, storageKey);
  await mkdir(path.dirname(target), { recursive: true });
  const temp = `${target}.part`;
  let size = 0;
  const counter = new Transform({
    transform(chunk: Buffer, _enc, done) {
      size += chunk.length;
      if (size > maxBytes) done(new FileTooLargeError(maxBytes));
      else done(null, chunk);
    },
  });
  try {
    await pipeline(body, counter, createWriteStream(temp, { flags: "wx" }));
    await rename(temp, target);
    return size;
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
}

export async function removeStored(uploadDir: string, storageKey: string): Promise<void> {
  await rm(resolveStoragePath(uploadDir, storageKey), { force: true });
}

export async function openStored(uploadDir: string, storageKey: string, range?: { start: number; end: number }) {
  const full = resolveStoragePath(uploadDir, storageKey);
  const info = await stat(full);
  return { size: info.size, stream: createReadStream(full, range) };
}

/** Reads a "Range: bytes=start-end" header, used by video players to skip ahead. */
export function parseRange(header: string | null, size: number): { start: number; end: number } | "invalid" | null {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (match[1] === "" && match[2] === "")) return "invalid";
  let start: number;
  let end: number;
  if (match[1] === "") {
    const suffix = Number(match[2]);
    start = Math.max(size - suffix, 0);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (start > end || start >= size) return "invalid";
  return { start, end };
}
