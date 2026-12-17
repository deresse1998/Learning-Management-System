"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type DragEvent } from "react";
import { cn } from "@/lib/utils";

type Item = { name: string; progress: number; state: "waiting" | "uploading" | "done" | "error"; message?: string };

/**
 * Drag files here, or pick them. Each file is sent on its own with a
 * progress bar, so one bad file does not stop the others.
 */
export function FileUploader({
  courseId,
  attachTo,
  maxMb,
  accept,
  label = "Drag files here to upload",
}: {
  courseId: string;
  attachTo?: string;
  maxMb: number;
  accept: string;
  label?: string;
}) {
  const router = useRouter();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);

  function update(index: number, patch: Partial<Item>) {
    setItems((all) => all.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function send(file: File, index: number): Promise<void> {
    return new Promise((resolve) => {
      if (file.size > maxMb * 1024 * 1024) {
        update(index, { state: "error", message: `Larger than the ${maxMb} MB limit.` });
        return resolve();
      }
      const xhr = new XMLHttpRequest();
      const query = attachTo ? `?attachTo=${encodeURIComponent(attachTo)}` : "";
      xhr.open("POST", `/api/v1/courses/${courseId}/files${query}`);
      xhr.setRequestHeader("X-File-Name", encodeURIComponent(file.name));
      xhr.setRequestHeader("Content-Type", "application/octet-stream");
      xhr.upload.onprogress = (e) => e.lengthComputable && update(index, { progress: Math.round((e.loaded / e.total) * 100) });
      xhr.onload = () => {
        if (xhr.status === 201) update(index, { state: "done", progress: 100 });
        else {
          let message = "Upload failed.";
          try {
            message = JSON.parse(xhr.responseText).error ?? message;
          } catch {}
          update(index, { state: "error", message });
        }
        resolve();
      };
      xhr.onerror = () => {
        update(index, { state: "error", message: "The connection was lost. Try again." });
        resolve();
      };
      update(index, { state: "uploading" });
      xhr.send(file);
    });
  }

  async function uploadAll(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    const start = items.length;
    setItems((all) => [...all, ...list.map((f) => ({ name: f.name, progress: 0, state: "waiting" as const }))]);
    for (let i = 0; i < list.length; i++) await send(list[i], start + i);
    if (input.current) input.current.value = "";
    router.refresh();
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    void uploadAll(e.dataTransfer.files);
  }

  return (
    <div className="flex flex-col gap-3">
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed border-foreground/40 bg-muted px-4 py-6 text-center",
          dragging && "border-foreground bg-background",
        )}
      >
        <span className="font-semibold">{label}</span>
        <span className="text-sm text-muted-foreground">
          PDF, Word, PowerPoint, Excel, pictures, video or audio, up to {maxMb} MB each. Several at once is fine.
        </span>
        <span className="mt-2 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground">
          Choose files
        </span>
      </label>
      <input
        ref={input}
        id={inputId}
        type="file"
        multiple
        accept={accept}
        className="sr-only"
        onChange={(e) => void uploadAll(e.target.files)}
      />
      {items.length > 0 && (
        <ul aria-live="polite" className="flex flex-col gap-2 text-sm">
          {items.map((item, i) => (
            <li key={i} className="flex flex-col gap-1">
              <span className="flex justify-between gap-2">
                <span className="truncate font-medium">{item.name}</span>
                <span className={cn(item.state === "error" && "font-medium text-danger")}>
                  {item.state === "done"
                    ? "Uploaded"
                    : item.state === "error"
                      ? item.message
                      : item.state === "uploading"
                        ? `${item.progress}%`
                        : "Waiting"}
                </span>
              </span>
              {item.state === "uploading" && (
                <span className="h-1.5 overflow-hidden rounded bg-muted" aria-hidden="true">
                  <span className="block h-full bg-primary" style={{ width: `${item.progress}%` }} />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
