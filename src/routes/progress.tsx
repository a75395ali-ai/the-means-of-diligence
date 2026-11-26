import { createFileRoute } from "@tanstack/react-router";
import { Award, Target, Flame, HardDrive, Trash2, Wifi, WifiOff, CheckCircle2 } from "lucide-react";
import { useDownloads, useTasks } from "@/lib/store";
import { useOnline } from "@/lib/use-online";
import { SAMPLE_STUDENT, SUBJECTS } from "@/lib/sample-data";
import { PageHeader, Progress, SampleBadge } from "@/components/app/ui";

export const Route = createFileRoute("/progress")({
  head: () => ({ meta: [{ title: "إنجازاتي | وسيلة الاجتهاد" }, { name: "description", content: "تابع تقدمك الدراسي والملفات المتاحة دون اتصال" }, { property: "og:title", content: "إنجازاتي | وسيلة الاجتهاد" }, { property: "og:description", content: "تابع تقدمك الدراسي والملفات المتاحة دون اتصال" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ProgressPage,
});

const SAMPLE_SUBJECT_PROGRESS = [72, 55, 80, 40, 65, 30, 50, 45];

function ProgressPage() {
  const { tasks } = useTasks();
  const { downloads, remove } = useDownloads();
  const online = useOnline();
  const done = tasks.filter((t) => t.done).length;
  const ready = downloads.filter((d) => d.progress >= 100);
  const used = ready.reduce((a, d) => a + d.size, 0);
  return (
    <div className="space-y-5">
      <PageHeader title="إنجازاتي" subtitle="ملخص تقدمك" action={<SampleBadge />} />
      <div className="grid grid-cols-3 gap-3">
        {[{ i: Flame, v: SAMPLE_STUDENT.streak, l: "أيام متتالية" }, { i: Target, v: done, l: "مهام منجزة" }, { i: Award, v: 3, l: "أوسمة" }].map(({ i: I, v, l }) => (
          <div key={l} className="card-surface p-3 text-center"><I className="mx-auto size-6 text-secondary" /><p className="mt-1 font-display text-xl font-bold text-primary">{v}</p><p className="text-[11px] text-muted-foreground">{l}</p></div>
        ))}
      </div>
      <section className="card-surface p-4">
        <h2 className="mb-3 font-bold">التقدم في المواد</h2>
        <div className="space-y-3">
          {SUBJECTS.map((s, i) => (
            <div key={s.id}><div className="mb-1 flex justify-between text-sm"><span>{s.name}</span><span className="text-muted-foreground">{SAMPLE_SUBJECT_PROGRESS[i]}%</span></div><Progress value={SAMPLE_SUBJECT_PROGRESS[i] ?? 0} /></div>
          ))}
        </div>
      </section>
      <section className="card-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-bold"><HardDrive className="size-5 text-secondary" />المواد دون اتصال</h2>
          <span className={online ? "flex items-center gap-1 text-xs text-success" : "flex items-center gap-1 text-xs text-destructive"}>{online ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}{online ? "متصل بالإنترنت" : "وضع عدم الاتصال"}</span>
        </div>
        <p className="mb-3 text-xs text-muted-foreground">{ready.length} ملفات متاحة · {used} ميجابايت مستخدمة</p>
        {downloads.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">لا توجد مواد منزّلة. نزّلها من صفحة المناهج.</p>}
        <ul className="space-y-2">
          {downloads.map((d) => (
            <li key={d.id} className="flex items-center gap-3 rounded-xl bg-muted p-3">
              <div className="flex-1">
                <p className="text-sm font-medium">{d.title}</p>
                {d.progress < 100 ? <><Progress value={d.progress} className="mt-2" /><p className="mt-1 text-[11px] text-muted-foreground">جارٍ التنزيل {d.progress}%</p></> : <p className="flex items-center gap-1 text-[11px] text-success"><CheckCircle2 className="size-3" />متاح دون اتصال · {d.size} م.ب</p>}
              </div>
              <button onClick={() => remove(d.id)} aria-label="حذف" className="text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
