import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Chip, PageHeader } from "@/components/app/ui";
import { ExamRow } from "@/components/app/exam-row";
import { ExamSession } from "@/components/app/exam-session";
import { PdfViewer } from "@/components/app/pdf-viewer";
import { examsQuery, gradesQuery, isBank, subjectsQuery } from "@/lib/content";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/exams")({
  head: () => ({ meta: [{ title: "الاختبارات الوزارية | وسيلة الاجتهاد" }, { name: "description", content: "النماذج الوزارية السابقة وبنوك الأسئلة حسب الصف والمادة والسنة" }, { property: "og:title", content: "الاختبارات الوزارية | وسيلة الاجتهاد" }, { property: "og:description", content: "النماذج الوزارية السابقة وبنوك الأسئلة حسب الصف والمادة والسنة" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Exams,
});

function Exams() {
  const grades = useQuery(gradesQuery);
  const subjects = useQuery(subjectsQuery);
  const exams = useQuery(examsQuery);
  const questionRows = useQuery({
    queryKey: ["electronic-exam-ids"],
    queryFn: async () => {
      const { data, error } = await supabase.from("exam_questions").select("exam_id").limit(1000);
      if (error) throw error;
      return data;
    },
  });
  const [grade, setGrade] = useState("secondary-3");
  const [subject, setSubject] = useState("all");
  const [year, setYear] = useState<number | "all" | "bank">("all");
  const [open, setOpen] = useState<{ title: string; id: string } | null>(null);
  const [solving, setSolving] = useState<{ id: string; title_ar: string } | null>(null);

  const currentGrade = grades.data?.find((item) => item.code === grade);
  const gradeSubjects = (subjects.data ?? []).filter((item) => item.grade_id === currentGrade?.id);
  const base = (exams.data ?? []).filter((exam) => exam.grade_id === currentGrade?.id && (subject === "all" || exam.subject_id === subject));
  const years = useMemo(() => [...new Set(base.filter((exam) => !isBank(exam.title_ar)).map((exam) => exam.exam_year))].sort((a, b) => b - a), [base]);
  const list = base.filter((exam) => year === "all" || (year === "bank" ? isBank(exam.title_ar) : !isBank(exam.title_ar) && exam.exam_year === year));
  const solvable = useMemo(() => new Set((questionRows.data ?? []).map((row) => row.exam_id)), [questionRows.data]);
  const loading = grades.isLoading || subjects.isLoading || exams.isLoading;

  return (
    <div>
      <PageHeader title="الاختبارات الوزارية" subtitle="نماذج الأعوام السابقة وبنوك الأسئلة — مستقلة عن الكتب الدراسية" />
      <div className="space-y-3">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4">{grades.data?.map((item) => <Chip key={item.id} active={item.code === grade} onClick={() => { setGrade(item.code); setSubject("all"); setYear("all"); }}>{item.name_ar}</Chip>)}</div>
        <select aria-label="المادة" value={subject} onChange={(event) => setSubject(event.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm">
          <option value="all">كل المواد</option>
          {gradeSubjects.map((item) => <option key={item.id} value={item.id}>{item.title_ar}</option>)}
        </select>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip active={year === "all"} onClick={() => setYear("all")}>كل السنوات</Chip>
          {years.map((item) => <Chip key={item} active={item === year} onClick={() => setYear(item)}>{item}</Chip>)}
          <Chip active={year === "bank"} onClick={() => setYear("bank")}>بنوك الأسئلة</Chip>
        </div>
      </div>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        {loading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />جارٍ التحميل…</p>}
        {!loading && list.map((exam) => <ExamRow key={exam.id} e={exam} onRead={() => setOpen({ title: exam.title_ar, id: exam.pdf_storage_path ?? "" })} {...(solvable.has(exam.id) ? { onSolve: () => setSolving({ id: exam.id, title_ar: exam.title_ar }) } : {})} />)}
        {!loading && list.length === 0 && <p className="card-surface col-span-full p-5 text-center text-sm text-muted-foreground">{grade === "secondary-3" ? "لا توجد نماذج لهذا الاختيار بعد." : "الاختبارات متاحة حالياً للصف الثالث الثانوي؛ المناهج فقط لهذا الصف."}</p>}
      </div>
      <p className="mt-6 text-xs text-muted-foreground">المصدر: yemen-manhaj.com — القسم العلمي. يظهر زر الحل الإلكتروني فقط للاختبارات ذات الأسئلة والإجابات المعتمدة.</p>
      <PdfViewer file={open} onClose={() => setOpen(null)} />
      {solving && <ExamSession exam={solving} onClose={() => setSolving(null)} />}
    </div>
  );
}
