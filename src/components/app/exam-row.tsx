import { BookOpenText, Download, PencilLine } from "lucide-react";
import { driveDownload, type ExamFile } from "@/lib/content";

export function ExamRow({ e, onRead, onSolve }: { e: ExamFile; onRead: () => void; onSolve?: () => void }) {
  const id = e.pdf_storage_path ?? "";
  return (
    <div className="card-surface grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-3">
      <p className="min-w-0 text-sm font-medium leading-6">{e.title_ar}</p>
      <div className="flex shrink-0 gap-2">
        <button onClick={onRead} className="flex items-center gap-1 rounded-xl bg-accent px-3 py-2 text-xs font-medium text-accent-foreground"><BookOpenText className="size-4" />قراءة</button>
        {onSolve && <button onClick={onSolve} className="flex items-center gap-1 rounded-xl border border-border px-3 py-2 text-xs font-medium"><PencilLine className="size-4" />حل</button>}
        <a href={driveDownload(id)} target="_blank" rel="noreferrer" aria-label="تنزيل"
          className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground"><Download className="size-4" /></a>
      </div>
    </div>
  );
}
