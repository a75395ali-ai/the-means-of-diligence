import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { answerStudyQuestion } from "@/lib/study.functions";
import { loadStudyMemory, saveQuizResult, saveStudyMemory } from "@/lib/quiz-results";
import {
  BookOpen,
  Plus,
  Trash2,
  Send,
  Copy,
  GraduationCap,
  FileText,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
  MessageAction,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { gradesQuery, subjectsQuery } from "@/lib/content";
import { textbooksQuery, textbookUrl } from "@/lib/textbooks";
import {
  STUDY_MODELS,
  STUDY_ACTIONS,
  selectStudyMaterials,
  studyModelIdSchema,
  studyInferenceHistory,
  type StudyContext,
  type CurriculumCitation,
} from "@/lib/study-models";
import {
  STUDY_STORAGE_KEY,
  parseStudyThreads,
  createStudyThread,
  updateStudyThread,
  makeStudyMessage,
  type StudyThread,
} from "@/lib/study-threads";
import { PdfViewer, type ReaderFile } from "./pdf-viewer";
import { AutomationQuiz } from "./automation-quiz";

// A typed request to create a test opens the interactive quiz; ministerial solving stays in chat.
const QUIZ_REQUEST = /اختبرني|(?:[أاإ]نش[ئى]|اعمل|سو[ّ]?[يى]|جه[ّ]?ز|[أا]عطني|[أا]ريد|ابد[أا]|اصنع|ضع)[^.؟\n]{0,40}اختبار/;


function Choice({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="min-w-0 space-y-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Select dir="rtl" value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger aria-label={label} className="bg-card">
          <SelectValue placeholder={`اختر ${label}`} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function StudyWorkspace({ threadId }: { threadId?: string }) {
  const { data: grades } = useSuspenseQuery(gradesQuery);
  const { data: subjects } = useSuspenseQuery(subjectsQuery);
  const { data: books } = useSuspenseQuery(textbooksQuery);
  const navigate = useNavigate();
  const [threads, setThreads] = useState<StudyThread[]>([]);
  const threadsRef = useRef<StudyThread[]>([]);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [externalChange, setExternalChange] = useState(false);
  const [draft, setDraft] = useState<StudyThread["context"]>({
    gradeId: grades[0]?.id ?? "",
    subjectId: "",
    modelId: "step-by-step",
    topic: "",
    difficulty: "beginner",
    year: "",
    term: "all",
    unit: "",
  });
  const [reader, setReader] = useState<ReaderFile | null>(null);
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    function restore() {
      try {
        const saved = parseStudyThreads(localStorage.getItem(STUDY_STORAGE_KEY));
        threadsRef.current = saved;
        setThreads(saved);
        setStorageError("");
      } catch {
        setStorageError("تعذر قراءة المحادثات المحفوظة. لم تُحذف بياناتك؛ جرّب إعادة فتح الصفحة.");
      }
      setReady(true);
    }
    restore();
    const onStorage = (event: StorageEvent) => {
      if (event.key === STUDY_STORAGE_KEY) {
        setExternalChange(true);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const active = threads.find((thread) => thread.id === threadId);
  const context = active?.context ?? draft;
  const availableSubjects = subjects.filter((subject) => subject.grade_id === context.gradeId);
  const { bookId: selectedBookId, ...materialContext } = context;
  const materials = selectStudyMaterials(materialContext, subjects, books);
  const selectedBook = materials.find((book) => book.id === context.bookId);
  const validContext = availableSubjects.some((subject) => subject.id === context.subjectId);

  function persist(next: StudyThread[]) {
    if (storageError || externalChange) return false;
    try {
      localStorage.setItem(STUDY_STORAGE_KEY, JSON.stringify(next));
      threadsRef.current = next;
      setThreads(next);
      return true;
    } catch {
      toast.error(
        "لم تُحفظ التغييرات: مساحة الجهاز ممتلئة أو الحفظ غير مسموح. بياناتك السابقة باقية.",
      );
      return false;
    }
  }
  function setContext(next: StudyThread["context"]) {
    if (!active) {
      setDraft(next);
      return;
    }
    persist(
      updateStudyThread(threadsRef.current, {
        ...active,
        context: next,
        updatedAt: new Date().toISOString(),
      }),
    );
  }
  function newThread() {
    if (!validContext) {
      toast.error("اختر الصف والمادة أولاً");
      return;
    }
    const subject = availableSubjects.find((item) => item.id === context.subjectId);
    const thread = createStudyThread(
      context,
      context.topic.trim() || `مذاكرة ${subject?.title_ar ?? ""}`,
    );
    if (persist([thread, ...threadsRef.current]))
      void navigate({ to: "/assistant/$threadId", params: { threadId: thread.id } });
  }
  async function openCitation(citation: CurriculumCitation) {
    const book = books.find((item) => item.id === citation.bookId);
    if (!book) { toast.error("هذا الكتاب لم يعد متاحاً في المكتبة."); return; }
    try {
      const [url, downloadUrl] = await Promise.all([textbookUrl(book), textbookUrl(book, true)]);
      setReader({ title: book.title_ar, url, downloadUrl, page: citation.page, bookId: book.id });
    } catch {
      toast.error("تعذر فتح صفحة الكتاب، تحقق من اتصالك وحاول مجدداً.");
    }
  }
  async function openBook() {
    if (!selectedBook) return;
    setOpening(true);
    try {
      const [url, downloadUrl] = await Promise.all([
        textbookUrl(selectedBook),
        textbookUrl(selectedBook, true),
      ]);
      setReader({ title: selectedBook.title_ar, url, downloadUrl, bookId: selectedBook.id });
    } catch {
      toast.error("تعذر فتح الكتاب، تحقق من اتصالك وحاول مجدداً.");
    } finally {
      setOpening(false);
    }
  }
  function saveMessages(id: string, messages: StudyThread["messages"]) {
    const thread = threadsRef.current.find((item) => item.id === id);
    if (!thread) return false;
    return persist(
      updateStudyThread(threadsRef.current, {
        ...thread,
        messages,
        updatedAt: new Date().toISOString(),
      }),
    );
  }
  function removeThread(thread: StudyThread) {
    if (!window.confirm(`حذف محادثة «${thread.title}» من هذا الجهاز؟`)) return;
    if (
      persist(threadsRef.current.filter((item) => item.id !== thread.id)) &&
      thread.id === threadId
    )
      void navigate({ to: "/assistant" });
  }
  if (!ready) return <p className="py-12 text-center text-muted-foreground">جارٍ فتح المحادثات…</p>;
  return (
    <div className="min-w-0 space-y-5">
      <header className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
          <GraduationCap />
        </span>
        <div className="min-w-0">
          <h1 className="text-lg font-bold sm:text-2xl">المساعد الدراسي الذكي</h1>
          <p className="text-xs text-muted-foreground">
            إجابات ذكية · شرح ومراجعة وتدريب
          </p>
        </div>
      </header>
      <p className="border-s-2 border-secondary ps-3 text-xs leading-6 text-muted-foreground">
        المحادثات محفوظة في هذا المتصفح فقط، ولا تنتقل إلى أجهزتك الأخرى. مسح بيانات المتصفح يفقدها؛
        لا تكتب معلومات حساسة على جهاز مشترك.
      </p>
      {(storageError || externalChange) && (
        <div role="alert" className="border border-destructive p-3 text-sm text-destructive">
          {storageError ||
            "تغيرت المحادثات في نافذة أخرى. أعد تحميل الصفحة قبل متابعة الكتابة لتجنب فقدان التغييرات."}
          <Button variant="outline" className="ms-2" onClick={() => window.location.reload()}>
            إعادة التحميل
          </Button>
        </div>
      )}
      <section aria-label="سياق المذاكرة" className="space-y-3 border-y border-border py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <BookOpen className="size-4 text-secondary" />
            سياق المذاكرة
          </h2>
          <span className="text-xs text-muted-foreground">التعليم الثانوي اليمني</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Choice
            label="الصف"
            value={context.gradeId}
            options={grades.map((grade) => ({ value: grade.id, label: grade.name_ar }))}
            onChange={(gradeId) => {
              const { bookId, ...rest } = context;
              setContext({ ...rest, gradeId, subjectId: "", unit: "", topic: "" });
            }}
          />
          <Choice
            label="المادة"
            value={context.subjectId}
            options={availableSubjects.map((subject) => ({
              value: subject.id,
              label: subject.title_ar,
            }))}
            onChange={(subjectId) => {
              const { bookId, ...rest } = context;
              setContext({ ...rest, subjectId, unit: "", topic: "" });
            }}
          />
          <Choice
            label="نمط المذاكرة"
            value={context.modelId}
            options={STUDY_MODELS.map((model) => ({ value: model.id, label: model.title }))}
            onChange={(value) =>
              setContext({ ...context, modelId: studyModelIdSchema.parse(value) })
            }
          />
          <Choice
            label="الكتاب"
            value={context.bookId ?? "none"}
            disabled={!validContext}
            options={[
              { value: "none", label: "دون كتاب محدد" },
              ...materials.map((book) => ({ value: book.id, label: book.title_ar })),
            ]}
            onChange={(value) => {
              const { bookId, ...rest } = context;
              setContext(value === "none" ? rest : { ...rest, bookId: value });
            }}
          />
          <Choice
            label="الفصل الدراسي"
            value={context.term}
            options={[
              { value: "all", label: "كامل العام" },
              { value: "first", label: "الفصل الأول" },
              { value: "second", label: "الفصل الثاني" },
            ]}
            onChange={(term) => setContext({ ...context, term })}
          />
          <Choice
            label="المستوى"
            value={context.difficulty}
            options={[
              { value: "beginner", label: "مبتدئ" },
              { value: "intermediate", label: "متوسط" },
              { value: "advanced", label: "متقدم" },
            ]}
            onChange={(value) => {
              if (value === "beginner" || value === "intermediate" || value === "advanced")
                setContext({ ...context, difficulty: value });
            }}
          />
          <label className="space-y-1 text-xs text-muted-foreground">
            العام الدراسي
            <Input
              aria-label="العام الدراسي"
              maxLength={30}
              value={context.year}
              onChange={(event) => setContext({ ...context, year: event.target.value })}
              placeholder="مثلاً 2026–2027"
            />
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">
            الوحدة
            <Input
              aria-label="الوحدة"
              maxLength={150}
              value={context.unit}
              onChange={(event) => setContext({ ...context, unit: event.target.value })}
              placeholder="اسم الوحدة من كتابك"
            />
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">
            الدرس أو الموضوع
            <Input
              aria-label="الدرس أو الموضوع"
              maxLength={300}
              value={context.topic}
              onChange={(event) => setContext({ ...context, topic: event.target.value })}
              placeholder="ما الذي تذاكره؟"
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={!selectedBook || opening}
            onClick={openBook}
          >
            <FileText />
            {opening ? "جارٍ فتح الكتاب…" : "قراءة الكتاب"}
          </Button>
          <span className="text-xs text-muted-foreground">
            تحديد الكتاب لا يعني استخراج نصه للمساعد.
          </span>
        </div>
      </section>
      <div className="grid min-w-0 gap-5 md:grid-cols-[190px_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-3" aria-label="المحادثات">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">
              محادثاتي <span className="text-muted-foreground">({threads.length})</span>
            </h2>
            <Button
              size="icon"
              variant="outline"
              title="محادثة جديدة"
              aria-label="محادثة جديدة"
              disabled={!validContext || !!storageError || externalChange}
              onClick={newThread}
            >
              <Plus />
            </Button>
          </div>
          <div className="flex max-h-56 gap-2 overflow-auto md:max-h-[520px] md:flex-col">
            {threads.map((thread) => (
              <div
                key={thread.id}
                className={`flex min-w-40 shrink-0 items-center gap-1 rounded-lg border p-1 md:min-w-0 ${thread.id === threadId ? "border-secondary bg-accent" : "border-border bg-card"}`}
              >
                <Button
                  variant="ghost"
                  asChild
                  className="h-auto min-w-0 flex-1 justify-start whitespace-normal px-2 py-2 text-start"
                >
                  <Link to="/assistant/$threadId" params={{ threadId: thread.id }}>
                    <span className="min-w-0">
                      <span className="block break-words text-xs font-semibold">
                        {thread.title}
                      </span>
                      <span className="block text-[10px] text-muted-foreground">
                        {grades.find((grade) => grade.id === thread.context.gradeId)?.name_ar}
                      </span>
                    </span>
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="حذف المحادثة"
                  aria-label={`حذف ${thread.title}`}
                  onClick={() => removeThread(thread)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </aside>
        <div className="min-w-0">
          {active ? (
            <StudyChat
              key={active.id}
              thread={active}
              validContext={validContext}
              blocked={!!storageError || externalChange}
              onSave={saveMessages}
              onOpenCitation={(citation) => { void openCitation(citation); }}
            />
          ) : (
            <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-center">
              <MessageSquare className="size-8 text-secondary" />
              <h2 className="font-bold">
                {threadId ? "المحادثة غير موجودة على هذا الجهاز" : "جلسة مذاكرة جديدة"}
              </h2>
              <p className="max-w-xs text-sm text-muted-foreground">
                اختر الصف والمادة، ثم ابدأ محادثة مستقلة للمذاكرة.
              </p>
              <Button
                disabled={!validContext || !!storageError || externalChange}
                onClick={newThread}
              >
                <Plus />
                ابدأ المحادثة
              </Button>
            </div>
          )}
        </div>
      </div>
      <PdfViewer file={reader} onClose={() => setReader(null)} />
    </div>
  );
}

function StudyChat({
  thread,
  validContext,
  blocked,
  onSave,
  onOpenCitation,
}: {
  thread: StudyThread;
  validContext: boolean;
  blocked: boolean;
  onSave: (id: string, messages: StudyThread["messages"]) => boolean;
  onOpenCitation: (citation: CurriculumCitation) => void;
}) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [quizOpen, setQuizOpen] = useState(false);
  const answer = useServerFn(answerStudyQuestion);
  const pending = useRef(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    textarea.current?.focus({ preventScroll: true });
  }, []);
  async function send(input: string, inChat = false) {
    const prompt = input.trim();
    if (!prompt || pending.current || blocked || !validContext) return;
    if (!inChat && QUIZ_REQUEST.test(prompt) && !/وزاري/.test(prompt)) {
      setText("");
      setQuizOpen(true);
      return;
    }
    const next = [...thread.messages, makeStudyMessage("user", prompt)];
    if (!onSave(thread.id, next)) return;
    pending.current = true;
    setText("");
    setError("");
    setLoading(true);
    textarea.current?.focus({ preventScroll: true });
    try {
      const memory = await loadStudyMemory(thread.context.subjectId).catch(() => undefined);
      const result = await answer({ data: { context: thread.context, messages: studyInferenceHistory(next), ...(memory ? { memory } : {}) } });
      if (result.error || !result.text) {
        setError(result.error ?? "لم تصل إجابة. حاول لاحقاً.");
        setText(prompt);
        return;
      }
      onSave(thread.id, [...next, makeStudyMessage("assistant", result.text, result.source ?? "general", result.citations)]);
      if (result.memory) void saveStudyMemory(result.memory, thread.context.subjectId);
      if (result.quizResult) void saveQuizResult(result.quizResult, thread.context.subjectId, thread.context.topic || thread.title);
      if (result.incomplete) setError("وصل جزء من الإجابة فقط؛ يمكنك طلب إكمالها.");
    } catch {
      setError("تعذر إرسال السؤال. تحقق من اتصالك؛ سؤالك محفوظ.");
      setText(prompt);
    } finally {
      pending.current = false;
      setLoading(false);
      textarea.current?.focus({ preventScroll: true });
    }
  }
  if (quizOpen) {
    return (
      <AutomationQuiz
        context={thread.context}
        topic={thread.context.topic.trim() || thread.title}
        onClose={() => setQuizOpen(false)}
        onChatQuiz={() => { setQuizOpen(false); void send("اختبرني في هذا الدرس", true); }}
      />
    );
  }
  return (
    <div className="min-w-0 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="min-w-0 break-words text-sm font-bold">{thread.title}</h2>
        <span className="shrink-0 rounded bg-accent px-2 py-1 text-xs text-accent-foreground">
          ذكاء اصطناعي
        </span>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Conversation className="h-[360px] min-h-64 rounded-lg border border-border bg-card sm:h-[460px]">
        <ConversationContent className="gap-5 p-3 sm:p-4">
          {!thread.messages.length && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              اكتب سؤالك أو اختر أحد أوامر المذاكرة.
            </p>
          )}
          {thread.messages.map((message) => (
            <Message
              key={message.id}
              from={message.role}
              className={message.role === "user" ? "me-auto" : "ms-auto"}
            >
              <span className="text-[10px] text-muted-foreground">
                {message.role === "assistant" ? (message.metadata.source === "curriculum" ? "المساعد · إجابة من الكتاب المدرسي" : message.metadata.source === "general" ? "المساعد · إجابة ذكية عامة" : "المساعد · رد تجريبي سابق") : "أنت"} ·{" "}
                {new Date(message.metadata.createdAt).toLocaleTimeString("ar", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <MessageContent className="group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground [&_table]:text-xs [&_pre]:max-w-full [&_pre]:overflow-auto">
                <MessageResponse>
                  {message.parts.map((part) => part.text).join("\n")}
                </MessageResponse>
              </MessageContent>
              {!!message.metadata.citations?.length && (
                <div className="flex flex-wrap gap-1.5" aria-label="مصادر الإجابة">
                  {message.metadata.citations.map((citation, index) => (
                    <Button key={`${citation.bookId}-${citation.page}`} variant="outline" size="sm" className="h-auto min-w-0 max-w-full whitespace-normal py-1 text-start text-xs" onClick={() => onOpenCitation(citation)}>
                      <BookOpen className="size-3.5 shrink-0" />
                      <span className="min-w-0 break-words">المصدر {index + 1}: {citation.bookTitle} · صفحة {citation.page}</span>
                    </Button>
                  ))}
                </div>
              )}
              <MessageAction
                label="نسخ الرسالة"
                tooltip="نسخ الرسالة"
                onClick={() => {
                  void navigator.clipboard
                    .writeText(message.parts.map((part) => part.text).join("\n"))
                    .then(
                      () => toast.success("نُسخت الرسالة"),
                      () => toast.error("تعذر النسخ"),
                    );
                }}
              >
                <Copy className="size-3.5" />
              </MessageAction>
            </Message>
          ))}
          {loading && (
            <div role="status">
              <Shimmer>جارٍ التفكير في سؤالك…</Shimmer>
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton aria-label="آخر رسالة" title="آخر رسالة" />
      </Conversation>
      <div className="flex gap-2 overflow-x-auto pb-1" aria-label="أوامر المذاكرة">
        <Button size="sm" className="shrink-0" disabled={loading || blocked || !validContext} onClick={() => setQuizOpen(true)}>
          اختبار أتمتة
        </Button>
        {STUDY_ACTIONS.map((action) => (
          <Button
            key={action.id}
            variant="outline"
            size="sm"
            className="shrink-0"
            disabled={loading || blocked || !validContext}
            onClick={() => { void send(action.label); }}
          >
            {action.label}
          </Button>
        ))}
      </div>
      <PromptInput onSubmit={({ text: input }) => send(input)} className="rounded-lg bg-card">
        <PromptInputTextarea
          ref={textarea}
          aria-label="رسالتك"
          placeholder="اكتب سؤالاً أو نقطة تريد مراجعتها…"
          maxLength={6000}
          value={text}
          onChange={(event) => setText(event.target.value)}
          disabled={blocked || !validContext || loading}
          className="min-h-20 text-sm"
        />
        <PromptInputFooter className="justify-between">
          <span className="text-[10px] text-muted-foreground">
            قد يخطئ المساعد؛ راجع المصادر المذكورة. يتطلب الإنترنت وخدمة الذكاء الاصطناعي.
          </span>
          <PromptInputSubmit
            aria-label="إرسال"
            title="إرسال"
            status={loading ? "submitted" : "ready"}
            disabled={loading || blocked || !validContext || !text.trim()}
            className="shrink-0"
          >
            {!loading && <Send className="size-4" />}
          </PromptInputSubmit>
        </PromptInputFooter>
      </PromptInput>
    </div>
  );
}
