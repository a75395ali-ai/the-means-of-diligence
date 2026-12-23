import { describe, expect, it } from "vitest";
import { QUIZ_SIZES, choiceQuestionSchema, essayCountFor, gradeChoiceQuiz, parseQuizItems } from "@/lib/study-models";

const question = (q: string, answer: number, topic = "") => ({ q, options: ["أ", "ب", "ج", "د"], answer, why: "تعليل", topic });

describe("اختبار الأتمتة التفاعلي", () => {
  it("يقدم من 20 إلى 50 سؤالاً", () => {
    expect(Math.min(...QUIZ_SIZES)).toBe(20);
    expect(Math.max(...QUIZ_SIZES)).toBe(50);
  });
  it("يتبعه نشاط مقالي من 5 إلى 10 أسئلة", () => {
    expect(QUIZ_SIZES.map(essayCountFor)).toEqual([5, 7, 9, 10]);
  });
  it("يحسب الدرجة والنسبة ويعد السؤال المتروك خطأ", () => {
    const questions = [question("س1", 0), question("س2", 1, "السرعة"), question("س3", 2, "التسارع"), question("س4", 3)];
    const result = gradeChoiceQuiz(questions, [0, 3, undefined, 3]);
    expect(result).toMatchObject({ score: 2, total: 4, percent: 50, passed: true, review: ["السرعة", "التسارع"] });
    expect(gradeChoiceQuiz(questions, [0]).passed).toBe(false);
  });
  it("يسجل اختيار كل سؤال في الاختبار الكامل ويحسبه دون التقريب إلى عدد آخر", () => {
    const questions = Array.from({ length: 50 }, (_, i) => question(`س${i + 1}`, i % 4));
    const answers = questions.map((item, i) => i < 38 ? item.answer : (item.answer + 1) % 4);
    expect(gradeChoiceQuiz(questions, answers)).toMatchObject({ score: 38, total: 50, percent: 76, passed: true });
  });
  it("يرفض الأسئلة الناقصة والمكررة من رد النموذج", () => {
    const raw = `نص زائد ${JSON.stringify({ questions: [
      question("ما وحدة القوة؟", 1),
      question("ما وحدة القوة ؟", 2),
      { q: "سؤال بثلاثة خيارات", options: ["أ", "ب", "ج"], answer: 0, why: "x" },
      { ...question("إجابة خارج المدى", 0), answer: 4 },
      { ...question("خياران متطابقان", 0), options: ["أ", "أ", "ج", "د"] },
      question("سؤال سبق طرحه", 0),
    ] })}`;
    expect(parseQuizItems(raw, choiceQuestionSchema, ["سؤال سبق طرحه"]).map((item) => item.q)).toEqual(["ما وحدة القوة؟"]);
    expect(parseQuizItems("ليس JSON", choiceQuestionSchema)).toEqual([]);
  });
});
