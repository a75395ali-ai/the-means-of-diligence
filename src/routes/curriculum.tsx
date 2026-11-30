import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BookOpenText, ChevronLeft, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Chip, PageHeader } from "@/components/app/ui";
import { SubjectIcon } from "@/components/app/subject-icon";
import { PdfViewer, type ReaderFile } from "@/components/app/pdf-viewer";
import { gradesQuery, ICON_BY_SLUG, subjectsQuery } from "@/lib/content";
import { textbooksQuery, textbookUrl, type Textbook } from "@/lib/textbooks";

export const Route = createFileRoute("/curriculum")({
  head: () => ({ meta: [{ title: "المناهج والكتب الدراسية | وسيلة الاجتهاد" }, { name: "description", content: "كتب الصفوف الثانوية اليمنية للقراءة والبحث والتنزيل" }, { property: "og:title", content: "المناهج والكتب الدراسية | وسيلة الاجتهاد" }, { property: "og:description", content: "كتب الصفوف الثانوية اليمنية للقراءة والبحث والتنزيل" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Curriculum,
});

function Curriculum() {
  const grades = useQuery(gradesQuery);
  const subjects = useQuery(subjectsQuery);
  const books = useQuery(textbooksQuery);
  const [grade, setGrade] = useState("secondary-3");
  const [selected, setSelected] = useState<string | null>(null);
  const [open, setOpen] = useState<ReaderFile | null>(null);
  const [busy, setBusy] = useState("");
  const currentGrade = grades.data?.find((item) => item.code === grade);
  const gradeSubjects = (subjects.data ?? []).filter((subject) => subject.grade_id === currentGrade?.id);
  const files = (books.data ?? []).filter((book) => book.subject_id === selected);
  const currentSubject = gradeSubjects.find((subject) => subject.id === selected);
  const loading = subjects.isLoading || grades.isLoading || books.isLoading;

  async function readBook(book: Textbook) {
    setBusy(`read-${book.id}`);
    try {
      const [url, downloadUrl] = await Promise.all([textbookUrl(book), textbookUrl(book, true)]);
      setOpen({ title: book.title_ar, url, downloadUrl, bookId: book.id });
    } catch {
      toast.error("تعذر فتح الكتاب، حاول مرة أخرى");
    } finally { setBusy(""); }
  }

  async function downloadBook(book: Textbook) {
    setBusy(`download-${book.id}`);
    try {
      const url = await textbookUrl(book, true);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${book.title_ar}.pdf`;
      anchor.target = "_blank";
      anchor.rel = "noreferrer";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch {
      toast.error("تعذر تجهيز التنزيل، حاول مرة أخرى");
    } finally { setBusy(""); }
  }

  return (
    <div>
      <PageHeader title="المناهج" subtitle="الكتب الدراسية فقط — اختر الصف ثم المادة للقراءة والتنزيل" />
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
        {grades.data?.map((item) => <Chip key={item.id} active={item.code === grade} onClick={() => { setGrade(item.code); setSelected(null); }}>{item.name_ar}</Chip>)}
      </div>
      {loading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />جارٍ تحميل المكتبة…</p>}
      {(books.isError || subjects.isError || grades.isError) && <p role="alert" className="text-sm text-destructive">تعذر تحميل المكتبة، أعد المحاولة.</p>}
      {currentSubject ? (
        <div>
          <button onClick={() => setSelected(null)} className="mb-3 text-sm font-medium text-secondary">→ كل المواد</button>
          <h2 className="mb-3 text-lg font-bold">{currentSubject.title_ar} <span className="text-sm font-normal text-muted-foreground">({files.length} {files.length === 1 ? "ملف" : "ملفات"})</span></h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {files.map((book) => <article key={book.id} className="card-surface p-4">
              <h3 className="min-h-12 text-sm font-bold leading-6">{book.title_ar}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{book.page_count ? `${book.page_count} صفحة · ` : ""}PDF بجودته الأصلية</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={() => void readBook(book)} disabled={!!busy} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 text-xs font-bold text-accent-foreground disabled:opacity-60">
                  {busy === `read-${book.id}` ? <Loader2 className="size-4 animate-spin" /> : <BookOpenText className="size-4" />}عرض الكتاب
                </button>
                <button onClick={() => void downloadBook(book)} disabled={!!busy} aria-label={`تنزيل ${book.title_ar}`} className="flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-xs font-bold text-primary-foreground disabled:opacity-60">
                  {busy === `download-${book.id}` ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}تنزيل
                </button>
              </div>
            </article>)}
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {gradeSubjects.map((subject) => {
            const count = (books.data ?? []).filter((book) => book.subject_id === subject.id).length;
            return (
              <button key={subject.id} onClick={() => setSelected(subject.id)} className="card-surface flex items-center gap-3 p-4 text-right transition-transform active:scale-[0.99]">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground"><SubjectIcon name={ICON_BY_SLUG[subject.slug ?? ""] ?? "BookOpen"} className="size-6" /></span>
                <div className="min-w-0 flex-1"><p className="font-bold">{subject.title_ar}</p><p className="text-xs text-muted-foreground">{count} {count === 1 ? "كتاب" : "ملفات PDF"}</p></div>
                <ChevronLeft className="size-5 shrink-0 text-muted-foreground" />
              </button>
            );
          })}
          {!loading && gradeSubjects.length === 0 && <p className="card-surface col-span-full p-5 text-center text-sm text-muted-foreground">لم تُضف كتب هذا الصف بعد.</p>}
        </div>
      )}
      <PdfViewer file={open} onClose={() => setOpen(null)} />
    </div>
  );
}
