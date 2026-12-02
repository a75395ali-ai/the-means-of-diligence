import { createFileRoute } from "@tanstack/react-router";
import { Award, Target, Flame, HardDrive, Trash2, Wifi, WifiOff, CheckCircle2 } from "lucide-react";
import { useDownloads } from "@/lib/store";
import { PlannerAccess, usePlanner } from "@/components/app/planner-access";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import { useOnline } from "@/lib/use-online";
import { SAMPLE_STUDENT } from "@/lib/sample-data";
import { PageHeader, Progress, SampleBadge } from "@/components/app/ui";

export const Route = createFileRoute("/progress")({
  head: () => ({ meta: [{ title: "إنجازاتي | وسيلة الاجتهاد" }, { name: "description", content: "تابع تقدمك الدراسي والملفات المتاحة دون اتصال" }, { property: "og:title", content: "إنجازاتي | وسيلة الاجتهاد" }, { property: "og:description", content: "تابع تقدمك الدراسي والملفات المتاحة دون اتصال" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <PlannerAccess>{userId => <ProgressPage userId={userId} />}</PlannerAccess>,
});

function ProgressPage({ userId }: { userId: string }) {
  const { data, mutation } = usePlanner(userId);
  const tasks = data.tasks;
  const { downloads, remove } = useDownloads();
  const online = useOnline();
  const done = tasks.filter((t) => t.is_completed).length;
  const ready = downloads.filter((d) => d.progress >= 100);
  const used = ready.reduce((a, d) => a + d.size, 0);
  return (
    <div className="space-y-5">
      <PageHeader title="إنجازاتي" subtitle="ملخص تقدمك" />
      <div className="grid grid-cols-3 gap-3">
        {[{ i: Flame, v: SAMPLE_STUDENT.streak, l: "أيام متتالية (تجريبي)" }, { i: Target, v: done, l: "مهام منجزة" }, { i: Award, v: 3, l: "أوسمة (تجريبي)" }].map(({ i: I, v, l }) => (
          <div key={l} className="card-surface p-3 text-center"><I className="mx-auto size-6 text-secondary" /><p className="mt-1 font-display text-xl font-bold text-primary">{v}</p><p className="text-[11px] text-muted-foreground">{l}</p></div>
        ))}
      </div>
      <section className="space-y-3 border-y border-border py-5">
        <h2 className="font-bold">المهام المكتملة</h2>
        {done === 0 && <p className="text-sm text-muted-foreground">لا توجد مهام مكتملة بعد</p>}
        <ul className="divide-y divide-border">{tasks.filter(t => t.is_completed).sort((a,b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? "")).map(t => <li key={t.id} className="flex items-center gap-3 py-3"><CheckCircle2 className="size-5 shrink-0 text-success" /><div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{t.title_ar}</p><p className="text-xs text-muted-foreground">{t.completed_at ? new Date(t.completed_at).toLocaleDateString("ar") : t.scheduled_date} · {t.estimated_minutes} دقيقة مخططة</p></div><Button disabled={mutation.isPending} variant="ghost" size="icon" title="إعادة المهمة للجدول" aria-label={`إعادة ${t.title_ar} للجدول`} onClick={() => mutation.mutate({ action: "complete", id: t.id, completed: false })}><RotateCcw /></Button></li>)}</ul>
      </section>
      <section className="card-surface p-4">
        <h2 className="mb-3 font-bold">التقدم في المواد</h2>
        <div className="space-y-3">
          {data.subjects.map(s => {
            const subjectTasks = tasks.filter(t => t.subject_id === s.id);
            const pct = subjectTasks.length ? Math.round(subjectTasks.filter(t => t.is_completed).length / subjectTasks.length * 100) : 0;
            return <div key={s.id}><div className="mb-1 flex justify-between text-sm"><span>{s.title_ar}</span><span className="text-muted-foreground">{pct}%</span></div><Progress value={pct} /></div>;
          })}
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
