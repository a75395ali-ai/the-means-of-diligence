import { z } from "zod";

export const studyModelIdSchema = z.enum([
  "step-by-step", "active-recall", "exam-practice", "revision", "study-planning",
]);
export type StudyModelId = z.infer<typeof studyModelIdSchema>;

export type StudyModel = {
  id: StudyModelId;
  title: string;
  instructions: string;
  responseSections: readonly string[];
};

export const STUDY_MODELS: readonly StudyModel[] = [
  {
    id: "step-by-step",
    title: "التعلم خطوة بخطوة",
    instructions: "ابدأ بالمبادئ الأساسية، وقسم الدرس إلى خطوات صغيرة. وضح المصطلحات ثم قدم مثالاً وتمريناً. تحقق من فهم الطالب قبل الانتقال للخطوة التالية.",
    responseSections: ["الفكرة الأساسية", "الخطوة الحالية", "مثال", "تحقق من فهمك"],
  },
  {
    id: "active-recall",
    title: "الاستدعاء النشط",
    instructions: "ابدأ بسؤال واحد واطلب تفسير التفكير. قدم تلميحات متدرجة بدلاً من كشف الإجابة. صحح المفاهيم باحترام، واكشف الحل الكامل إذا طلب الطالب ذلك.",
    responseSections: ["سؤال للمذاكرة", "تلميح", "مراجعة التفكير"],
  },
  {
    id: "exam-practice",
    title: "التدريب على الاختبارات",
    instructions: "ميز التدريب المولد عن النماذج الرسمية. لا تختلق إجابات رسمية. لا تصحح نموذجاً رسمياً دون مفتاح معتمد، وسم تقييم الإجابات الكتابية بأنه تقديري لا نتيجة رسمية.",
    responseSections: ["نوع التدريب ومصدره", "الأسئلة", "التصحيح والتفسير"],
  },
  {
    id: "revision",
    title: "التلخيص والمراجعة",
    instructions: "لخص النص المتاح وحده، واستخرج التعريفات والقواعد والمفاهيم الأساسية. قدم بطاقات مراجعة وفروقاً بين المفاهيم المتشابهة دون اختلاق مراجع أو أرقام صفحات.",
    responseSections: ["أهم النقاط", "التعريفات والقواعد", "بطاقات مراجعة"],
  },
  {
    id: "study-planning",
    title: "التكرار المتباعد والتخطيط",
    instructions: "اسأل عن الوقت المتاح ومواعيد الاختبارات قبل اقتراح الخطة. اقترح جلسات مراجعة متباعدة وراع نقاط الضعف. اعرض أي تعديل على الطالب ولا تغير جدوله تلقائياً.",
    responseSections: ["الوقت المتاح", "خطة مقترحة", "جلسات المراجعة"],
  },
];

export const STUDY_ACTIONS = [
  { id: "simple", label: "اشرح الدرس ببساطة" },
  { id: "detailed", label: "اشرح بالتفصيل" },
  { id: "quiz", label: "اختبرني في هذا الدرس" },
  { id: "summary", label: "لخص أهم النقاط" },
  { id: "practice", label: "أنشئ أسئلة تدريبية" },
  { id: "mistakes", label: "وضح أخطائي" },
  { id: "examples", label: "أعطني أمثلة محلولة" },
  { id: "flashcards", label: "أنشئ بطاقات مراجعة" },
  { id: "plan", label: "أنشئ خطة مذاكرة" },
  { id: "ministerial", label: "حل نموذجاً وزارياً" },
] as const;

export const studyContextSchema = z.object({
  gradeId: z.string().uuid(),
  subjectId: z.string().uuid(),
  bookId: z.string().uuid().optional(),
  modelId: studyModelIdSchema,
  topic: z.string().trim().max(300).default(""),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
});
export type StudyContext = z.infer<typeof studyContextSchema>;

export const studyInferenceSchema = z.object({
  context: studyContextSchema.extend({
    year: z.string().max(30),
    term: z.enum(["all", "first", "second"]),
    unit: z.string().max(150),
  }),
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    text: z.string().trim().min(1).max(6000),
  })).min(1).max(12),
  // Student's own saved learning record, read in the browser under owner-only access.
  memory: z.string().max(3000).optional(),
}).refine((input) => input.messages.at(-1)?.role === "user", {
  message: "يجب أن تنتهي المحادثة بسؤال الطالب",
}).refine((input) => input.messages.reduce((size, message) => size + message.text.length, 0) <= 24000, {
  message: "سياق المحادثة طويل جداً",
});

