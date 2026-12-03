import { z } from "zod";
import { addDays, format, parseISO } from "date-fns";

export const dayNames = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => !Number.isNaN(parseISO(v).getTime()), "التاريخ غير صحيح");
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const toTime = (minutes: number) => `${Math.floor(minutes / 60).toString().padStart(2, "0")}:${(minutes % 60).toString().padStart(2, "0")}`;
export const todayDate = () => format(new Date(), "yyyy-MM-dd");
export const settingsSchema = z.object({
  school: z.array(z.object({ day: z.number().int().min(0).max(6), subjectIds: z.array(z.uuid()).max(15) })).length(7),
  availability: z.array(z.object({ day: z.number().int().min(0).max(6), enabled: z.boolean(), start: timeSchema, end: timeSchema })).length(7),
  exams: z.array(z.object({ id: z.uuid(), subjectId: z.uuid(), date: dateSchema, topic: z.string().trim().max(200) })).max(30),
  // Optional so settings saved before this feature still parse.
  subjectsPerDay: z.number().int().min(1).max(6).default(3),
  difficulty: z.record(z.uuid(), z.enum(["hard", "medium", "easy"])).default({}),
}).superRefine((s, ctx) => {
  for (const key of ["school", "availability"] as const) if (new Set(s[key].map(d => d.day)).size !== 7) ctx.addIssue({ code: "custom", message: "حدد أيام الأسبوع دون تكرار", path: [key] });
  s.availability.forEach((d, i) => { if (d.enabled && toMinutes(d.end) - toMinutes(d.start) < 30) ctx.addIssue({ code: "custom", message: "وقت المذاكرة يجب ألا يقل عن 30 دقيقة وينتهي بعد البداية", path: ["availability", i] }); });
});
export type PlannerSettings = z.infer<typeof settingsSchema>;
export type Difficulty = "hard" | "medium" | "easy";
export const difficultyLabels: Record<Difficulty, string> = { hard: "صعبة", medium: "متوسطة", easy: "سهلة" };
export const difficultyWeight: Record<Difficulty, number> = { hard: 3, medium: 2, easy: 1 };
/** Default difficulty from the subject name: problem-solving sciences need the most time. */
export function defaultDifficulty(title: string): Difficulty {
  if (/رياضيات|فيزياء|كيمياء/.test(title)) return "hard";
  if (/أحياء|إنجليزية|العربية/.test(title)) return "medium";
  return "easy";
}
export const subjectDifficulty = (settings: PlannerSettings, id: string, title: string): Difficulty => settings.difficulty[id] ?? defaultDifficulty(title);
export const BREAK_MINUTES = 10;
/** Splits the whole study window between subjects in proportion to difficulty, leaving breaks between sessions. */
export function allocateDailyMinutes(windowMinutes: number, weights: number[]): number[] {
  if (!weights.length) return [];
  const usable = windowMinutes - BREAK_MINUTES * (weights.length - 1);
  if (usable < 10 * weights.length) return [];
  const total = weights.reduce((a, b) => a + b, 0);
  const minutes = weights.map(w => Math.max(10, Math.floor((usable * w) / total / 5) * 5));
  let left = usable - minutes.reduce((a, b) => a + b, 0);
  // Give leftover 5-minute steps to the hardest subjects first so the window is used fully.
  const order = weights.map((w, i) => [w, i] as const).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
  for (let k = 0; left >= 5; k++) { const i = order[k % order.length] ?? 0; minutes[i] = (minutes[i] ?? 0) + 5; left -= 5; }
  return minutes;
}
export function defaultSettings(): PlannerSettings {
  return { school: dayNames.map((_, day) => ({ day, subjectIds: [] })), availability: dayNames.map((_, day) => ({ day, enabled: day !== 5, start: "17:00", end: "19:00" })), exams: [], subjectsPerDay: 3, difficulty: {} };
}
export const manualTaskSchema = z.object({ title: z.string().trim().min(2).max(200), subjectId: z.uuid(), date: dateSchema, time: timeSchema, minutes: z.number().int().min(10).max(180) }).refine(t => toMinutes(t.time) + t.minutes <= 1440, "المهمة تتجاوز نهاية اليوم");
export type Candidate = { id: string; existingId?: string; title: string; subjectId: string; minutes: number; earliest: string; deadline?: string };
export type Reservation = { date: string; time: string; minutes: number };
export type Scheduled = Candidate & { date: string; time: string };

