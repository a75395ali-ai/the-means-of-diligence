import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, ChevronLeft, ChevronRight, Lightbulb, ListChecks, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateQuizBatch } from "@/lib/study-quiz.functions";
import { saveQuizResult } from "@/lib/quiz-results";
import { deliverQuizBatch } from "@/lib/quiz-delivery";
import { QUIZ_BATCH, QUIZ_SIZES, essayCountFor, gradeChoiceQuiz, type ChoiceQuestion, type EssayQuestion, type StudyContext } from "@/lib/study-models";

const LETTERS = ["أ", "ب", "ج", "د"];

type QuizContext = StudyContext & { unit: string };

export function AutomationQuiz({ context: initialContext, topic: initialTopic, onClose, onChatQuiz }: {
  context: QuizContext;
  topic: string;
  onClose: () => void;
  onChatQuiz: () => void;
}) {
  // Freeze the scope for this test even if the student edits the page selectors.
  const [context] = useState(initialContext);
  const [topic] = useState(initialTopic);
  const generate = useServerFn(generateQuizBatch);
  const [stage, setStage] = useState<"setup" | "running" | "result">("setup");
  const [size, setSize] = useState<number>(QUIZ_SIZES[0]);
  const [questions, setQuestions] = useState<ChoiceQuestion[]>([]);
  const [answers, setAnswers] = useState<(number | undefined)[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [deliveryStatus, setDeliveryStatus] = useState("");
  const [essayError, setEssayError] = useState("");
  const [essays, setEssays] = useState<EssayQuestion[]>([]);
  const [essayState, setEssayState] = useState<"idle" | "loading" | "failed">("idle");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState(false);
  const [general, setGeneral] = useState(false);
  const run = useRef(0);
  const list = useRef<ChoiceQuestion[]>([]);
  const lastCompleted = useRef<number | null>(null);
  useEffect(() => () => { run.current += 1; }, []);

  const base = {
    gradeId: context.gradeId, subjectId: context.subjectId, modelId: context.modelId,
    topic: context.topic, difficulty: context.difficulty, unit: context.unit,
    ...(context.bookId ? { bookId: context.bookId } : {}),
  };

  async function loadQuestions(target: number) {
    const id = ++run.current;
    setLoading(true);
    setLoadError("");
    let batch = Math.floor(list.current.length / QUIZ_BATCH);
    while (list.current.length < target) {
      try {
        const result = await deliverQuizBatch(() => generate({ data: {
          context: base, kind: "choice", batch,
          count: Math.min(QUIZ_BATCH, target - list.current.length),
          avoid: list.current.slice(-60).map((item) => item.q.slice(0, 300)),
        } }), {
          clock: lastCompleted, active: () => id === run.current,
          status: (message) => { if (id === run.current) setDeliveryStatus(message); },
          failure: (reply) => reply.choices?.length ? null : {
            message: reply.error ?? "تعذر تجهيز الأسئلة الآن.",
            rateLimited: !!reply.rateLimited, retryAfterMs: reply.retryAfterMs ?? 0,
          },
        });
        if (id !== run.current) return;
        if (result.choices?.length) {
          if (result.source === "general") setGeneral(true);
          list.current = [...list.current, ...result.choices].slice(0, target);
          setQuestions(list.current);
          batch += 1;
          continue;
        }
      } catch (error) {
        if (id !== run.current) return;
        setLoadError(error instanceof Error ? error.message : "تعذر تجهيز الأسئلة الآن.");
        break;
      }
    }
    if (id !== run.current) return;
    setLoading(false);
    setDeliveryStatus("");
    if (list.current.length >= target) setLoadError("");
  }

  async function loadEssays(avoid: string[]) {
    const id = run.current;
    setEssayState("loading");
    setEssayError("");
    try {
      const result = await deliverQuizBatch(() => generate({ data: { context: base, kind: "essay", batch: 0, count: essayCountFor(size), avoid: avoid.slice(-30) } }), {
        clock: lastCompleted, active: () => id === run.current,
        status: (message) => { if (id === run.current) setDeliveryStatus(message); },
        failure: (reply) => reply.essays?.length ? null : {
          message: reply.error ?? "تعذر تجهيز الأسئلة المقالية الآن.",
          rateLimited: !!reply.rateLimited, retryAfterMs: reply.retryAfterMs ?? 0,
        },
      });
      if (id !== run.current) return;
      setEssays(result.essays ?? []);
      setEssayState("idle");
    } catch (error) {
      if (id !== run.current) return;
      setEssayError(error instanceof Error ? error.message : "تعذر تجهيز الأسئلة المقالية الآن.");
      setEssayState("failed");
    }
    if (id === run.current) setDeliveryStatus("");
  }

  function start() {
    list.current = [];
    setQuestions([]);
    setAnswers([]);
    setIndex(0);
    setEssays([]);
    setOpen({});
    setSaved(false);
    setGeneral(false);
    setStage("running");
    void loadQuestions(size);
  }
  function choose(option: number) {
    setAnswers((prev) => { const next = [...prev]; next[index] = option; return next; });
    if (index < size - 1) setIndex(index + 1);
  }
  function finish() {
    run.current += 1;
    setLoading(false);
    setStage("result");
    const result = gradeChoiceQuiz(questions, answers);
    void saveQuizResult({ score: result.score, total: result.total, review: result.review, kind: "lesson" }, context.subjectId, topic).then(setSaved);
    void loadEssays(questions.map((item) => item.q.slice(0, 300)));
  }

  const header = (
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex min-w-0 items-center gap-2 text-sm font-bold">
        <ListChecks className="size-4 shrink-0 text-secondary" />
        <span className="min-w-0 break-words">اختبار أتمتة · {topic}</span>
      </h2>
      <Button variant="ghost" size="sm" className="shrink-0" onClick={onClose}>
        <X />
        العودة للمحادثة
      </Button>
    </div>
  );

  if (stage === "setup") {
    return (
      <div className="min-w-0 space-y-4 rounded-lg border border-border bg-card p-4">
        {header}
        <p className="text-sm leading-7 text-muted-foreground">
          اختبار اختيار من متعدد بأسلوب الأتمتة: تضغط على الإجابة فتُسجَّل وتنتقل للسؤال التالي، وفي النهاية تظهر نتيجتك مع زر لتعليل كل سؤال، ثم أسئلة مقالية كنشاط. الأسئلة تدريب مولّد وليست نماذج وزارية.
        </p>
        <div className="space-y-2">
          <span className="text-xs text-muted-foreground">عدد الأسئلة</span>
          <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="عدد الأسئلة">
            {QUIZ_SIZES.map((value) => (
              <Button key={value} role="radio" aria-checked={size === value} variant={size === value ? "default" : "outline"} onClick={() => setSize(value)}>
                {value}
              </Button>
            ))}
          </div>
        </div>
        {!context.topic.trim() && (
          <p className="border-s-2 border-secondary ps-3 text-xs leading-6 text-muted-foreground">
            لم تحدد درساً في «الدرس أو الموضوع»، فسيكون الاختبار عاماً في المادة. اكتب اسم الدرس أعلى الصفحة ليكون من صفحات الكتاب.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={start}>ابدأ الاختبار</Button>
          <Button variant="outline" onClick={onChatQuiz}>اختبار قصير داخل المحادثة</Button>
        </div>
      </div>
    );
  }

  if (stage === "running") {
    const current = questions[index];
    const answered = answers.filter((value, i) => value !== undefined && i < questions.length).length;
    const stopped = !loading && questions.length < size;
    const atEnd = index >= questions.length - 1;
    return (
      <div className="min-w-0 space-y-4 rounded-lg border border-border bg-card p-4">
        {header}
        <p className="text-xs leading-6 text-muted-foreground">
          تدريب مولّد غير رسمي · {general ? "أسئلة عامة، لم يُعثر على صفحات كتاب مطابقة لبعضها." : "أسئلة مولدة بالاستعانة بصفحات الكتاب عند توفرها، وقد تحتاج مراجعة علمية."}
        </p>
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>السؤال {Math.min(index + 1, size)} من {size}</span>
            <span>أجبت عن {answered}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={size} aria-valuenow={answered}>
            <div className="h-full bg-secondary transition-all" style={{ width: `${(answered / size) * 100}%` }} />
          </div>
        </div>
        {current ? (
          <div className="space-y-3">
            <p className="whitespace-pre-wrap text-base font-semibold leading-8">{current.q}</p>
            <div className="grid gap-2">
              {current.options.map((option, i) => (
                <Button
                  key={i}
                  variant={answers[index] === i ? "default" : "outline"}
                  aria-pressed={answers[index] === i}
                  className="h-auto min-w-0 justify-start whitespace-normal py-3 text-start leading-7"
                  onClick={() => choose(i)}
                >
                  <span className="shrink-0 font-bold">{LETTERS[i]})</span>
                  <span className="min-w-0 break-words">{option}</span>
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <p role="status" className="py-8 text-center text-sm text-muted-foreground">
            {stopped ? "توقف تجهيز الأسئلة." : deliveryStatus || "جارٍ تجهيز الأسئلة…"}
          </p>
        )}
        {loading && current && questions.length < size && (
          <p role="status" className="text-xs text-muted-foreground">جاهز {questions.length} من {size} سؤالاً. {deliveryStatus}</p>
        )}
        {stopped && (
          <div role="alert" className="space-y-2 border border-destructive p-3 text-sm text-destructive">
            <p>{loadError || "تعذر تجهيز بقية الأسئلة."} جاهز {questions.length} من {size}.</p>
            <Button variant="outline" size="sm" onClick={() => { void loadQuestions(size); }}>إعادة المحاولة</Button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              <ChevronRight />
              السابق
            </Button>
            <Button variant="outline" size="sm" disabled={index >= size - 1 || !current} onClick={() => setIndex(index + 1)}>
              التالي
              <ChevronLeft />
            </Button>
          </div>
          {!!questions.length && (questions.length >= size ? atEnd || answered === size : stopped) && (
            <Button onClick={finish}>{questions.length < size ? `إنهاء بالأسئلة الجاهزة (${questions.length})` : "إنهاء الاختبار وعرض النتيجة"}</Button>
          )}
        </div>
      </div>
    );
  }

  const result = gradeChoiceQuiz(questions, answers);
  return (
    <div className="min-w-0 space-y-4 rounded-lg border border-border bg-card p-4">
      {header}
      <div className="rounded-lg bg-accent p-4 text-center text-accent-foreground">
        <p className="text-xs">نتيجتك (تدريب مولّد، درجة تقديرية)</p>
        <p className="text-3xl font-bold">{result.score} من {result.total}</p>
        <p className="text-sm font-semibold">{result.percent}٪ · {result.passed ? "ناجح، أحسنت" : "تحتاج مراجعة، لا تيأس"}</p>
        {saved && <p className="mt-1 text-xs">حُفظت النتيجة في إنجازاتي.</p>}
      </div>
      <p className="text-xs leading-6 text-muted-foreground">لا يظهر التعليل إلا بالضغط على زره. {general ? "تضمن الاختبار أسئلة عامة دون صفحات كتاب مطابقة." : "الأسئلة تدريب مولّد وليست أسئلة وزارية رسمية."}</p>
      {!!result.review.length && (
        <p className="text-sm leading-7"><span className="font-bold">راجع:</span> {result.review.join("، ")}</p>
      )}
      <ol className="space-y-3">
        {questions.map((question, i) => {
          const mine = answers[i];
          const correct = mine === question.answer;
          const key = `why-${i}`;
          return (
            <li key={i} className="space-y-2 rounded-lg border border-border p-3">
              <p className="flex gap-2 text-sm font-semibold leading-7">
                {correct ? <CheckCircle2 className="mt-1 size-4 shrink-0 text-secondary" /> : <XCircle className="mt-1 size-4 shrink-0 text-destructive" />}
                <span className="min-w-0 whitespace-pre-wrap break-words">{i + 1}. {question.q}</span>
              </p>
              <p className="text-xs leading-6 text-muted-foreground">
                إجابتك: {mine === undefined ? "لم تُجب" : `${LETTERS[mine]}) ${question.options[mine] ?? ""}`}
                <br />
                الإجابة الصحيحة: {LETTERS[question.answer]}) {question.options[question.answer]}
              </p>
              <Button variant="outline" size="sm" aria-expanded={!!open[key]} onClick={() => setOpen((prev) => ({ ...prev, [key]: !prev[key] }))}>
                <Lightbulb />
                {open[key] ? "إخفاء التعليل" : "عرض التعليل"}
              </Button>
              {open[key] && <p className="whitespace-pre-wrap border-s-2 border-secondary ps-3 text-sm leading-7">{question.why}</p>}
            </li>
          );
        })}
      </ol>
      <section className="space-y-3 border-t border-border pt-4" aria-label="نشاط مقالي">
        <h3 className="text-sm font-bold">نشاط لك بعد الاختبار: أسئلة مقالية</h3>
        {essayState === "loading" && <p role="status" className="text-sm text-muted-foreground">الأسئلة المقالية: {deliveryStatus || "جارٍ التجهيز…"}</p>}
        {essayState === "failed" && (
          <div className="space-y-2 text-sm text-destructive">
            <p>{essayError || "تعذر تجهيز الأسئلة المقالية الآن."}</p>
            <Button variant="outline" size="sm" onClick={() => { void loadEssays(questions.map((item) => item.q.slice(0, 300))); }}>إعادة المحاولة</Button>
          </div>
        )}
        <ol className="space-y-3">
          {essays.map((essay, i) => {
            const key = `essay-${i}`;
            return (
              <li key={i} className="space-y-2 rounded-lg border border-border p-3">
                <p className="whitespace-pre-wrap text-sm font-semibold leading-7">{i + 1}. {essay.q}</p>
                <Button variant="outline" size="sm" aria-expanded={!!open[key]} onClick={() => setOpen((prev) => ({ ...prev, [key]: !prev[key] }))}>
                  <Lightbulb />
                  {open[key] ? "إخفاء الإجابة النموذجية" : "عرض الإجابة النموذجية"}
                </Button>
                {open[key] && <p className="whitespace-pre-wrap border-s-2 border-secondary ps-3 text-sm leading-7">{essay.answer}</p>}
              </li>
            );
          })}
        </ol>
      </section>
      <Button variant="outline" onClick={() => setStage("setup")}>اختبار جديد</Button>
    </div>
  );
}
