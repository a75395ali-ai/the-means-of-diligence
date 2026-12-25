import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deliverQuizBatch, QUIZ_REQUEST_TIMEOUT_MS, type DeliveryFailure } from "@/lib/quiz-delivery";
import { callStudyModel, retryAfterMilliseconds } from "@/lib/study-ai.server";

type Reply = { ok?: boolean } & DeliveryFailure;
const success = { ok: true, message: "" };
const options = () => ({ clock: { current: null as number | null }, active: () => true, status: vi.fn(), failure: (reply: Reply) => reply.ok ? null : reply });

describe("تنظيم إرسال دفعات الاختبار", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(100000); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

  it("يفصل ست ثوان بين الدفعات، بما فيها النشاط المقالي", async () => {
    const state = options();
    const request = vi.fn().mockResolvedValue(success);
    await deliverQuizBatch(request, state);
    const second = deliverQuizBatch(request, state);
    await vi.advanceTimersByTimeAsync(5999);
    expect(request).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await second;
    expect(request).toHaveBeenCalledTimes(2);
  });
  it("يحترم مدة المزود ثم يعيد المحاولة تلقائياً دون فقدان الدفعة", async () => {
    const state = options();
    const request = vi.fn().mockResolvedValueOnce({ message: "حد مؤقت", rateLimited: true, retryAfterMs: 25000 }).mockResolvedValue(success);
    const pending = deliverQuizBatch(request, state);
    await vi.advanceTimersByTimeAsync(24999);
    expect(request).toHaveBeenCalledTimes(1);
    expect(state.status).toHaveBeenCalledWith(expect.stringContaining("إعادة المحاولة تلقائياً"));
    await vi.advanceTimersByTimeAsync(1);
    expect(await pending).toEqual(success);
  });
  it("يتوقف بعد ثلاث محاولات عند استمرار الحد ولا يدور بلا نهاية", async () => {
    const request = vi.fn().mockResolvedValue({ message: "حد مؤقت", rateLimited: true });
    const pending = deliverQuizBatch(request, options());
    const rejected = expect(pending).rejects.toThrow("حد مؤقت");
    await vi.advanceTimersByTimeAsync(45000);
    await rejected;
    expect(request).toHaveBeenCalledTimes(3);
  });
  it("لا يختصر فترة حظر طويلة ولا يعيد الإرسال خلالها", async () => {
    const request = vi.fn().mockResolvedValue({ message: "حد مؤقت", rateLimited: true, retryAfterMs: 120000 });
    const state = options();
    await expect(deliverQuizBatch(request, state)).rejects.toThrow("120 ثانية");
    await expect(deliverQuizBatch(request, state)).rejects.toThrow("120 ثانية");
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("يعرض فشل المهلة دون إطلاق طلب مكرر تلقائياً", async () => {
    const request = vi.fn(() => new Promise<Reply>(() => {}));
    const pending = deliverQuizBatch(request, options());
    const rejected = expect(pending).rejects.toThrow("انتهت مهلة");
    await vi.advanceTimersByTimeAsync(QUIZ_REQUEST_TIMEOUT_MS);
    await rejected;
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("لا يرسل طلباً جديداً بعد إغلاق الاختبار خلال الانتظار", async () => {
    let active = true;
    const request = vi.fn().mockResolvedValue(success);
    const state = { ...options(), clock: { current: Date.now() }, active: () => active };
    const pending = deliverQuizBatch(request, state);
    const rejected = expect(pending).rejects.toThrow("أُلغيت");
    active = false;
    await vi.advanceTimersByTimeAsync(6000);
    await rejected;
    expect(request).not.toHaveBeenCalled();
  });
  it("يقرأ Retry-After بالثواني أو التاريخ ولا يقبل قيمة تالفة", () => {
    expect(retryAfterMilliseconds("30")).toBe(30000);
    expect(retryAfterMilliseconds(new Date(125000).toUTCString(), 100000)).toBe(25000);
    expect(retryAfterMilliseconds("invalid")).toBe(0);
  });
  it("يحفظ حد Groq المؤقت حتى لو فشلت الخدمة الاحتياطية", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-only");
    vi.stubEnv("GEMINI_API_KEY", "test-only");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 429, headers: { "Retry-After": "25" } }))
      .mockResolvedValueOnce(new Response("", { status: 429 }))
      .mockResolvedValueOnce(new Response("", { status: 429 }))
      .mockResolvedValueOnce(new Response("", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await callStudyModel([], 100)).toMatchObject({ status: 429, retryAfterMs: 25000 });
    expect(fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init?.body)).model)).toEqual([
      "openai/gpt-oss-120b",
      "qwen/qwen3.8-27b",
      "openai/gpt-oss-20b",
      "gemini-flash-latest",
    ]);
  });
  it("يلغي الطلب المتعثر بعد عشرين ثانية بدلاً من الانتظار المفتوح", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-only");
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn((_url: string, init: RequestInit) => new Promise<Response>((_, reject) => {
      init.signal?.addEventListener("abort", () => reject(new Error("aborted")));
    }));
    vi.stubGlobal("fetch", fetchMock);
    const pending = callStudyModel([], 100);
    await vi.advanceTimersByTimeAsync(60000);
    expect(await pending).not.toHaveProperty("text");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});