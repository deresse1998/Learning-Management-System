import { fileTypeForMime, formatBytes } from "@/modules/files/file-types";
import { FileBadge } from "./file-badge";

/** How a lesson looks to a student: its text, then each file shown the best way the browser can. */
export function LessonBody({
  body,
  files,
}: {
  body: string;
  files: { id: string; originalName: string; mimeType: string; sizeBytes: bigint }[];
}) {
  const paragraphs = body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className="flex flex-col gap-6">
      {paragraphs.length > 0 && (
        <div className="flex max-w-[70ch] flex-col gap-4 text-[17px] leading-relaxed">
          {paragraphs.map((p, i) => (
            <p key={i} className="whitespace-pre-line">
              {p}
            </p>
          ))}
        </div>
      )}
      {files.map((file) => {
        const type = fileTypeForMime(file.mimeType);
        const src = `/files/${file.id}`;
        return (
          <figure key={file.id} className="flex flex-col gap-2">
            {type.kind === "video" && (
              <video controls preload="metadata" className="w-full rounded-xl bg-black" src={src}>
                <a href={src}>Download {file.originalName}</a>
              </video>
            )}
            {type.kind === "audio" && <audio controls preload="metadata" className="w-full" src={src} />}
            {type.kind === "image" && (
              // eslint-disable-next-line @next/next/no-img-element -- private file served by our own route
              <img src={src} alt={file.originalName} className="max-h-[80vh] w-auto max-w-full rounded-xl border border-foreground/15" />
            )}
            {type.kind === "pdf" && (
              <iframe src={src} title={file.originalName} className="h-[80vh] w-full rounded-xl border border-foreground/15" />
            )}
            <figcaption className="flex flex-wrap items-center gap-3 rounded-xl border border-foreground/15 px-4 py-3">
              <FileBadge label={type.label} kind={type.kind} />
              <span className="min-w-0 flex-1 break-words font-medium">{file.originalName}</span>
              <span className="text-sm text-muted-foreground">{formatBytes(Number(file.sizeBytes))}</span>
              <a href={`${src}?download=1`} aria-label={`Download ${file.originalName}`} className="inline-flex min-h-11 items-center rounded-lg border border-foreground/40 px-4 font-semibold hover:bg-muted">
                Download
              </a>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
