import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, ChevronLeft, BookOpen, FileText, Sparkles, CheckCircle2, Circle } from "lucide-react";
import { PlannerAccess, usePlanner } from "@/components/app/planner-access";
import { Button } from "@/components/ui/button";
import { todayDate } from "@/lib/planner-models";
import appIcon from "@/assets/app-icon.jpg";
import { Progress } from "@/components/app/ui";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "الرئيسية | وسيلة الاجتهاد" }, { name: "description", content: "وسيلة الاجتهاد والتفوق المستمر لطلاب الثانوية اليمنية: المناهج والاختبارات والمساعد الذكي والجدول الدراسي." }, { property: "og:title", content: "الرئيسية | وسيلة الاجتهاد" }, { property: "og:description", content: "وسيلة الاجتهاد والتفوق المستمر لطلاب الثانوية اليمنية: المناهج والاختبارات والمساعد الذكي والجدول الدراسي." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: HomePage,
});

function HomePage() {
  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-3xl bg-hero p-5 text-primary-foreground shadow-elevated">
        <div className="flex items-center gap-4">
          <img src={appIcon} alt="" width={56} height={56} className="size-14 shrink-0 rounded-2xl" />
          <div className="min-w-0 flex-1">
            <p className="text-sm opacity-80">أهلاً بك 👋</p>
            <h1 className="mt-1 text-xl font-bold">هنا يبدأ تفوقك</h1>
            <p className="mt-2 text-sm opacity-80">وسيلة الاجتهاد والتفوق المستمر</p>
          </div>
        </div>
        <PlannerAccess guest={<></>} fallback={<></>}>{userId => userId ? <DailyProgress userId={userId} /> : null}</PlannerAccess>
      </section>

      <section className="grid grid-cols-3 gap-3" aria-label="أقسام المنصة">
        {[
          { to: "/curriculum", label: "المناهج", icon: BookOpen },
          { to: "/exams", label: "الاختبارات", icon: FileText },
          { to: "/assistant", label: "المساعد", icon: Sparkles },
        ].map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="card-surface flex flex-col items-center gap-2 p-4 transition-transform hover:-translate-y-0.5 motion-reduce:transform-none">
            <span className="grid size-11 place-items-center rounded-2xl bg-accent text-accent-foreground"><Icon className="size-5" /></span>
            <span className="text-center text-sm font-medium">{label}</span>
          </Link>
        ))}
      </section>

      <PlannerAccess guest={<></>} fallback={<></>}>{userId => userId ? <Home userId={userId} /> : null}</PlannerAccess>
    </div>
  );
}

function DailyProgress({ userId }: { userId: string }) {
  const { data } = usePlanner(userId);
  const tasks = data.tasks.filter(t => t.scheduled_date === todayDate());
  const done = tasks.filter(t => t.is_completed).length;
  const pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  return (
    <div className="mt-5 rounded-2xl bg-primary-foreground/10 p-4">
      <div className="mb-2 flex justify-between text-sm"><h2 className="font-medium">تقدم اليوم</h2><span className="font-bold">{pct}%</span></div>
      <Progress value={pct} className="bg-primary-foreground/20" />
      <p className="mt-2 text-xs opacity-80">أنجزت {done} من {tasks.length} مهام</p>
    </div>
  );
}

function Home({ userId }: { userId: string }) {
  const { data, mutation } = usePlanner(userId);
  const tasks = data.tasks.filter(t => t.scheduled_date === todayDate()).map(t => ({ id: t.id, done: t.is_completed, title: t.title_ar, subject: data.subjects.find(s => s.id === t.subject_id)?.title_ar ?? "", time: t.scheduled_time }));
  const toggle = (id: string) => { const task = tasks.find(t => t.id === id); if (task) mutation.mutate({ action: "complete", id, completed: !task.done }); };
  return (
    <div className="space-y-5">
      <section className="card-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-bold">المهام القادمة</h2>
          <Link to="/planner" className="flex items-center text-sm font-medium text-secondary">الكل <ChevronLeft className="size-4" /></Link>
        </div>
        <ul className="divide-y divide-border">
          {tasks.slice(0, 4).map((t) => (
            <li key={t.id} className="flex items-center gap-3 py-3">
              <Button disabled={mutation.isPending} variant="ghost" size="icon" onClick={() => toggle(t.id)} aria-label="تبديل الحالة">
                {t.done ? <CheckCircle2 className="size-6 text-success" /> : <Circle className="size-6 text-muted-foreground" />}
              </Button>
              <div className="flex-1">
                <p className={t.done ? "text-sm font-medium text-muted-foreground line-through" : "text-sm font-medium"}>{t.title}</p>
                <p className="text-xs text-muted-foreground">{t.subject}</p>
              </div>
              <span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3.5" />{t.time}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
