import { describe, expect, it } from "vitest";
import { studyInferenceHistory, studyInferenceSchema } from "@/lib/study-models";
import { makeStudyMessage } from "@/lib/study-threads";

describe("حماية سياق الإجابات الحقيقية", () => {
  it("يستبعد الرد التجريبي ولا يستبعد السؤال أو الإجابة الحقيقية", () => {
    expect(studyInferenceHistory([
      makeStudyMessage("assistant", "قالب", "demo"),
      makeStudyMessage("user", "حل 2س = 8"),
      makeStudyMessage("assistant", "س = 4", "general"),
    ])).toEqual([{ role: "user", text: "حل 2س = 8" }, { role: "assistant", text: "س = 4" }]);
  });
  it("يرفض كتاباً بمعرف غير صالح بدلاً من اعتباره مصدر منهج", () => {
    expect(studyInferenceSchema.safeParse({ context: {
      gradeId: "11111111-1111-4111-8111-111111111111",
      subjectId: "22222222-2222-4222-8222-222222222222",
      bookId: "invalid", modelId: "revision", year: "", unit: "", term: "all",
    }, messages: [{ role: "user", text: "لخص" }] }).success).toBe(false);
  });
});