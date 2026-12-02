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
