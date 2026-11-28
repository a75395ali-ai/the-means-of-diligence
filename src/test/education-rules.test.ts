import { describe, expect, it } from "vitest";
import { canTakeExam, normalizeBookText, scoreExam } from "@/lib/education-rules";

describe("تنظيم الصفوف", () => {
  it("يتيح اختبارات الثالث الثانوي", () => expect(canTakeExam("secondary-3")).toBe(true));
  it("يبقي الأول الثانوي للمناهج فقط", () => expect(canTakeExam("secondary-1")).toBe(false));
  it("يبقي الثاني الثانوي للمناهج فقط", () => expect(canTakeExam("secondary-2")).toBe(false));
});
describe("تصحيح الاختبار", () => {
  const questions = [ { id: "1", correct_answer: "ب", points: 2, explanation: null, model_solution: null }, { id: "2", correct_answer: "صح", points: 3, explanation: null, model_solution: null } ];
  it("يعطي نقاط الإجابة الصحيحة فقط", () => {
    const result = scoreExam(questions, { "1": "ب", "2": "خطأ" });
    expect(result.score).toBe(2); expect(result.maxScore).toBe(5); expect(result.percentage).toBe(40);
    expect(result.corrections[1]?.correctAnswer).toBe("صح");
  });
  it("لا يحتسب الأسئلة التي لم تُجب", () => expect(scoreExam(questions, {}).score).toBe(0));
});
it("يدعم البحث العربي مع التشكيل", () => expect(normalizeBookText("إِيمَان")).toBe(normalizeBookText("ايمان")));