import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronLeft, Loader2 } from "lucide-react";
import { Chip, PageHeader } from "@/components/app/ui";
import { SubjectIcon } from "@/components/app/subject-icon";
import { ExamRow } from "@/components/app/exam-row";
import { PdfViewer } from "@/components/app/pdf-viewer";
import { examsQuery, gradesQuery, ICON_BY_SLUG, subjectsQuery } from "@/lib/content";

export const Route = createFileRoute("/curriculum")({
  head: () => ({ meta: [{ title: "المناهج | وسيلة الاجتهاد" }, { name: "description", content: "مواد المرحلة الثانوية اليمنية وملفاتها" }, { property: "og:title", content: "المناهج | وسيلة الاجتهاد" }, { property: "og:description", content: "مواد المرحلة الثانوية اليمنية وملفاتها" }] }),
  component: Curriculum,
});

function Curriculum() {
  const grades = useQuery(gradesQuery);
  const subjects = useQuery(subjectsQuery);
  const exams = useQuery(examsQuery);
  const [grade, setGrade] = useState("secondary-3");
  const [selected, setSelected] = useState<string | null>(null);
  const [open, setOpen] = useState<{ title: string; id: string } | null>(null);
  const g = grades.data?.find((x) => x.code === grade);
  const subs = (subjects.data ?? []).filter((s) => s.grade_id === g?.id);
  const files = (exams.data ?? []).filter((e) => e.subject_id === selected);
  const cur = subs.find((s) => s.id === selected);

  return (
    <div>
      <PageHeader title="المناهج" subtitle="اختر الصف ثم المادة لعرض ملفاتها" />
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
        {grades.data?.map((x) => <Chip key={x.id} active={x.code === grade} onClick={() => { setGrade(x.code); setSelected(null); }}>{x.name_ar}</Chip>)}
      </div>
      {(subjects.isLoading || grades.isLoading) && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />جارٍ التحميل…</p>}
      {cur ? (
        <div>
          <button onClick={() => setSelected(null)} className="mb-3 text-sm font-medium text-secondary">→ كل المواد</button>
          <h2 className="mb-3 text-lg font-bold">{cur.title_ar} <span className="text-sm font-normal text-muted-foreground">({files.length} ملف)</span></h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {files.map((e) => <ExamRow key={e.id} e={e} onRead={() => setOpen({ title: e.title_ar, id: e.pdf_storage_path ?? "" })} />)}
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {subs.map((s) => {
            const n = (exams.data ?? []).filter((e) => e.subject_id === s.id).length;
            return (
              <button key={s.id} onClick={() => setSelected(s.id)} className="card-surface flex items-center gap-3 p-4 text-right">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground"><SubjectIcon name={ICON_BY_SLUG[s.slug ?? ""] ?? "BookOpen"} className="size-6" /></span>
                <div className="min-w-0 flex-1"><p className="font-bold">{s.title_ar}</p><p className="text-xs text-muted-foreground">{n} ملف PDF</p></div>
                <ChevronLeft className="size-5 shrink-0 text-muted-foreground" />
              </button>
            );
          })}
          {!subjects.isLoading && subs.length === 0 && (
            <p className="text-sm text-muted-foreground">لم تُضف مواد هذا الصف بعد. <Link to="/exams" className="text-secondary">تصفح الاختبارات</Link></p>
          )}
        </div>
      )}
      <PdfViewer file={open} onClose={() => setOpen(null)} />
    </div>
  );
}
