import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Circle, Plus, Trash2, Clock } from "lucide-react";
import { useTasks } from "@/lib/store";
import { SUBJECTS } from "@/lib/sample-data";
import { PageHeader, Progress, SampleBadge } from "@/components/app/ui";

export const Route = createFileRoute("/planner")({
  head: () => ({ meta: [{ title: "جدولي الدراسي | وسيلة الاجتهاد" }, { name: "description", content: "خطط مهامك الدراسية اليومية وتابع إنجازها" }, { property: "og:title", content: "جدولي الدراسي | وسيلة الاجتهاد" }, { property: "og:description", content: "خطط مهامك الدراسية اليومية وتابع إنجازها" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Planner,
});

function Planner() {
  const { tasks, toggle, add, remove } = useTasks();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState<string>(SUBJECTS[4]!.name);
  const [time, setTime] = useState("17:00");
  const done = tasks.filter((t) => t.done).length;
  const minutes = tasks.filter((t) => t.done).reduce((a, t) => a + t.minutes, 0);
  const sorted = [...tasks].sort((a, b) => a.time.localeCompare(b.time));
  return (
    <div>
      <PageHeader title="جدولي الدراسي" subtitle={new Date().toLocaleDateString("ar", { weekday: "long", day: "numeric", month: "long" })} action={<SampleBadge />} />
      <div className="mb-5 grid grid-cols-3 gap-3">
        {[["المهام", tasks.length], ["منجزة", done], ["دقائق", minutes]].map(([l, v]) => (
          <div key={l} className="card-surface p-3 text-center"><p className="font-display text-2xl font-bold text-primary">{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>
        ))}
      </div>
      <Progress value={tasks.length ? (done / tasks.length) * 100 : 0} className="mb-5" />
      <form onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; add({ title: title.trim(), subject, time, minutes: 30 }); setTitle(""); }}
        className="card-surface mb-5 grid gap-2 p-3 sm:grid-cols-[1fr_auto_auto_auto]">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="أضف مهمة جديدة..." className="rounded-xl border border-input bg-background px-3 py-2.5 text-sm" />
        <select value={subject} onChange={(e) => setSubject(e.target.value)} className="rounded-xl border border-input bg-background px-3 py-2.5 text-sm">
          {SUBJECTS.map((s) => <option key={s.id}>{s.name}</option>)}
        </select>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded-xl border border-input bg-background px-3 py-2.5 text-sm" />
        <button className="flex items-center justify-center gap-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-soft"><Plus className="size-4" />إضافة</button>
      </form>
      <ol className="relative space-y-3 border-r-2 border-dashed border-border pr-5">
        {sorted.map((t) => (
          <li key={t.id} className="card-surface relative flex items-center gap-3 p-4">
            <span className={t.done ? "absolute -right-[29px] size-3.5 rounded-full bg-success ring-4 ring-background" : "absolute -right-[29px] size-3.5 rounded-full bg-secondary ring-4 ring-background"} />
            <button onClick={() => toggle(t.id)} aria-label="تبديل الحالة">{t.done ? <CheckCircle2 className="size-6 text-success" /> : <Circle className="size-6 text-muted-foreground" />}</button>
            <div className="flex-1">
              <p className={t.done ? "font-medium text-muted-foreground line-through" : "font-medium"}>{t.title}</p>
              <p className="flex items-center gap-2 text-xs text-muted-foreground"><span className="rounded-full bg-accent px-2 py-0.5 text-accent-foreground">{t.subject}</span><Clock className="size-3" />{t.time} · {t.minutes} د</p>
            </div>
            <button onClick={() => remove(t.id)} aria-label="حذف" className="text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ol>
    </div>
  );
}
