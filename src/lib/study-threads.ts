import type { UIMessage } from "ai";
import { z } from "zod";
import { studyContextSchema, demoStudyResponse, curriculumCitationSchema, type StudyContext, type CurriculumCitation } from "./study-models";

export const STUDY_STORAGE_KEY = "waseela-study-threads-v1";
const messageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  parts: z.array(z.object({ type: z.literal("text"), text: z.string() })),
  metadata: z.object({ createdAt: z.string(), source: z.enum(["demo", "general", "curriculum"]).optional(), citations: z.array(curriculumCitationSchema).max(6).optional() }),
});
const threadSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  updatedAt: z.string(),
  context: studyContextSchema.extend({ year: z.string(), term: z.string(), unit: z.string() }),
  messages: z.array(messageSchema),
});
export type StudyThread = z.infer<typeof threadSchema>;
export type StudyMessage = StudyThread["messages"][number] & UIMessage;

export function parseStudyThreads(raw: string | null): StudyThread[] {
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  return z.array(threadSchema).parse(parsed);
}
export function createStudyThread(context: StudyThread["context"], title: string): StudyThread {
  return {
    id: crypto.randomUUID(),
    title,
    context,
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}
export function updateStudyThread(threads: StudyThread[], updated: StudyThread) {
  return threads.map((thread) => (thread.id === updated.id ? updated : thread));
}
export function makeStudyMessage(role: "user" | "assistant", text: string, source: "demo" | "general" | "curriculum" = "demo", citations?: CurriculumCitation[]): StudyMessage {
  return {
    id: crypto.randomUUID(),
    role,
    parts: [{ type: "text", text }],
    metadata: {
      createdAt: new Date().toISOString(),
      ...(role === "assistant" ? { source } : {}),
      ...(role === "assistant" && citations?.length ? { citations } : {}),
    },
  };
}
export function studyDemoText(context: StudyContext, hasBook: boolean) {
  const response = demoStudyResponse(context.modelId, hasBook);
  const prompts: Record<StudyContext["modelId"], string[]> = {
    "step-by-step": [
      "حدد الفكرة التي تريد فهمها من الدرس.",
      "اكتب ما تعرفه عنها، ثم اختر نقطة واحدة للمراجعة.",
      "اختر مثالاً من كتابك واكتب خطواته.",
      "كيف تشرح الفكرة بكلماتك؟",
    ],
    "active-recall": [
      "أغلق الكتاب مؤقتاً: ما الفكرة الأساسية التي تتذكرها؟",
      "ارجع إلى عنوان الفقرة إذا احتجت تلميحاً.",
      "قارن ما كتبته بالنص الأصلي؛ التصحيح الذكي غير متاح في هذه التجربة.",
    ],
    "exam-practice": [
      "هذا قالب تجريبي، وليس اختباراً رسمياً أو أسئلة مولدة.",
      "اختر سؤالاً من النماذج الموجودة في قسم الاختبارات.",
      "لا تتوفر هنا نتيجة أو إجابة رسمية؛ يلزم مفتاح إجابة معتمد.",
    ],
    revision: [
      "اكتب ثلاث أفكار مهمة من النص الذي تقرؤه.",
      "دوّن التعريفات والقواعد كما وردت في الكتاب.",
      "اكتب سؤالاً على وجه البطاقة وإجابته من الكتاب على الوجه الآخر.",
    ],
    "study-planning": [
      "كم دقيقة تستطيع تخصيصها للمذاكرة؟ ومتى اختبارك؟",
      "حدد الدروس التي تحتاج مراجعتها قبل إعداد خطة.",
      "حدد موعداً للعودة إلى كل درس؛ لم يُغيّر جدولك الدراسي.",
    ],
  };
  return `${response.content}\n\n${response.sections.map((section, index) => `### ${section}\n${prompts[context.modelId][index] ?? "راجع النص الأصلي في كتابك."}`).join("\n\n")}`;
}
