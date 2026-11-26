import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download, CheckCircle2, Loader2 } from "lucide-react";
import { GRADES, SUBJECTS, type GradeId } from "@/lib/sample-data";
import { useDownloads } from "@/lib/store";
import { Chip, PageHeader, Progress, SampleBadge } from "@/components/app/ui";
import { SubjectIcon } from "@/components/app/subject-icon";

export const Route = createFileRoute("/curriculum")({
  head: () => ({ meta: [{ title: "المناهج | وسيلة الاجتهاد" }, { name: "description", content: "مناهج المرحلة الثانوية اليمنية للصفوف الأول والثاني والثالث" }, { property: "og:title", content: "المناهج | وسيلة الاجتهاد" }, { property: "og:description", content: "مناهج المرحلة الثانوية اليمنية للصفوف الأول والثاني والثالث" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Curriculum,
});

function Curriculum() {
  const [grade, setGrade] = useState<GradeId>("12");
  const { status, start } = useDownloads();
  const g = GRADES.find((x) => x.id === grade)!;
  return (
    <div>
      <PageHeader title="المناهج" subtitle="اختر الصف لاستعراض المواد" action={<SampleBadge />} />
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
        {GRADES.map((x) => <Chip key={x.id} active={x.id === grade} onClick={() => setGrade(x.id)}>{x.name}</Chip>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {SUBJECTS.map((s) => {
          const id = `${s.id}-${grade}`;
          const d = status(id);
          return (
            <div key={id} className="card-surface flex items-center gap-3 p-4">
              <span className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground"><SubjectIcon name={s.icon} className="size-6" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">{s.name}</p>
                <p className="text-xs text-muted-foreground">{g.name} · المحتوى سيُضاف لاحقاً</p>
                {d && d.progress < 100 && <Progress value={d.progress} className="mt-2" />}
              </div>
              {!d && (
                <button onClick={() => start(id, `${s.name} — ${g.short}`)} aria-label="تنزيل للعمل دون اتصال"
                  className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-soft"><Download className="size-4" /></button>
              )}
              {d && d.progress < 100 && <span className="flex items-center gap-1 text-xs text-secondary"><Loader2 className="size-4 animate-spin" />{d.progress}%</span>}
              {d && d.progress >= 100 && <span className="flex items-center gap-1 text-xs font-medium text-success"><CheckCircle2 className="size-4" />متاح دون اتصال</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
