import { Readable } from "node:stream";
import type { NextRequest } from "next/server";
import { getViewer } from "@/core/auth/current-user";
import { getDb } from "@/core/db";
import { fileTypeForMime, opensInBrowser } from "@/modules/files/file-types";
import { findFileForViewer, openFile } from "@/modules/files/service";
import { getStorageSettings } from "@/modules/files/settings";
import { parseRange } from "@/modules/files/storage";

/**
 * Opens or downloads a course file. Every request checks who is signed in
 * and whether they may see this course's files. PDFs, pictures, video and
 * audio open in the browser; other files download. Add ?download=1 to
 * always download.
 */
function contentDisposition(kind: "inline" | "attachment", name: string) {
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

export async function GET(request: NextRequest, ctx: RouteContext<"/files/[fileId]">) {
  const viewer = await getViewer();
  if (!viewer) return new Response("Sign in to open this file.", { status: 401 });
  const { fileId } = await ctx.params;
  const file = await findFileForViewer(getDb(), viewer, fileId);
  if (!file) return new Response("File not found.", { status: 404 });

  const storage = getStorageSettings();
  const type = fileTypeForMime(file.mimeType);
  const inline = opensInBrowser(type.kind) && request.nextUrl.searchParams.get("download") !== "1";
  const headers = new Headers({
    "Content-Type": file.mimeType,
    "Content-Disposition": contentDisposition(inline ? "inline" : "attachment", file.originalName),
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
    "Accept-Ranges": "bytes",
  });

  let opened;
  try {
    opened = await openFile(storage, file.storageKey);
  } catch {
    return new Response("This file is missing from the server's upload folder.", { status: 410 });
  }
  const range = parseRange(request.headers.get("range"), opened.size);
  if (range === "invalid") {
    opened.stream.destroy();
    headers.set("Content-Range", `bytes */${opened.size}`);
    return new Response(null, { status: 416, headers });
  }
  if (range) {
    opened.stream.destroy();
    const part = await openFile(storage, file.storageKey, range);
    headers.set("Content-Range", `bytes ${range.start}-${range.end}/${opened.size}`);
    headers.set("Content-Length", String(range.end - range.start + 1));
    return new Response(Readable.toWeb(part.stream) as ReadableStream, { status: 206, headers });
  }
  headers.set("Content-Length", String(opened.size));
  return new Response(Readable.toWeb(opened.stream) as ReadableStream, { status: 200, headers });
}
