import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const { generate } = vi.hoisted(() => ({ generate: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => generate }));
vi.mock("@/lib/study-quiz.functions", () => ({ generateQuizBatch: vi.fn() }));
vi.mock("@/lib/quiz-results", () => ({ saveQuizResult: vi.fn().mockResolvedValue(false) }));
import { AutomationQuiz } from "@/components/app/automation-quiz";

beforeEach(() => { vi.useFakeTimers(); generate.mockReset(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

it("يحفظ الأسئلة والإجابات عند فشل دفعة ثم يستأنف دون إظهار التعليل قبل النتيجة", async () => {
  const choices = Array.from({ length: 10 }, (_, i) => ({ q: `سؤال ${i + 1}`, options: ["الأول", "الثاني", "الثالث", "الرابع"], answer: 0, why: "تعليل مخفي", topic: "قوة" }));
  generate.mockResolvedValueOnce({ choices, source: "general" });
  generate.mockResolvedValue({ error: "حد الاستخدام مؤقت", rateLimited: true });
  render(<AutomationQuiz context={{ gradeId: "11111111-1111-4111-8111-111111111111", subjectId: "22222222-2222-4222-8222-222222222222", modelId: "revision", difficulty: "beginner", topic: "قوانين نيوتن", unit: "" }} topic="قوانين نيوتن" onClose={() => {}} onChatQuiz={() => {}} />);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "ابدأ الاختبار" })); });
  fireEvent.click(screen.getByRole("button", { name: "أ) الأول" }));
  expect(screen.getByText("أجبت عن 1")).toBeInTheDocument();
  await act(async () => { await vi.advanceTimersByTimeAsync(51000); });
  expect(generate).toHaveBeenCalledTimes(4);
  expect(screen.getByRole("alert")).toHaveTextContent("حد الاستخدام مؤقت");
  expect(screen.getByText("سؤال 2")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "عرض التعليل" })).not.toBeInTheDocument();
  generate.mockResolvedValueOnce({ choices: choices.map((q, i) => ({ ...q, q: `سؤال ${i + 11}` })), source: "general" });
  fireEvent.click(screen.getByRole("button", { name: "إعادة المحاولة" }));
  await act(async () => { await vi.advanceTimersByTimeAsync(45000); });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByText("أجبت عن 1")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "السابق" }));
  expect(screen.getByRole("button", { name: "أ) الأول" })).toHaveAttribute("aria-pressed", "true");
});