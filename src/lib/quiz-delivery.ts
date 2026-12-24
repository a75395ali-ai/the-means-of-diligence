// Per quiz session only; never a server-wide queue or a shared in-flight promise.
export const QUIZ_GAP_MS = 6000;
export const QUIZ_REQUEST_TIMEOUT_MS = 75000;
export type DeliveryFailure = { message: string; rateLimited?: boolean; retryAfterMs?: number };
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function deliverQuizBatch<T>(request: () => Promise<T>, options: {
  clock: { current: number | null; notBefore?: number };
  active: () => boolean;
  status: (message: string) => void;
  failure: (result: T) => DeliveryFailure | null;
}) {
  let delay = Math.max(0, (options.clock.notBefore ?? 0) - Date.now(), options.clock.current === null ? 0 : options.clock.current + QUIZ_GAP_MS - Date.now());
  if (delay > 60000) throw new Error(`حد الاستخدام مؤقت؛ يلزم الانتظار ${Math.ceil(delay / 1000)} ثانية قبل إعادة المحاولة.`);
  for (let attempt = 0; attempt < 3; attempt++) {
    if (!options.active()) throw new Error("أُلغيت عملية التجهيز.");
    if (delay > 0) {
      options.status(`انتظار ${Math.ceil(delay / 1000)} ثانية قبل ${attempt ? "إعادة المحاولة تلقائياً" : "تجهيز الدفعة التالية"}…`);
      await wait(delay);
      if (!options.active()) throw new Error("أُلغيت عملية التجهيز.");
    }
    options.status(attempt ? `جارٍ إعادة المحاولة تلقائياً (${attempt + 1} من 3)…` : "جارٍ تجهيز الأسئلة…");
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failure: DeliveryFailure;
    try {
      const result = await Promise.race([
        request(),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("انتهت مهلة تجهيز الدفعة. أسئلتك وإجاباتك الجاهزة لم تُحذف؛ أعد المحاولة.")), QUIZ_REQUEST_TIMEOUT_MS); }),
      ]);
      const problem = options.failure(result);
      if (!problem) { options.clock.notBefore = 0; return result; }
      failure = problem;
    } catch (error) {
      // Do not automatically duplicate a request whose response was lost or timed out.
      throw new Error(error instanceof Error ? error.message : "تعذر الاتصال. أسئلتك وإجاباتك محفوظة في الاختبار الحالي؛ أعد المحاولة.");
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      options.clock.current = Date.now();
    }
    delay = failure.rateLimited ? Math.max(15000 * (attempt + 1), failure.retryAfterMs ?? 0) : QUIZ_GAP_MS;
    options.clock.notBefore = Date.now() + delay;
    if (attempt === 2) throw new Error(failure.message);
    if (delay > 60000) throw new Error(`${failure.message} يلزم الانتظار ${Math.ceil(delay / 1000)} ثانية قبل إعادة المحاولة.`);
  }
  throw new Error("تعذر تجهيز الأسئلة الآن.");
}