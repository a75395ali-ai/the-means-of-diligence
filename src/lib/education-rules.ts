export function canTakeExam(gradeCode: string) {
  return gradeCode === "secondary-3";
}

export function normalizeBookText(text: string) {
  return text.normalize("NFKC").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/\s+/g, " ").trim().toLowerCase();
}

export type GradingQuestion = { id: string; correct_answer: string; points: number; explanation: string | null; model_solution: string | null };
export function scoreExam(questions: GradingQuestion[], answers: Record<string, string>) {
  const corrections = questions.map((q) => {
    const answer = answers[q.id] ?? "";
    const correct = answer.trim() !== "" && answer.trim() === q.correct_answer.trim();
    return { questionId: q.id, answer, correct, correctAnswer: q.correct_answer, earnedPoints: correct ? q.points : 0, points: q.points, explanation: q.explanation, modelSolution: q.model_solution };
  });
  const maxScore = questions.reduce((n, q) => n + q.points, 0);
  const score = corrections.reduce((n, q) => n + q.earnedPoints, 0);
  return { corrections, score, maxScore, percentage: maxScore > 0 ? Math.round(score / maxScore * 100) : 0 };
}