/** Demo content is not model history; legacy threads retain it only for display. */
export function studyInferenceHistory(messages: readonly {
  role: "user" | "assistant";
  parts: readonly { text: string }[];
  metadata: { source?: "demo" | "general" | "curriculum" | undefined };
}[]) {
  const history = messages
    .filter((message) => message.role === "user" || message.metadata.source === "general" || message.metadata.source === "curriculum")
    .map((message) => ({ role: message.role, text: message.parts.map((part) => part.text).join("\n").slice(0, 6000) }))
    .filter((message) => message.text.trim())
    .slice(-12);
  let size = 0;
  return history.reverse().filter((message) => {
    size += message.text.length;
    return size <= 24000;
  }).reverse();
}

type CatalogMaterial = { id: string; grade_id: string | null; subject_id: string | null };
type CatalogSubject = { id: string; grade_id: string };

/** Selection follows real catalog relationships; titles never establish ownership. */
export function selectStudyMaterials<T extends CatalogMaterial>(
  context: StudyContext,
  subjects: readonly CatalogSubject[],
  materials: readonly T[],
): T[] {
  const validSubject = subjects.some((subject) =>
    subject.id === context.subjectId && subject.grade_id === context.gradeId,
  );
  if (!validSubject) return [];
  return materials.filter((material) =>
    material.grade_id === context.gradeId &&
    material.subject_id === context.subjectId &&
    (!context.bookId || material.id === context.bookId),
  );
}

export const studySourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("curriculum"), materialId: z.string().uuid(), excerpt: z.string().trim().min(1) }),
  z.object({ kind: z.literal("general") }),
  z.object({ kind: z.literal("generated-practice") }),
  z.object({ kind: z.literal("official-exam"), examId: z.string().uuid() }),
  z.object({ kind: z.literal("demo") }),
]);

/** A demo may link a book, but cannot claim it extracted or understood the PDF. */
export function demoStudyResponse(modelId: StudyModelId, hasSelectedMaterial: boolean) {
  const model = STUDY_MODELS.find((item) => item.id === modelId);
  if (!model) throw new Error("نمط المذاكرة غير متاح");
  return {
    source: { kind: "demo" } as const,
    modelId,
    sections: model.responseSections,
    content: hasSelectedMaterial
      ? "هذه تجربة لطريقة المذاكرة وليست إجابة ذكاء اصطناعي. الكتاب المحدد متاح للقراءة، لكن محتواه لم يُستخرج للمساعد بعد."
      : "هذه تجربة لطريقة المذاكرة وليست إجابة ذكاء اصطناعي. اختر الصف والمادة والكتاب المتاح قبل متابعة المذاكرة.",
    canGradeOfficialExam: false,
    canModifySchedule: false,
  };
}
const SEARCH_STOP_WORDS = new Set(["ما", "ماذا", "هل", "كيف", "لماذا", "متى", "اين", "اذكر", "اشرح", "عرف", "وضح", "هي", "هو", "في", "من", "على", "الى", "عن", "مع", "هذا", "هذه", "ذلك", "التي", "الذي", "كان", "يكون", "بين", "لي", "او", "ثم", "the", "and", "what", "how", "why", "is", "are", "of", "to", "in"]);

/** Search terms come only from the student's words; the database matches them against extracted book pages. */
export function curriculumSearchTerms(text: string) {
  const words = text.normalize("NFKC").toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .match(/[\u0621-\u064Aa-z0-9]+/g) ?? [];
  const terms = words.map((word) => word.replace(/^(وال|بال|فال|كال|لل|ال)(?=.{2,})/, ""))
    .filter((word) => word.length >= 3 && !SEARCH_STOP_WORDS.has(word));
  return [...new Set(terms)].slice(0, 12);
}

export const curriculumCitationSchema = z.object({
  bookId: z.string().uuid(),
  bookTitle: z.string(),
  page: z.number().int().positive(),
});
export type CurriculumCitation = z.infer<typeof curriculumCitationSchema>;

const latinDigits = (value: string) => value.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
const SOURCE_REFERENCE = /([(\[（]\s*)?المصدر(?:ين|ان)?\s*(?:رقم\s*)?([0-9٠-٩]{1,2}(?:\s*(?:،|,|و)\s*[0-9٠-٩]{1,2})*)(\s*[)\]）])?/g;
const PAGE_MENTION = /([(\[（]\s*)?(?:ال)?صفح(?:ة|ه|تي|تين|ات)\s*(?:رقم\s*)?([0-9٠-٩]{1,4})(\s*[)\]）])?/g;
const REFERENCES_HEADING = /المراجع من الكتاب/;

