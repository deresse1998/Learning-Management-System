/**
 * Which files can be uploaded, and how each one is shown. The type is decided
 * from the file name's extension on the server, never from what the browser
 * claims, and anything not on this list is refused.
 */
export type FileKind = "pdf" | "image" | "video" | "audio" | "word" | "powerpoint" | "excel" | "text";

interface FileType {
  mime: string;
  kind: FileKind;
  label: string;
}

const TYPES: Record<string, FileType> = {
  pdf: { mime: "application/pdf", kind: "pdf", label: "PDF" },
  png: { mime: "image/png", kind: "image", label: "PNG" },
  jpg: { mime: "image/jpeg", kind: "image", label: "JPG" },
  jpeg: { mime: "image/jpeg", kind: "image", label: "JPG" },
  gif: { mime: "image/gif", kind: "image", label: "GIF" },
  webp: { mime: "image/webp", kind: "image", label: "WEBP" },
  mp4: { mime: "video/mp4", kind: "video", label: "MP4" },
  m4v: { mime: "video/mp4", kind: "video", label: "MP4" },
  webm: { mime: "video/webm", kind: "video", label: "WEBM" },
  mov: { mime: "video/quicktime", kind: "video", label: "MOV" },
  mp3: { mime: "audio/mpeg", kind: "audio", label: "MP3" },
  wav: { mime: "audio/wav", kind: "audio", label: "WAV" },
  m4a: { mime: "audio/mp4", kind: "audio", label: "M4A" },
  doc: { mime: "application/msword", kind: "word", label: "DOC" },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", kind: "word", label: "DOCX" },
  ppt: { mime: "application/vnd.ms-powerpoint", kind: "powerpoint", label: "PPT" },
  pptx: { mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", kind: "powerpoint", label: "PPTX" },
  xls: { mime: "application/vnd.ms-excel", kind: "excel", label: "XLS" },
  xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", kind: "excel", label: "XLSX" },
  csv: { mime: "text/csv", kind: "excel", label: "CSV" },
  txt: { mime: "text/plain", kind: "text", label: "TXT" },
};

export const ACCEPTED_EXTENSIONS = Object.keys(TYPES).map((ext) => `.${ext}`);

export function extensionOf(fileName: string): string {
  const match = /\.([A-Za-z0-9]+)$/.exec(fileName.trim());
  return match ? match[1].toLowerCase() : "";
}

export function fileTypeFor(fileName: string): FileType | null {
  return TYPES[extensionOf(fileName)] ?? null;
}

export function fileTypeForMime(mime: string): FileType {
  return Object.values(TYPES).find((t) => t.mime === mime) ?? { mime, kind: "text", label: "FILE" };
}

/** Kinds a browser can show safely inside the page. Everything else downloads. */
export function opensInBrowser(kind: FileKind): boolean {
  return kind === "pdf" || kind === "image" || kind === "video" || kind === "audio";
}

/** Keeps a display name safe and short: no folders, no control characters. */
export function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(-200);
  return cleaned || "file";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`;
}
