import { Download, X } from "lucide-react";
import { drivePreview, driveDownload } from "@/lib/content";

export function PdfViewer({ file, onClose }: { file: { title: string; id: string } | null; onClose: () => void }) {
  if (!file) return null;
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border bg-card px-3 py-2 shadow-soft">
        <p className="truncate text-sm font-bold">{file.title}</p>
        <div className="flex shrink-0 gap-2">
          <a href={driveDownload(file.id)} target="_blank" rel="noreferrer"
            className="flex items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-medium text-primary-foreground"><Download className="size-4" />تنزيل</a>
          <button onClick={onClose} aria-label="إغلاق" className="grid size-9 place-items-center rounded-xl bg-muted"><X className="size-4" /></button>
        </div>
      </div>
      <iframe title={file.title} src={drivePreview(file.id)} className="w-full flex-1 border-0" allow="autoplay" />
    </div>
  );
}
