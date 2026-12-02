import { describe, expect, it } from "vitest";
import { demoStudyResponse, selectStudyMaterials, STUDY_MODELS, studySourceSchema } from "@/lib/study-models";

const gradeId = "11111111-1111-4111-8111-111111111111";
const subjectId = "22222222-2222-4222-8222-222222222222";
const otherGrade = "33333333-3333-4333-8333-333333333333";
const context = { gradeId, subjectId, modelId: "revision" as const, topic: "", difficulty: "beginner" as const };
const subjects = [{ id: subjectId, grade_id: gradeId }];
const materials = [
  { id: "book-1", grade_id: gradeId, subject_id: subjectId },
  { id: "book-2", grade_id: otherGrade, subject_id: subjectId },
];

describe("المساعد الدراسي: نطاق المحتوى", () => {
  it("يعيد كتب الصف والمادة المحددين فقط", () => {
    expect(selectStudyMaterials(context, subjects, materials).map((book) => book.id)).toEqual(["book-1"]);
  });
  it("يرفض مادة لا تنتمي إلى الصف المختار", () => {
    expect(selectStudyMaterials({ ...context, gradeId: otherGrade }, subjects, materials)).toEqual([]);
  });
  it("لا يقدم اقتباس منهج دون نص ومعرف كتاب", () => {
    expect(studySourceSchema.safeParse({ kind: "curriculum", materialId: gradeId, excerpt: "" }).success).toBe(false);
  });
  it("لا يصنف تدريباً مولداً بوصفه نموذجاً رسمياً دون معرف النموذج", () => {
    expect(studySourceSchema.safeParse({ kind: "official-exam" }).success).toBe(false);
    expect(studySourceSchema.safeParse({ kind: "generated-practice" }).success).toBe(true);
  });
});

describe("حدود المرحلة التجريبية", () => {
  it("يوفر خمسة أنماط مستقلة", () => {
    expect(new Set(STUDY_MODELS.map((model) => model.id)).size).toBe(5);
    expect(new Set(STUDY_MODELS.map((model) => model.instructions)).size).toBe(5);
  });
  it("لا ينسب الرد التجريبي إلى محتوى الكتاب حتى عند تحديد كتاب", () => {
    expect(demoStudyResponse("revision", true).source.kind).toBe("demo");
  });
  it("لا يصحح الرد التجريبي اختباراً رسمياً", () => {
    expect(demoStudyResponse("exam-practice", true).canGradeOfficialExam).toBe(false);
  });
  it("لا يعدل جدول الطالب تلقائياً", () => {
    expect(demoStudyResponse("study-planning", true).canModifySchedule).toBe(false);
  });
});
import { stripLatex } from "@/lib/study-models";
describe("stripLatex", () => {
  it("يحوّل أوامر LaTeX إلى معادلة عربية نصية", () => {
    expect(stripLatex("\\[\n\\text{ع} = 10 \\; \\text{م/ث} + (2 \\; \\text{م/ث}^2) \\times 5\n\\]"))
      .toBe("\nع = 10 م/ث + (2 م/ث²) × 5\n");
  });
  it("يحوّل الكسور ويترك علامات الحفظ كما هي", () => {
    expect(stripLatex("\\frac{ف}{ز} [[ذاكرة {\"topic\":\"س\"}]]")).toBe("(ف)/(ز) [[ذاكرة {\"topic\":\"س\"}]]");
  });
});
