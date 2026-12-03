import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { buildCandidates, defaultSettings, placeSchedule, settingsSchema, type PlannerTask } from "./planner-models";
import type { PlannerAction } from "./planner.functions";

// Visitors keep their planner on this device only; signing in uses the account planner instead.
const KEY = "wasila-guest-planner-v1";
const taskSchema = z.object({ id: z.string(), title_ar: z.string(), subject_id: z.string().nullable(), scheduled_date: z.string(), scheduled_time: z.string(), estimated_minutes: z.number(), is_completed: z.boolean(), completed_at: z.string().nullable(), planner_mode: z.string() });
const stateSchema = z.object({ gradeId: z.string().nullable().default(null), settings: z.unknown(), tasks: z.array(taskSchema).default([]) });
type GuestTask = z.infer<typeof taskSchema>;
type GuestState = { gradeId: string | null; settings: unknown; tasks: GuestTask[] };

function load(): GuestState {
  try { const parsed = stateSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "{}")); if (parsed.success) return parsed.data as GuestState; } catch { /* Start fresh on unreadable storage. */ }
  return { gradeId: null, settings: null, tasks: [] };
}
const save = (state: GuestState) => localStorage.setItem(KEY, JSON.stringify(state));

export async function readGuestPlanner() {
  const state = load();
  const [grades, subjects] = await Promise.all([
    supabase.from("grades").select("id,name_ar").order("sort_order"),
    state.gradeId ? supabase.from("subjects").select("id,title_ar").eq("grade_id", state.gradeId).order("sort_order") : Promise.resolve({ data: [], error: null }),
  ]);
  if (grades.error || subjects.error) throw new Error("تعذر تحميل المواد. تحقق من الاتصال.");
  const parsed = settingsSchema.safeParse(state.settings);
  return { tasks: state.tasks, settings: parsed.success ? parsed.data : defaultSettings(), revision: 0, subjects: subjects.data ?? [], grades: grades.data ?? [], gradeId: state.gradeId };
}

export function setGuestGrade(gradeId: string) {
  save({ gradeId, settings: null, tasks: [] });
}

export async function changeGuestPlanner(data: PlannerAction) {
  const state = load();
  if (data.action === "complete" || data.action === "delete") {
    state.tasks = data.action === "delete" ? state.tasks.filter(t => t.id !== data.id) : state.tasks.map(t => t.id === data.id ? { ...t, is_completed: data.completed, completed_at: data.completed ? new Date().toISOString() : null } : t);
    save(state); return { message: data.action === "delete" ? "حُذفت المهمة" : "حُفظت حالة المهمة", pending: 0 };
  }
  if (!state.gradeId) throw new Error("اختر صفك الدراسي أولاً.");
  const { data: catalog, error } = await supabase.from("subjects").select("id,title_ar").eq("grade_id", state.gradeId);
  if (error) throw new Error("تعذر تحميل المواد. تحقق من الاتصال.");
  const valid = new Set((catalog ?? []).map(s => s.id));
  if (data.action === "save") { state.settings = data.settings; save(state); return { message: "حُفظ جدول المدرسة وأوقات المذاكرة والاختبارات", pending: 0 }; }
  if (data.action === "add") {
    if (!valid.has(data.task.subjectId)) throw new Error("المادة لا تنتمي إلى صفك.");
    state.tasks.push({ id: crypto.randomUUID(), title_ar: data.task.title, subject_id: data.task.subjectId, scheduled_date: data.task.date, scheduled_time: data.task.time, estimated_minutes: data.task.minutes, is_completed: false, completed_at: null, planner_mode: "manual" });
    save(state); return { message: "أُضيفت المهمة", pending: 0 };
  }
  const settings = settingsSchema.parse(state.settings ?? defaultSettings());
  if (!settings.availability.some(d => d.enabled)) throw new Error("حدد وقتاً متاحاً للمذاكرة أولاً.");
  const tasks: PlannerTask[] = state.tasks;
  const candidates = buildCandidates(settings, catalog ?? [], tasks, data.today, () => crypto.randomUUID());
  if (!candidates.length) throw new Error("أضف مواد جدول المدرسة أو مواعيد الاختبارات أولاً.");
  const reservations = tasks.filter(t => t.planner_mode !== "smart" || t.is_completed).map(t => ({ date: t.scheduled_date, time: t.scheduled_time, minutes: t.estimated_minutes }));
  const result = placeSchedule(candidates, settings, data.today, reservations);
  const rows = [...result.placed, ...result.pending.filter(c => !c.existingId).map(c => ({ ...c, date: data.today, time: "00:00" }))];
  const kept = state.tasks.filter(t => !(t.planner_mode === "smart" && !t.is_completed && rows.some(r => r.existingId === t.id)));
  state.tasks = [...kept, ...rows.map(r => ({ id: r.existingId ?? r.id, title_ar: r.title, subject_id: r.subjectId, scheduled_date: r.date, scheduled_time: r.time, estimated_minutes: r.minutes, is_completed: false, completed_at: null, planner_mode: "smart" }))];
  save(state);
  return { message: result.pending.length ? `أُعيد توزيع الجدول؛ ${result.pending.length} مهام تحتاج وقتاً إضافياً` : "جُهّز جدولك حسب وقت المذاكرة والاختبارات", pending: result.pending.length };
}
