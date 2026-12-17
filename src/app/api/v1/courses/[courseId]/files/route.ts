import { Readable } from "node:stream";
import type { ReadableStream as NodeWebStream } from "node:stream/web";
import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/core/auth/current-user";
import { canTeach } from "@/core/auth/sessions";
import { getDb } from "@/core/db";
import { attachFiles } from "@/modules/content/service";
import { NotAllowedError } from "@/modules/courses/service";
import { uploadCourseFile, UnsupportedFileError } from "@/modules/files/service";
import { getStorageSettings } from "@/modules/files/settings";
import { FileTooLargeError } from "@/modules/files/storage";

/**
 * Upload one file to a course's file library.
 * The browser sends the file itself as the request body (so a large video
 * streams straight to disk) and its name in the X-File-Name header.
 * Optional ?attachTo=<lessonId> also adds it to that lesson.
 */
function error(status: number, message: string) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/v1/courses/[courseId]/files">) {
  // Only this site's own pages may upload (blocks cross-site requests).
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return error(403, "Uploads must come from this site.");

  const viewer = await getViewer();
  if (!viewer) return error(401, "Sign in again to upload files.");
  if (!canTeach(viewer)) return error(403, "Only instructors can upload course files.");

  const { courseId } = await ctx.params;
  const rawName = request.headers.get("x-file-name");
  if (!rawName || !request.body) return error(400, "No file was sent.");
  let fileName: string;
  try {
    fileName = decodeURIComponent(rawName);
  } catch {
    return error(400, "The file name could not be read.");
  }

  const storage = getStorageSettings();
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > storage.maxBytes) return error(413, `That file is larger than the ${Math.round(storage.maxBytes / 1048576)} MB limit.`);

  try {
    const body = Readable.fromWeb(request.body as unknown as NodeWebStream<Uint8Array>);
    const file = await uploadCourseFile(getDb(), viewer, storage, courseId, { fileName, body });
    const attachTo = request.nextUrl.searchParams.get("attachTo");
    if (attachTo) await attachFiles(getDb(), viewer, attachTo, [file.id]);
    return NextResponse.json({ id: file.id, name: file.originalName }, { status: 201 });
  } catch (err) {
    if (err instanceof UnsupportedFileError) return error(415, err.message);
    if (err instanceof FileTooLargeError) return error(413, `That file is larger than the ${Math.round(err.maxBytes / 1048576)} MB limit.`);
    if (err instanceof NotAllowedError) return error(404, err.message);
    throw err;
  }
}
