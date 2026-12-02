import { createFileRoute, Link } from "@tanstack/react-router";
import { Flame, Clock, ChevronLeft, BookOpen, FileText, Sparkles, CheckCircle2, Circle } from "lucide-react";
import { PlannerAccess, usePlanner } from "@/components/app/planner-access";
import { Button } from "@/components/ui/button";
import { todayDate } from "@/lib/planner-models";
import { useProfile } from "@/lib/auth";
import { GRADES, SAMPLE_STUDENT } from "@/lib/sample-data";
import { Progress, SampleBadge } from "@/components/app/ui";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "الرئيسية | وسيلة الاجتهاد" }, { name: "description", content: "لوحة الطالب: التقدم اليومي والمهام الدراسية القادمة" }, { property: "og:title", content: "الرئيسية | وسيلة الاجتهاد" }, { property: "og:description", content: "لوحة الطالب: التقدم اليومي والمهام الدراسية القادمة" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <PlannerAccess guest={<GuestHome />}>{userId => <Home userId={userId} />}</PlannerAccess>,
});

function GuestHome() {
  return (
    <div className="space-y-4 py-6">
      <h1 className="text-2xl font-bold">مرحباً بك في وسيلة الاجتهاد</h1>
      <p className="text-muted-foreground">تصفح المناهج واسأل المساعد الذكي مباشرة دون حساب.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/curriculum" className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 font-medium"><BookOpen className="size-5 shrink-0 text-secondary" /> المناهج الدراسية</Link>
        <Link to="/assistant" className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 font-medium"><Sparkles className="size-5 shrink-0 text-secondary" /> المساعد الذكي</Link>
      </div>
      <p className="text-sm text-muted-foreground">الجدول الدراسي والإنجازات تحتاج <Link to="/auth" className="text-primary underline">تسجيل الدخول</Link> لحفظها في حسابك.</p>
    </div>
  );
}

function Home({ userId }: { userId: string }) {
  const { data, mutation } = usePlanner(userId);
  const { data: profile } = useProfile(userId);
  const studentName = profile?.full_name?.trim() || "الطالب";
  const firstName = studentName.split(/\s+/)[0] ?? "";
  const studentGrade = profile?.grades?.name_ar ?? GRADES.find((g) => g.id === SAMPLE_STUDENT.grade)?.name;
  const tasks = data.tasks.filter(t => t.scheduled_date === todayDate()).map(t => ({ id: t.id, done: t.is_completed, title: t.title_ar, subject: data.subjects.find(s => s.id === t.subject_id)?.title_ar ?? "", time: t.scheduled_time }));
  const toggle = (id: string) => { const task = tasks.find(t => t.id === id); if (task) mutation.mutate({ action: "complete", id, completed: !task.done }); };
  const done = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl bg-hero p-5 text-primary-foreground shadow-elevated">
        <div className="absolute -left-10 -top-10 size-40 rounded-full bg-secondary/30 blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="grid size-14 place-items-center rounded-2xl bg-primary-foreground/15 font-display text-xl font-bold">{firstName.slice(0, 1)}</div>
          <div className="flex-1">
            <p className="text-sm opacity-80">أهلاً بعودتك 👋</p>
            <h1 className="text-xl font-bold">{studentName}</h1>
            <p className="text-xs opacity-80">{studentGrade}</p>
          </div>
          <div className="flex flex-col items-center rounded-2xl bg-primary-foreground/15 px-3 py-2">
            <Flame className="size-5 text-warning" /><span className="text-sm font-bold">{SAMPLE_STUDENT.streak}</span><span className="text-[10px] opacity-80">أيام</span>
          </div>
        </div>
        <div className="relative mt-5 rounded-2xl bg-primary-foreground/10 p-4">
          <div className="mb-2 flex justify-between text-sm"><span>تقدم اليوم</span><span className="font-bold">{pct}%</span></div>
          <Progress value={pct} className="bg-primary-foreground/20" />
          <p className="mt-2 text-xs opacity-80">أنجزت {done} من {tasks.length} مهام</p>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3">
        {[{ to: "/curriculum", label: "المناهج", icon: BookOpen }, { to: "/exams", label: "الاختبارات", icon: FileText }, { to: "/assistant", label: "المساعد", icon: Sparkles }].map(({ to, label, icon: I }) => (
          <Link key={to} to={to} className="card-surface flex flex-col items-center gap-2 p-4 transition-transform hover:-translate-y-0.5">
            <span className="grid size-11 place-items-center rounded-2xl bg-accent text-accent-foreground"><I className="size-5" /></span>
            <span className="text-sm font-medium">{label}</span>
          </Link>
        ))}
      </section>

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