/** Whole numbers a trusted text mentions, so page numbers the student or the book wrote are kept. */
export function numbersIn(text: string): number[] {
  return (latinDigits(text).match(/\d+/g) ?? []).map(Number);
}

/**
 * Keeps only the retrieved pages the answer actually cites as (المصدر N), renumbers them in order,
 * deletes references to sources that were never retrieved, and deletes page numbers nothing vouches for.
 * The model never decides which book or page is shown: those come from `sources` only.
 */
export function groundCitations(answer: string, sources: CurriculumCitation[], trustedNumbers: number[] = []) {
  const lines = answer.split("\n");
  const heading = lines.findIndex((line) => REFERENCES_HEADING.test(line));
  if (heading >= 0) {
    // The model's own reference list is dropped; the server writes the real one.
    let end = heading + 1;
    while (end < lines.length && (!(lines[end] ?? "").trim() || /^\s*(?:[-*•–]|[0-9٠-٩]+[.)-])|المصدر/.test(lines[end] ?? ""))) end++;
    lines.splice(heading, end - heading);
  }
  const body = lines.join("\n");
  const numbersOf = (list: string) => numbersIn(list).filter((n) => n >= 1 && n <= sources.length);
  const used = [...new Set([...body.matchAll(SOURCE_REFERENCE)].flatMap((match) => numbersOf(match[2] ?? "")))].sort((a, b) => a - b);
  const citations = used.flatMap((n) => sources[n - 1] ?? []);
  const allowedPages = new Set([...citations.map((c) => c.page), ...trustedNumbers]);
  const text = body
    .replace(SOURCE_REFERENCE, (_all, open: string | undefined, list: string, close: string | undefined) => {
      const kept = [...new Set(numbersOf(list))].map((n) => used.indexOf(n) + 1);
      return kept.length ? `${open ?? ""}${kept.length > 1 ? "المصادر" : "المصدر"} ${kept.join(" و")}${close ?? ""}` : "";
    })
    .replace(PAGE_MENTION, (all, open: string | undefined, page: string, close: string | undefined) =>
      allowedPages.has(Number(latinDigits(page))) ? all : open && close ? "" : `${open ?? ""}(رقم الصفحة غير موثّق)${close ?? ""}`)
    .replace(/[ \t]+([.،؛:])/g, "$1").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  return { text, citations };
}

// Graded quiz marker the model appends after scoring: [[نتيجة {"score":4,"total":5,"review":["..."],"kind":"lesson"}]]
export const quizResultSchema = z.object({
  score: z.number().min(0),
  total: z.number().positive().max(100),
  review: z.array(z.string().trim().min(1).max(200)).max(8).default([]),
  kind: z.enum(["lesson", "ministerial"]).default("lesson"),
}).refine((r) => r.score <= r.total);
export type QuizResult = z.infer<typeof quizResultSchema>;
export function extractQuizResult(text: string): { text: string; result: QuizResult | null } {
  const match = text.match(/\[\[\s*نتيجة\s*(\{[\s\S]*?\})\s*\]\]/);
  if (!match) return { text, result: null };
  const clean = text.replace(match[0], "").trim();
  try {
    const parsed = quizResultSchema.safeParse(JSON.parse(match[1] ?? ""));
    return { text: clean, result: parsed.success ? parsed.data : null };
  } catch {
    return { text: clean, result: null };
  }
}
export function quizPercent(r: { score: number; total: number }) {
  return Math.round((r.score / r.total) * 100);
}

// Learning-memory marker: [[ذاكرة {"topic":"...","lastPoint":"...","struggles":[],"mastered":[]}]]
const memoryText = z.string().trim().min(1).max(200);
export const memoryUpdateSchema = z.object({
  topic: memoryText,
  lastPoint: z.string().trim().max(300).default(""),
  struggles: z.array(memoryText).max(10).default([]),
  mastered: z.array(memoryText).max(10).default([]),
});
export type MemoryUpdate = z.infer<typeof memoryUpdateSchema>;
export function extractMemoryUpdate(text: string): { text: string; memory: MemoryUpdate | null } {
  const match = text.match(/\[\[\s*ذاكرة\s*(\{[\s\S]*?\})\s*\]\]/);
  if (!match) return { text, memory: null };
  const clean = text.replace(match[0], "").trim();
  try {
    const parsed = memoryUpdateSchema.safeParse(JSON.parse(match[1] ?? ""));
    return { text: clean, memory: parsed.success ? parsed.data : null };
  } catch {
    return { text: clean, memory: null };
  }
}
/** Merge: mastered topics leave the struggle list; lists stay bounded. */
export function mergeMemory(prev: { struggles: string[]; mastered: string[] } | null, next: MemoryUpdate) {
  const mastered = [...new Set([...next.mastered, ...(prev?.mastered ?? [])])].slice(0, 10);
  const struggles = [...new Set([...next.struggles, ...(prev?.struggles ?? [])])].filter((t) => !next.mastered.includes(t)).slice(0, 10);
  return { struggles, mastered: mastered.filter((t) => !next.struggles.includes(t)) };
}

