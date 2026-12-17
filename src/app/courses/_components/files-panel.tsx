import { deleteFileAction } from "@/app/actions/content";
import { fileTypeForMime, formatBytes } from "@/modules/files/file-types";
import type { CourseFileSummary } from "@/modules/files/service";
import { FileBadge } from "./file-badge";
import { FileUploader } from "./file-uploader";
import { ACCEPTED_EXTENSIONS } from "@/modules/files/file-types";

/** The course's file library: upload, open, and delete unused files. */
export function FilesPanel({ courseId, files, maxMb }: { courseId: string; files: CourseFileSummary[]; maxMb: number }) {
  return (
    <section aria-labelledby="files" className="flex flex-col gap-4">
      <h2 id="files" className="text-xl font-semibold">
        Course files
      </h2>
      <FileUploader courseId={courseId} maxMb={maxMb} accept={ACCEPTED_EXTENSIONS.join(",")} />
      {files.length === 0 ? (
        <p className="text-muted-foreground">No files yet. Upload once, then attach the same file to any lesson.</p>
      ) : (
        <ul className="divide-y divide-foreground/10 rounded-xl border border-foreground/15">
          {files.map((file) => (
            <li key={file.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <FileBadge label={fileTypeForMime(file.mimeType).label} kind={fileTypeForMime(file.mimeType).kind} />
              <span className="flex min-w-0 flex-1 flex-col">
                <a href={`/files/${file.id}`} target="_blank" rel="noopener" className="break-words font-medium underline-offset-4 hover:underline">
                  {file.originalName}
                </a>
                <span className="text-sm text-muted-foreground">
                  {formatBytes(file.size)} ·{" "}
                  {file.lessonCount === 0 ? "not used yet" : `in ${file.lessonCount} ${file.lessonCount === 1 ? "lesson" : "lessons"}`}
                </span>
              </span>
              {file.lessonCount === 0 && (
                <form action={deleteFileAction}>
                  <input type="hidden" name="courseId" value={courseId} />
                  <input type="hidden" name="fileId" value={file.id} />
                  <button
                    type="submit"
                    aria-label={`Delete ${file.originalName}`}
                    className="min-h-11 rounded-lg border border-danger px-3 text-sm font-semibold text-danger hover:bg-muted"
                  >
                    Delete
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
