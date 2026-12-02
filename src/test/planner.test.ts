import { describe, it, expect } from "vitest";
import { defaultSettings, placeSchedule, settingsSchema, manualTaskSchema, toMinutes, type Candidate } from "@/lib/planner-models";
const subjectId = "11111111-1111-4111-8111-111111111111";
function task(id: string, extra: Partial<Candidate> = {}): Candidate { return { id, subjectId, title: id, minutes: 30, earliest: "2026-12-06", ...extra }; }
describe("قواعد جدول الطالب", () => {
  it("يحفظ التاريخ والوقت والمدة المحددة في الجدول اليدوي", () => {
    expect(manualTaskSchema.parse({ title: "حل الرياضيات", subjectId, date: "2026-12-06", time: "18:30", minutes: 45 })).toMatchObject({ date: "2026-12-06", time: "18:30", minutes: 45 });
  });
  it("لا يضع المهام خارج وقت المذاكرة أو فوق مهمة يدوية", () => {
    const settings = defaultSettings();
    settings.availability = settings.availability.map(d => ({ ...d, start: "17:00", end: "18:00", enabled: d.day === 0 }));
    const result = placeSchedule([task("رياضيات"), task("فيزياء")], settings, "2026-12-06", [{ date: "2026-12-06", time: "17:00", minutes: 30 }]);
    expect(result.placed[0]?.time).toBe("17:00");
    expect(result.placed[0]?.date).toBe("2026-12-13");
    expect(result.pending).toHaveLength(1);
  });
  it("ينقل المتأخرات للمستقبل دون حذف المهمة أو تغيير مدتها", () => {
    const result = placeSchedule([task("متأخرة", { existingId: "old", earliest: "2026-12-01", minutes: 45 })], defaultSettings(), "2026-12-06", []);
    expect(result.placed[0]).toMatchObject({ existingId: "old", date: "2026-12-06", minutes: 45 });
  });
  it("يحجز مراجعة الاختبار قبل موعده ويحافظ على مراجعة المواد الأخرى", () => {
    const settings = defaultSettings();
    const result = placeSchedule([task("اختبار", { deadline: "2026-12-07" }), task("مادة أخرى")], settings, "2026-12-06", []);
    expect(result.placed.find(t => t.id === "اختبار")?.date).toBe("2026-12-06");
    expect(result.placed.find(t => t.id === "مادة أخرى")?.date).toBe("2026-12-06");
    const times = result.placed.map(t => toMinutes(t.time));
    expect(Math.abs((times[0] ?? 0) - (times[1] ?? 0))).toBeGreaterThanOrEqual(40);
  });
  it("يبقي المهام التي لا يتسع لها الوقت معلقة ولا يذاكر الاختبار بعد موعده", () => {
    const settings = defaultSettings(); settings.availability.forEach(d => { d.enabled = false; });
    const candidates = [task("1"), task("2", { deadline: "2026-12-06" })];
    const result = placeSchedule(candidates, settings, "2026-12-06", []);
    expect(result.placed).toHaveLength(0); expect(result.pending.map(t => t.id)).toEqual(["1", "2"]);
  });
  it("يرفض وقت نهاية المذاكرة السابق لبدايتها", () => {
    const settings = defaultSettings(); const first = settings.availability[0]; if (!first) throw new Error("missing day"); first.end = "16:00";
    expect(settingsSchema.safeParse(settings).success).toBe(false);
  });
});
import { allocateDailyMinutes, defaultDifficulty } from "@/lib/planner-models";
describe("تقسيم وقت المذاكرة حسب الصعوبة", () => {
  it("يقسم الوقت كاملاً: الصعبة أطول من السهلة مع استراحات بينها", () => {
    const minutes = allocateDailyMinutes(180, [3, 2, 1]);
    expect(minutes.reduce((a, b) => a + b, 0) + 2 * 10).toBe(180);
    expect(minutes[0]).toBeGreaterThan(minutes[1] ?? 0);
    expect(minutes[1]).toBeGreaterThan(minutes[2] ?? 0);
  });
  it("يعتبر الرياضيات والفيزياء صعبة والتربية الإسلامية سهلة افتراضياً", () => {
    expect(defaultDifficulty("الفيزياء")).toBe("hard");
    expect(defaultDifficulty("التربية الإسلامية")).toBe("easy");
  });
});