// Time placement is deterministic: AI may prioritize but cannot expand the student's availability.
export function placeSchedule(candidates: Candidate[], settings: PlannerSettings, start: string, reserved: Reservation[]) {
  const slots = reserved.map(r => ({ date: r.date, start: toMinutes(r.time), end: toMinutes(r.time) + r.minutes }));
  const placed: Scheduled[] = [], pending: Candidate[] = [];
  const ordered = [...candidates].sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
  // Reserve one short session for non-exam subjects per available day before intensive revision.
  const ordinary = ordered.filter(c => !c.deadline), exam = ordered.filter(c => c.deadline);
  const queue: Candidate[] = [];
  const days = Array.from({ length: 14 }, (_, i) => format(addDays(parseISO(start), i), "yyyy-MM-dd"));
  for (const date of days) {
    const index = ordinary.findIndex(c => c.earliest <= date);
    if (index >= 0) { const item = ordinary.splice(index, 1)[0]; if (item) queue.push(item); }
  }
  queue.push(...exam, ...ordinary);
  for (const c of queue) {
    let found = false;
    for (const date of days) {
      if (date < c.earliest || (c.deadline && date >= c.deadline)) continue;
      const available = settings.availability.find(d => d.day === parseISO(date).getDay());
      if (!available?.enabled) continue;
      const end = toMinutes(available.end);
      for (let minute = toMinutes(available.start); minute + c.minutes <= end; minute += 5) {
        if (slots.some(s => s.date === date && minute < s.end + 10 && minute + c.minutes + 10 > s.start)) continue;
        placed.push({ ...c, date, time: toTime(minute) }); slots.push({ date, start: minute, end: minute + c.minutes }); found = true; break;
      }
      if (found) break;
    }
    if (!found) pending.push(c);
  }
  return { placed, pending };
}

export type PlannerTask = { id: string; title_ar: string; subject_id: string | null; scheduled_date: string; scheduled_time: string; estimated_minutes: number; is_completed: boolean; planner_mode: string };
export type CatalogSubject = { id: string; title_ar: string };
// Shared by the signed-in server planner and the on-device guest planner so both fill days the same way.
export function buildCandidates(settings: PlannerSettings, catalog: CatalogSubject[], tasks: PlannerTask[], today: string, newId: () => string): Candidate[] {
  const valid = new Set(catalog.map(s => s.id));
  const candidates: Candidate[] = tasks.filter(t => t.planner_mode === "smart" && !t.is_completed && t.subject_id && valid.has(t.subject_id)).map(t => ({ id: t.id, existingId: t.id, title: t.title_ar, subjectId: t.subject_id ?? "", minutes: t.estimated_minutes, earliest: t.scheduled_date > today ? t.scheduled_date : today }));
  const upcoming = settings.exams.filter(e => e.date >= today).sort((a,b) => a.date.localeCompare(b.date));
  for (const c of candidates) { const exam = upcoming.find(e => e.subjectId === c.subjectId && c.earliest < e.date); if (exam) c.deadline = exam.date; }
  const weekSubjects = [...new Set(settings.school.flatMap(d => d.subjectIds))];
  const manualTasks = tasks.filter(t => t.planner_mode !== "smart" || t.is_completed);
  for (let i = 0; i < 7; i++) {
    const date = format(addDays(parseISO(today), i), "yyyy-MM-dd");
    const weekday = parseISO(date).getDay();
    const available = settings.availability.find(d => d.day === weekday);
    if (!available?.enabled) continue;
    const examsAhead = upcoming.filter(e => e.date > date && e.date <= format(addDays(parseISO(date), 14), "yyyy-MM-dd"));
    const todays = settings.school.find(d => d.day === weekday)?.subjectIds ?? [];
    const rotated = weekSubjects.length ? [...weekSubjects.slice(i % weekSubjects.length), ...weekSubjects.slice(0, i % weekSubjects.length)] : [];
    const chosen = [...new Set([...examsAhead.map(e => e.subjectId), ...todays, ...rotated])].slice(0, settings.subjectsPerDay);
    if (!chosen.length) continue;
    const reserved = manualTasks.filter(t => t.scheduled_date === date).reduce((sum, t) => sum + t.estimated_minutes + 10, 0);
    const windowMinutes = toMinutes(available.end) - toMinutes(available.start) - reserved;
    const weights = chosen.map(id => {
      const base = difficultyWeight[subjectDifficulty(settings, id, catalog.find(s => s.id === id)?.title_ar ?? "")];
      return examsAhead.some(e => e.subjectId === id) ? base + 1 : base;
    });
    const minutes = allocateDailyMinutes(windowMinutes, weights);
    chosen.forEach((id, index) => {
      const length = minutes[index];
      if (!length) return;
      const exam = examsAhead.find(e => e.subjectId === id);
      const name = catalog.find(s => s.id === id)?.title_ar ?? "المادة";
      const title = exam ? `مراجعة اختبار ${name} ${exam.topic} — ${date}`.replace(/\s+/g, " ") : `مراجعة ${name} — ${date}`;
      if (tasks.some(t => t.title_ar === title) || candidates.some(c => c.title === title)) return;
      candidates.push({ id: newId(), title, subjectId: id, minutes: length, earliest: date, ...(exam ? { deadline: exam.date } : {}) });
    });
  }
  return candidates;
}
