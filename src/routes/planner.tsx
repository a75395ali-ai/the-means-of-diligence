import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Circle, Plus, Trash2, Clock, Sparkles, PenLine, CalendarDays, RotateCcw, Award } from "lucide-react";
import { PageHeader } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { PlannerAccess, usePlanner } from "@/components/app/planner-access";
import { dayNames, todayDate, settingsSchema, manualTaskSchema, subjectDifficulty, difficultyLabels, type Difficulty, type PlannerSettings } from "@/lib/planner-models";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { setGuestGrade } from "@/lib/guest-planner";

export const Route = createFileRoute("/planner")({
  head: () => ({ meta: [{ title: "جدولي الدراسي | وسيلة الاجتهاد" }, { name: "description", content: "جدول يدوي وذكي يناسب وقت المذاكرة وجدول المدرسة والاختبارات" }, { property: "og:title", content: "جدولي الدراسي | وسيلة الاجتهاد" }, { property: "og:description", content: "نظّم مهامك وتابع الإنجازات وأعد توزيع المتأخرات" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <PlannerAccess>{userId => <Planner userId={userId} />}</PlannerAccess>,
});
const field = "min-w-0 w-full rounded-md border border-input bg-background px-3 py-2 text-sm";
function Planner({ userId }: { userId: string | null }) {
  const { data, mutation } = usePlanner(userId);
  const client = useQueryClient();
  if (!userId && !data.gradeId) return <div className="space-y-5"><PageHeader title="جدولي الدراسي" subtitle="اختر صفك لتبدأ" /><GuestGrade grades={data.grades} onPick={async id => { setGuestGrade(id); await client.invalidateQueries({ queryKey: ["planner", "guest"] }); }} /></div>;
  return <PlannerBody userId={userId} data={data} mutation={mutation} />;
}
function GuestGrade({ grades, onPick }: { grades: { id: string; name_ar: string }[]; onPick: (id: string) => void }) {
  return <section className="card-surface space-y-3 p-4"><p className="text-sm text-muted-foreground">يُحفظ جدولك على هذا الجهاز فقط. <Link to="/auth" className="text-secondary underline">سجّل الدخول</Link> لحفظه في حسابك.</p><h2 className="font-bold">في أي صف أنت؟</h2><div className="grid gap-2 sm:grid-cols-3">{grades.map(g => <Button key={g.id} variant="outline" className="h-12" onClick={() => onPick(g.id)}>{g.name_ar}</Button>)}</div></section>;
}
type PlannerState = ReturnType<typeof usePlanner>;
function PlannerBody({ userId, data, mutation }: { userId: string | null; data: PlannerState["data"]; mutation: PlannerState["mutation"] }) {
  const [mode, setMode] = useState<"manual" | "smart">("manual"), [events, setEvents] = useState(false);
  const [settings, setSettings] = useState<PlannerSettings>(data.settings);
  const [title, setTitle] = useState(""), [subjectId, setSubjectId] = useState(data.subjects[0]?.id ?? "");
  const [date, setDate] = useState(todayDate()), [time, setTime] = useState("17:00"), [minutes, setMinutes] = useState(30);
  const [examSubject, setExamSubject] = useState(data.subjects[0]?.id ?? ""), [examDate, setExamDate] = useState(todayDate()), [topic, setTopic] = useState("");
  const attempted = useRef(false), busy = mutation.isPending;
  const active = data.tasks.filter(t => !t.is_completed);
  const overdue = active.filter(t => t.planner_mode === "smart" && (t.scheduled_date < todayDate() || t.scheduled_time === "00:00"));
  useEffect(() => {
    if (!attempted.current && overdue.length && settingsSchema.safeParse(data.settings).success && (data.settings.school.some(d => d.subjectIds.length) || data.settings.exams.length)) {
      attempted.current = true;
      mutation.mutate({ action: "generate", today: todayDate() });
    }
  }, [overdue.length, data.settings, mutation]);
  async function saveAndGenerate() {
    const parsed = settingsSchema.safeParse(settings);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "راجع أوقات المذاكرة"); return; }
    try { await mutation.mutateAsync({ action: "save", settings: parsed.data }); await mutation.mutateAsync({ action: "generate", today: todayDate() }); } catch { /* The mutation displays the error. */ }
  }
  const shown = active.filter(t => t.planner_mode === mode).sort((a,b) => `${a.scheduled_date}${a.scheduled_time}`.localeCompare(`${b.scheduled_date}${b.scheduled_time}`));
  return <div className="space-y-5">
    <PageHeader title="جدولي الدراسي" subtitle={new Date().toLocaleDateString("ar", { weekday: "long", day: "numeric", month: "long" })} action={<Button asChild variant="ghost" size="icon" title="إنجازاتي"><Link to="/progress" aria-label="إنجازاتي"><Award /></Link></Button>} />
    {!userId && <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">جدولك محفوظ على هذا الجهاز فقط. <Link to="/auth" className="text-secondary underline">سجّل الدخول</Link> لحفظه في حسابك.</p>}
    <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="نوع الجدول">
      <Button role="tab" aria-selected={mode === "manual"} variant={mode === "manual" ? "default" : "outline"} className="h-12" onClick={() => setMode("manual")}><PenLine />الجدول اليدوي</Button>
      <Button role="tab" aria-selected={mode === "smart"} variant={mode === "smart" ? "default" : "outline"} className="h-12" onClick={() => setMode("smart")}><Sparkles />الجدول الذكي</Button>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
      <p className="text-sm text-muted-foreground">{active.length} مهام قادمة · {data.tasks.filter(t => t.is_completed).length} منجزة</p>
      <Button variant={events ? "secondary" : "outline"} onClick={() => { setEvents(!events); if (!events) setMode("smart"); }} aria-expanded={events}><CalendarDays />الحياة اليومية والاختبارات</Button>
    </div>
    {mode === "manual" && <form className="grid gap-3" onSubmit={async e => { e.preventDefault(); const parsed = manualTaskSchema.safeParse({ title, subjectId, date, time, minutes }); if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "راجع بيانات المهمة"); return; } try { await mutation.mutateAsync({ action: "add", task: parsed.data }); setTitle(""); } catch { /* Displayed by mutation. */ } }}>
      <h2 className="font-bold">مهمة جديدة</h2>
      <label className="space-y-1 text-sm">المهمة<input required minLength={2} maxLength={200} className={field} value={title} onChange={e => setTitle(e.target.value)} placeholder="مراجعة الدرس أو حل التمارين" /></label>
      <div className="grid grid-cols-2 gap-3"><label className="space-y-1 text-sm">المادة<select className={field} value={subjectId} onChange={e => setSubjectId(e.target.value)}>{data.subjects.map(s => <option key={s.id} value={s.id}>{s.title_ar}</option>)}</select></label><label className="space-y-1 text-sm">التاريخ<input required type="date" className={field} value={date} onChange={e => setDate(e.target.value)} /></label></div>
      <div className="grid grid-cols-2 gap-3"><label className="space-y-1 text-sm">الوقت<input type="time" required className={field} value={time} onChange={e => setTime(e.target.value)} /></label><label className="space-y-1 text-sm">المدة بالدقائق<input type="number" required min={10} max={180} className={field} value={minutes} onChange={e => setMinutes(Number(e.target.value))} /></label></div>
      <Button disabled={busy || !subjectId} type="submit" className="justify-self-start"><Plus />إضافة المهمة</Button>
    </form>}
    {mode === "smart" && <section className="space-y-4">
      <h2 className="font-bold">جدول المدرسة</h2>
      <div className="space-y-3">{dayNames.map((name, day) => <fieldset key={day} className="border-b border-border pb-3"><legend className="mb-2 text-sm font-medium">{name}</legend><div className="flex flex-wrap gap-x-4 gap-y-2">{data.subjects.map(s => <label key={s.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-secondary" checked={settings.school.find(d => d.day === day)?.subjectIds.includes(s.id) ?? false} onChange={e => setSettings(prev => ({ ...prev, school: prev.school.map(d => d.day === day ? { ...d, subjectIds: e.target.checked ? [...d.subjectIds, s.id] : d.subjectIds.filter(id => id !== s.id) } : d) }))} />{s.title_ar}</label>)}</div></fieldset>)}</div>
      <h2 className="pt-2 font-bold">عدد المواد في اليوم</h2>
      <label className="block text-sm">كم مادة تريد مذاكرتها يومياً؟<select className={field} value={settings.subjectsPerDay} onChange={e => setSettings(p => ({ ...p, subjectsPerDay: Number(e.target.value) }))}>{[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n === 1 ? "مادة واحدة" : n === 2 ? "مادتان" : `${n} مواد`}</option>)}</select></label>
      <h2 className="pt-2 font-bold">صعوبة المواد</h2>
      <p className="text-xs text-muted-foreground">يُقسَّم وقت المذاكرة كاملاً على مواد اليوم: المادة الصعبة تأخذ وقتاً أطول، والسهلة وقتاً أقل.</p>
      <div className="grid gap-2 sm:grid-cols-2">{data.subjects.map(s => <label key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm"><span className="min-w-0 truncate">{s.title_ar}</span><select aria-label={`صعوبة ${s.title_ar}`} className="rounded-md border border-input bg-background px-2 py-1.5 text-sm" value={subjectDifficulty(settings, s.id, s.title_ar)} onChange={e => { const value = e.target.value as Difficulty; setSettings(p => ({ ...p, difficulty: { ...p.difficulty, [s.id]: value } })); }}>{(Object.keys(difficultyLabels) as Difficulty[]).map(d => <option key={d} value={d}>{difficultyLabels[d]}</option>)}</select></label>)}</div>
      <h2 className="pt-2 font-bold">وقت المذاكرة المتاح</h2>
      <div className="space-y-2">{settings.availability.map(d => <div key={d.day} className="grid grid-cols-[minmax(85px,1fr)_1fr_1fr] items-end gap-2"><label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-secondary" checked={d.enabled} onChange={e => setSettings(p => ({ ...p, availability: p.availability.map(a => a.day === d.day ? { ...a, enabled: e.target.checked } : a) }))} />{dayNames[d.day]}</label>{(["start", "end"] as const).map(key => <label key={key} className="text-xs text-muted-foreground">{key === "start" ? "من" : "إلى"}<input aria-label={`${dayNames[d.day]} ${key === "start" ? "بداية المذاكرة" : "نهاية المذاكرة"}`} type="time" disabled={!d.enabled} className={field} value={d[key]} onChange={e => setSettings(p => ({ ...p, availability: p.availability.map(a => a.day === d.day ? { ...a, [key]: e.target.value } : a) }))} /></label>)}</div>)}</div>
      {events && <section className="space-y-3 border-y border-border py-4"><h2 className="font-bold">مواعيد اختباراتي</h2><div className="grid grid-cols-2 gap-3"><label className="text-sm">مادة الاختبار<select className={field} value={examSubject} onChange={e => setExamSubject(e.target.value)}>{data.subjects.map(s => <option key={s.id} value={s.id}>{s.title_ar}</option>)}</select></label><label className="text-sm">موعد الاختبار<input type="date" min={todayDate()} className={field} value={examDate} onChange={e => setExamDate(e.target.value)} /></label></div><label className="block text-sm">الدروس المطلوبة<input className={field} maxLength={200} value={topic} onChange={e => setTopic(e.target.value)} /></label><Button variant="outline" disabled={!examSubject || !examDate || settings.exams.length >= 30} onClick={() => { setSettings(p => ({ ...p, exams: [...p.exams, { id: crypto.randomUUID(), subjectId: examSubject, date: examDate, topic }] })); setTopic(""); }}><Plus />إضافة موعد اختبار</Button><ul className="divide-y divide-border">{settings.exams.map(exam => <li key={exam.id} className="flex items-center justify-between gap-2 py-2 text-sm"><span>{data.subjects.find(s => s.id === exam.subjectId)?.title_ar} · {exam.date} {exam.topic}</span><Button variant="ghost" size="icon" title="حذف موعد الاختبار" aria-label="حذف موعد الاختبار" onClick={() => setSettings(p => ({ ...p, exams: p.exams.filter(e => e.id !== exam.id) }))}><Trash2 /></Button></li>)}</ul></section>}
      <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={saveAndGenerate}><Sparkles />{busy ? "جارٍ تجهيز الجدول…" : "حفظ وإنشاء الجدول"}</Button><Button variant="outline" disabled={busy} onClick={() => mutation.mutate({ action: "generate", today: todayDate() })}><RotateCcw />إعادة توزيع المهام</Button></div>
    </section>}
    {overdue.length > 0 && <p role="status" className="border-r-4 border-warning bg-warning/10 p-3 text-sm">{overdue.length} مهام متأخرة أو تحتاج وقتاً إضافياً</p>}
    <section className="space-y-3 border-t border-border pt-5"><h2 className="font-bold">المهام القادمة</h2>{!shown.length && <p className="py-6 text-center text-sm text-muted-foreground">لا توجد مهام في هذا الجدول</p>}<ol className="space-y-3">{shown.map(t => <li key={t.id} className="flex items-center gap-3 rounded-md border border-border bg-card p-3"><Button disabled={busy} variant="ghost" size="icon" title="إنجاز المهمة" aria-label={`إنجاز ${t.title_ar}`} onClick={() => mutation.mutate({ action: "complete", id: t.id, completed: true })}><Circle className="text-secondary" /></Button><div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{t.title_ar}</p><p className="mt-1 text-xs text-muted-foreground">{data.subjects.find(s => s.id === t.subject_id)?.title_ar} · {t.scheduled_date}</p><p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3" />{t.scheduled_time === "00:00" ? "بانتظار وقت متاح" : t.scheduled_time} · {t.estimated_minutes} دقيقة</p></div><Button disabled={busy} variant="ghost" size="icon" title="حذف المهمة" aria-label={`حذف ${t.title_ar}`} onClick={() => { if (window.confirm("هل تريد حذف هذه المهمة؟")) mutation.mutate({ action: "delete", id: t.id }); }}><Trash2 className="text-muted-foreground" /></Button></li>)}</ol></section>
  </div>;
}
