import { describe, expect, it } from "vitest";
import { studyInferenceHistory, studyInferenceSchema } from "@/lib/study-models";
import { makeStudyMessage } from "@/lib/study-threads";

describe("حماية سياق الإجابات الحقيقية", () => {
  it("يحافظ على خطوات الرياضيات العربية والرموز الأصلية في سجل السؤال التالي", () => {
    const solution = "نقسم الطرفين على ٢: \\(2x = 8\\) ثم \\(x = 4\\). إذن قيمة المجهول س هي ٤.";
    expect(studyInferenceHistory([
      makeStudyMessage("user", "حل المعادلة 2x = 8 بالعربية"),
      makeStudyMessage("assistant", solution, "general"),
      makeStudyMessage("user", "لماذا قسمت على ٢؟"),
    ])).toEqual([
      { role: "user", text: "حل المعادلة 2x = 8 بالعربية" },
      { role: "assistant", text: solution },
      { role: "user", text: "لماذا قسمت على ٢؟" },
    ]);
  });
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
describe("البحث في صفحات المنهج", () => {
  it("يستخرج كلمات السؤال المفيدة ويحذف أداة التعريف وكلمات السؤال", async () => {
    const { curriculumSearchTerms } = await import("@/lib/study-models");
    expect(curriculumSearchTerms("ما هي الضمائر المنفصلة؟")).toEqual(["ضمائر", "منفصله"]);
  });
  it("يحفظ مراجع صفحات الكتاب مع إجابة المنهج ويضمها لسياق المحادثة", () => {
    const answer = makeStudyMessage("assistant", "الضمير اسم مبني", "curriculum", [
      { bookId: "11111111-1111-4111-8111-111111111111", bookTitle: "النحو والصرف", page: 30 },
    ]);
    expect(answer.metadata.citations?.[0]?.page).toBe(30);
    expect(studyInferenceHistory([answer])).toEqual([{ role: "assistant", text: "الضمير اسم مبني" }]);
  });
});
