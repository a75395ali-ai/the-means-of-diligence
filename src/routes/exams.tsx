import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FileText, Lock } from "lucide-react";
import { EXAM_YEARS, GRADES, SUBJECTS, type GradeId } from "@/lib/sample-data";
import { Chip, PageHeader, SampleBadge } from "@/components/app/ui";
import { SubjectIcon } from "@/components/app/subject-icon";
import { toast } from "sonner";

export const Route = createFileRoute("/exams")({
  head: () => ({ meta: [{ title: "الاختبارات الوزارية | وسيلة الاجتهاد" }, { name: "description", content: "تصفح الاختبارات الوزارية السابقة حسب الصف والمادة والسنة" }, { property: "og:title", content: "الاختبارات الوزارية | وسيلة الاجتهاد" }, { property: "og:description", content: "تصفح الاختبارات الوزارية السابقة حسب الصف والمادة والسنة" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Exams,
});

function Exams() {
  const [grade, setGrade] = useState<GradeId>("12");
  const [subject, setSubject] = useState<string>("all");
  const [year, setYear] = useState<number>(EXAM_YEARS[0]!);
  const list = SUBJECTS.filter((s) => subject === "all" || s.id === subject);
  return (
    <div>
      <PageHeader title="الاختبارات الوزارية" subtitle="نماذج الأعوام السابقة" action={<SampleBadge />} />
      <div className="space-y-3">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4">{GRADES.map((g) => <Chip key={g.id} active={g.id === grade} onClick={() => setGrade(g.id)}>{g.name}</Chip>)}</div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4">{EXAM_YEARS.map((y) => <Chip key={y} active={y === year} onClick={() => setYear(y)}>{y}</Chip>)}</div>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm">
          <option value="all">كل المواد</option>
          {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {list.map((s) => (
          <button key={s.id} onClick={() => toast("سيتوفر هذا الاختبار بعد إضافة المحتوى الرسمي")}
            className="card-surface flex items-center gap-3 p-4 text-right">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground"><SubjectIcon name={s.icon} className="size-6" /></span>
            <div className="flex-1"><p className="font-bold">{s.name}</p><p className="text-xs text-muted-foreground">اختبار {year} · {GRADES.find((g) => g.id === grade)?.short}</p></div>
            <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground"><Lock className="size-3" />قريباً</span>
          </button>
        ))}
      </div>
      <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground"><FileText className="size-4" />لم تُرفع أي اختبارات رسمية بعد؛ هذه واجهة للتصفح فقط.</p>
    </div>
  );
}
