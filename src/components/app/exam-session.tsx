import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { X, CheckCircle2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { submitExam } from "@/lib/exams.functions";
import { Button } from "@/components/ui/button";
import type { Json } from "@/integrations/supabase/types";

export function questionOptions(options: Json | null, type: string): { value: string; label: string }[] {
  if (type === "true_false") return [{ value: "true", label: "صح" }, { value: "false", label: "خطأ" }];
  if (Array.isArray(options)) return options.flatMap((o) => typeof o === "string" ? [{ value: o, label: o }] : o && typeof o === "object" && !Array.isArray(o) && typeof o["value"] === "string" && typeof o["label"] === "string" ? [{ value: o["value"], label: o["label"] }] : []);
  if (options && typeof options === "object") return Object.entries(options).flatMap(([value, label]) => typeof label === "string" ? [{ value, label }] : []);
  return [];
}

export function ExamSession({ exam, onClose }: { exam: { id: string; title_ar: string }; onClose: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Awaited<ReturnType<typeof submitExam>> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const grade = useServerFn(submitExam);
  const questions = useQuery({ queryKey: ["exam-session", exam.id], queryFn: async () => {
    const { data, error: err } = await supabase.from("exam_questions").select("id,question_order,question_type,question_text,options,points").eq("exam_id", exam.id).order("question_order");
    if (err) throw err;
    return data;
  } });
  const rows = questions.data ?? [];
  const usable = rows.length > 0 && rows.every((q) => ["mcq", "true_false"].includes(q.question_type) && questionOptions(q.options, q.question_type).length >= 2);
  async function finish() {
    setSubmitting(true); setError("");
    try { setResult(await grade({ data: { examId: exam.id, answers } })); setConfirm(false); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تصحيح الاختبار، حاول مجدداً."); }
    finally { setSubmitting(false); }
  }
  return <div role="dialog" aria-modal="true" aria-label={`حل ${exam.title_ar}`} className="fixed inset-0 z-50 flex flex-col bg-background">
    <div className="flex items-center justify-between gap-3 border-b border-border bg-card p-3"><h2 className="min-w-0 truncate text-sm font-bold">{exam.title_ar}</h2><Button variant="ghost" size="icon" aria-label="إغلاق الاختبار" title="إغلاق الاختبار" onClick={() => { if (result || !Object.keys(answers).length || window.confirm("هل تريد إغلاق الاختبار؟ ستُفقد الإجابات غير المسلّمة.")) onClose(); }}><X /></Button></div>
    <div className="min-h-0 flex-1 overflow-y-auto"><div className="mx-auto max-w-3xl space-y-4 px-4 py-5">
      {questions.isLoading && <p className="flex items-center gap-2"><Loader2 className="size-4 animate-spin" />جارٍ تحميل الأسئلة…</p>}
      {(questions.isError || (!questions.isLoading && !usable)) && <p role="alert">لم تُجهّز أسئلة هذا الاختبار للحل الإلكتروني بعد؛ ملف PDF متاح للقراءة والتنزيل.</p>}
      {result && <section className="border-b border-border pb-5 text-center" aria-live="polite"><CheckCircle2 className="mx-auto size-9 text-success" /><h3 className="mt-2 text-xl font-bold">النتيجة {result.percentage}%</h3><p>{result.score} من {result.maxScore} نقطة</p></section>}
      {usable && rows.map((q, i) => {
        const correction = result?.corrections.find((c) => c.questionId === q.id);
        const options = questionOptions(q.options, q.question_type);
        const answerLabel = (value: string) => options.find((o) => o.value === value)?.label ?? value;
        return <fieldset key={q.id} className="rounded-lg border border-border bg-card p-4"><legend className="px-2 text-xs text-muted-foreground">السؤال {i + 1} · {q.points} نقاط</legend><p className="mb-4 whitespace-pre-wrap font-medium">{q.question_text}</p><div className="space-y-2">{options.map((o) => <label key={o.value} className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3 text-sm"><input className="mt-1 accent-primary" type="radio" name={q.id} value={o.value} checked={answers[q.id] === o.value} disabled={!!result || submitting} onChange={() => setAnswers((a) => ({ ...a, [q.id]: o.value }))} /><span>{o.label}</span></label>)}</div>{correction && <div className="mt-3 space-y-1 text-sm"><p className={correction.correct ? "text-success" : "text-destructive"}>{correction.correct ? "إجابة صحيحة" : correction.answer ? "إجابة غير صحيحة" : "لم تُجب عن السؤال"} · {correction.earnedPoints} من {correction.points}</p><p>الإجابة الصحيحة: {answerLabel(correction.correctAnswer)}</p>{correction.explanation && <p>{correction.explanation}</p>}{correction.modelSolution && <p className="whitespace-pre-wrap">{correction.modelSolution}</p>}</div>}</fieldset>;
      })}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {confirm && <div role="alert" className="flex flex-wrap items-center gap-3 border-t border-border pt-4"><p>سيتم تسليم {Object.keys(answers).length} من {rows.length} إجابات.</p><Button disabled={submitting} onClick={() => void finish()}>{submitting ? "جارٍ التصحيح…" : "تأكيد التسليم"}</Button><Button variant="outline" disabled={submitting} onClick={() => setConfirm(false)}>متابعة الحل</Button></div>}
    </div></div>
    {usable && !result && <div className="flex items-center justify-between border-t border-border bg-card p-3"><p className="text-sm">{Object.keys(answers).length} / {rows.length}</p><Button disabled={submitting || confirm} onClick={() => setConfirm(true)}>إنهاء الاختبار</Button></div>}
  </div>;
}