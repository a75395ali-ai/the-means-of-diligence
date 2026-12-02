import { describe, expect, it } from "vitest";
import { extractQuizResult, quizPercent } from "@/lib/study-models";

describe("نتائج اختبارات المساعد", () => {
  it("يستخرج الدرجة ومواضيع المراجعة ويحذف العلامة من النص", () => {
    const out = extractQuizResult('النتيجة 4 من 5\n[[نتيجة {"score":4,"total":5,"review":["قانون نيوتن الثاني"]}]]');
    expect(out.text).toBe("النتيجة 4 من 5");
    expect(out.result).toEqual({ score: 4, total: 5, review: ["قانون نيوتن الثاني"], kind: "lesson" });
  });
  it("يرفض درجة أكبر من المجموع", () => {
    expect(extractQuizResult('[[نتيجة {"score":6,"total":5}]]').result).toBeNull();
  });
  it("يحسب نسبة النجاح", () => {
    expect(quizPercent({ score: 3, total: 4 })).toBe(75);
  });
});

describe("الذاكرة التعليمية", async () => {
  const { extractMemoryUpdate, mergeMemory } = await import("@/lib/study-models");
  it("يستخرج آخر نقطة والصعوبات ويحذف العلامة", () => {
    const out = extractMemoryUpdate('شرح\n[[ذاكرة {"topic":"الحركة","lastPoint":"الجزء 2","struggles":["السرعة"]}]]');
    expect(out.text).toBe("شرح");
    expect(out.memory).toEqual({ topic: "الحركة", lastPoint: "الجزء 2", struggles: ["السرعة"], mastered: [] });
  });
  it("يزيل الموضوع من الصعوبات عندما يتقنه الطالب", () => {
    expect(mergeMemory({ struggles: ["السرعة", "التسارع"], mastered: [] }, { topic: "الحركة", lastPoint: "", struggles: [], mastered: ["السرعة"] }))
      .toEqual({ struggles: ["التسارع"], mastered: ["السرعة"] });
  });
});
