import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Chip, PageHeader } from "@/components/app/ui";
import { ExamRow } from "@/components/app/exam-row";
import { PdfViewer } from "@/components/app/pdf-viewer";
import { examsQuery, gradesQuery, isBank, subjectsQuery } from "@/lib/content";

export const Route = createFileRoute("/exams")({
  head: () => ({ meta: [{ title: "الاختبارات الوزارية | وسيلة الاجتهاد" }, { name: "description", content: "النماذج الوزارية السابقة وبنوك الأسئلة حسب الصف والمادة والسنة" }, { property: "og:title", content: "الاختبارات الوزارية | وسيلة الاجتهاد" }, { property: "og:description", content: "النماذج الوزارية السابقة وبنوك الأسئلة حسب الصف والمادة والسنة" }] }),
  component: Exams,
});

function Exams() {
  const grades = useQuery(gradesQuery);
  const subjects = useQuery(subjectsQuery);
  const exams = useQuery(examsQuery);
  const [grade, setGrade] = useState("secondary-3");
  const [subject, setSubject] = useState("all");
  const [year, setYear] = useState<number | "all" | "bank">("all");
  const [open, setOpen] = useState<{ title: string; id: string } | null>(null);

  const g = grades.data?.find((x) => x.code === grade);
  const subs = (subjects.data ?? []).filter((s) => s.grade_id === g?.id);
  const base = (exams.data ?? []).filter((e) => e.grade_id === g?.id && (subject === "all" || e.subject_id === subject));
  const years = useMemo(() => [...new Set(base.filter((e) => !isBank(e.title_ar)).map((e) => e.exam_year))].sort((a, b) => b - a), [base]);
  const list = base.filter((e) => year === "all" || (year === "bank" ? isBank(e.title_ar) : !isBank(e.title_ar) && e.exam_year === year));
  const loading = grades.isLoading || subjects.isLoading || exams.isLoading;

  return (
    <div>
      <PageHeader title="الاختبارات الوزارية" subtitle="نماذج الأعوام السابقة وبنوك الأسئلة" />
      <div className="space-y-3">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4">{grades.data?.map((x) => <Chip key={x.id} active={x.code === grade} onClick={() => { setGrade(x.code); setSubject("all"); }}>{x.name_ar}</Chip>)}</div>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm">
          <option value="all">كل المواد</option>
          {subs.map((s) => <option key={s.id} value={s.id}>{s.title_ar}</option>)}
        </select>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4">
          <Chip active={year === "all"} onClick={() => setYear("all")}>الكل</Chip>
          {years.map((y) => <Chip key={y} active={y === year} onClick={() => setYear(y)}>{y}</Chip>)}
          <Chip active={year === "bank"} onClick={() => setYear("bank")}>بنوك الأسئلة</Chip>
        </div>
      </div>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        {loading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />جارٍ التحميل…</p>}
        {!loading && list.map((e) => <ExamRow key={e.id} e={e} onRead={() => setOpen({ title: e.title_ar, id: e.pdf_storage_path ?? "" })} />)}
        {!loading && list.length === 0 && <p className="text-sm text-muted-foreground">لا توجد نماذج لهذا الاختيار بعد.</p>}
      </div>
      <p className="mt-6 text-xs text-muted-foreground">المصدر: yemen-manhaj.com — القسم العلمي.</p>
      <PdfViewer file={open} onClose={() => setOpen(null)} />
    </div>
  );
}