const SUPERSCRIPTS: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };

/** Converts stray LaTeX in model answers to plain readable math so students never see raw commands. */
export function stripLatex(text: string): string {
  let out = text;
  for (let i = 0; i < 3; i++) {
    out = out.replace(/\\(?:d|t)?frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)")
      .replace(/\\sqrt\{([^{}]*)\}/g, "√($1)")
      .replace(/\\(?:text|mathrm|mathbf|operatorname|textbf)\{([^{}]*)\}/g, "$1");
  }
  return out
    .replace(/\\\[|\\\]|\\\(|\\\)|\$\$/g, "")
    .replace(/\^\{?(\d)\}?/g, (_, d: string) => SUPERSCRIPTS[d] ?? d)
    .replace(/\\times/g, "×").replace(/\\cdot/g, "·").replace(/\\div/g, "÷")
    .replace(/\\approx/g, "≈").replace(/\\neq/g, "≠").replace(/\\leq?/g, "≤").replace(/\\geq?/g, "≥")
    .replace(/\\pm/g, "±").replace(/\\Delta/g, "Δ").replace(/\\pi/g, "π").replace(/\\theta/g, "θ")
    .replace(/\\[;,:!]|\\quad|\\qquad/g, " ")
    .replace(/[ \t]{2,}/g, " ");
}

// ---- اختبار الأتمتة التفاعلي (أسئلة مولدة للتدريب، ليست نماذج وزارية) ----
export const QUIZ_SIZES = [20, 30, 40, 50] as const;
export const QUIZ_BATCH = 10;
/** Essay follow-up activity grows with the quiz: 5 to 10 questions. */
export function essayCountFor(size: number) {
  return Math.min(10, Math.max(5, Math.round(size / 5) + 1));
}

export const quizBatchRequestSchema = z.object({
  context: studyContextSchema.extend({ unit: z.string().max(150).default("") }),
  kind: z.enum(["choice", "essay"]),
  count: z.number().int().min(1).max(QUIZ_BATCH),
  batch: z.number().int().min(0).max(20),
  avoid: z.array(z.string().max(300)).max(60).default([]),
});

const quizText = z.string().trim().min(1).max(600);
export const choiceQuestionSchema = z.object({
  q: quizText,
  options: z.array(quizText).length(4),
  answer: z.number().int().min(0).max(3),
  why: z.string().trim().min(1).max(1200),
  topic: z.string().trim().max(120).default(""),
}).refine((item) => new Set(item.options).size === 4);
export type ChoiceQuestion = z.infer<typeof choiceQuestionSchema>;
export const essayQuestionSchema = z.object({ q: quizText, answer: z.string().trim().min(1).max(1500) });
export type EssayQuestion = z.infer<typeof essayQuestionSchema>;

export function quizKey(text: string) {
  return text.normalize("NFKC").replace(/[\u064B-\u065F\u0670\u0640\s\p{P}]/gu, "").slice(0, 120);
}

/** Model output is untrusted: keep only well-formed, non-repeated questions. */
export function parseQuizItems<T extends { q: string }>(raw: string, schema: z.ZodType<T>, avoid: readonly string[] = []): T[] {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return [];
  let parsed: unknown;
  try { parsed = JSON.parse(raw.slice(start, end + 1)); } catch { return []; }
  const list = (parsed as { questions?: unknown } | null)?.questions;
  if (!Array.isArray(list)) return [];
  const seen = new Set(avoid.map(quizKey));
  const items: T[] = [];
  for (const entry of list) {
    const item = schema.safeParse(entry);
    if (!item.success) continue;
    const key = quizKey(item.data.q);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    items.push(item.data);
  }
  return items;
}

/** Unanswered questions count as wrong; success starts at 50٪. */
export function gradeChoiceQuiz(questions: readonly ChoiceQuestion[], answers: readonly (number | undefined)[]) {
  const wrong = questions.filter((question, index) => answers[index] !== question.answer);
  const score = questions.length - wrong.length;
  const percent = questions.length ? Math.round((score / questions.length) * 100) : 0;
  const review = [...new Set(wrong.map((question) => question.topic).filter(Boolean))].slice(0, 8);
  return { score, total: questions.length, percent, passed: percent >= 50, review };
}
