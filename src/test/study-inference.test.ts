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

describe("توثيق الاقتباسات", () => {
  const sources = [
    { bookId: "11111111-1111-4111-8111-111111111111", bookTitle: "الفيزياء", page: 30 },
    { bookId: "11111111-1111-4111-8111-111111111111", bookTitle: "الفيزياء", page: 44 },
    { bookId: "11111111-1111-4111-8111-111111111111", bookTitle: "الفيزياء", page: 71 },
  ];
  it("يعرض الصفحات التي استشهد بها الرد فقط ويعيد ترقيمها", async () => {
    const { groundCitations } = await import("@/lib/study-models");
    const out = groundCitations("القوة تساوي الكتلة في التسارع (المصدر ٣). الوحدة نيوتن (المصدر 2).", sources);
    expect(out.citations.map((c) => c.page)).toEqual([44, 71]);
    expect(out.text).toBe("القوة تساوي الكتلة في التسارع (المصدر 2). الوحدة نيوتن (المصدر 1).");
  });
  it("يحذف مصدراً لم يُسترجع ورقم صفحة مختلقاً وقائمة مراجع كتبها النموذج", async () => {
    const { groundCitations } = await import("@/lib/study-models");
    const out = groundCitations("التعريف وارد (المصدر 7) في صفحة 99.\n\nالمراجع من الكتاب:\n- المصدر 7: كتاب وهمي صفحة 99\n\nما رأيك؟", sources);
    expect(out.citations).toEqual([]);
    expect(out.text).not.toMatch(/99|المصدر|وهمي/);
    expect(out.text).toContain("ما رأيك؟");
  });
  it("يبقي رقم الصفحة الذي كتبه الطالب أو صفحة المصدر المستشهد به", async () => {
    const { groundCitations, numbersIn } = await import("@/lib/study-models");
    const out = groundCitations("تمرين صفحة ٥٢ يشبه ما في صفحة 30 (المصدر 1).", sources, numbersIn("حل تمرين صفحة 52"));
    expect(out.text).toBe("تمرين صفحة ٥٢ يشبه ما في صفحة 30 (المصدر 1).");
    expect(out.citations.map((c) => c.page)).toEqual([30]);
  });
});
