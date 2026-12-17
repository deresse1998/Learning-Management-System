import type { FileKind } from "@/modules/files/file-types";
import { cn } from "@/lib/utils";

const COLORS: Record<FileKind, string> = {
  pdf: "bg-red-100 text-red-900",
  image: "bg-slate-200 text-slate-900",
  video: "bg-violet-100 text-violet-900",
  audio: "bg-violet-100 text-violet-900",
  word: "bg-blue-100 text-blue-900",
  powerpoint: "bg-orange-100 text-orange-900",
  excel: "bg-green-100 text-green-900",
  text: "bg-slate-200 text-slate-900",
};

export function FileBadge({ label, kind }: { label: string; kind: FileKind }) {
  return (
    <span className={cn("inline-block min-w-14 rounded-md px-2 py-0.5 text-center text-xs font-bold", COLORS[kind])}>{label}</span>
  );
}
