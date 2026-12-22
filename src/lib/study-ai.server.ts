// Shared model call for study answers and generated quizzes: Groq first, Gemini last (owner's free-tier choice).
type ChatMessage = { role: string; content: string };

export async function callStudyModel(messages: ChatMessage[], maxTokens: number) {
  const groqKey = process.env["GROQ_API_KEY"];
  const geminiKey = process.env["GEMINI_API_KEY"];
  if (!groqKey && !geminiKey) return { configured: false as const, status: 0 };
  const providers = [
    ...(groqKey ? [
      { url: "https://api.groq.com/openai/v1/chat/completions", key: groqKey, model: "openai/gpt-oss-120b", extra: { reasoning_effort: "low" } },
      { url: "https://api.groq.com/openai/v1/chat/completions", key: groqKey, model: "qwen/qwen3.8-27b", extra: { reasoning_format: "hidden" } },
    ] : []),
    ...(geminiKey ? [
      { url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", key: geminiKey, model: "gemini-flash-latest", extra: { reasoning_effort: "low" } },
    ] : []),
  ];
  let status = 0;
  for (const provider of providers) {
    try {
      const res = await fetch(provider.url, {
        method: "POST",
        headers: { Authorization: `Bearer ${provider.key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: provider.model, messages, max_tokens: maxTokens, temperature: 0.3, ...provider.extra }),
      });
      status = res.status;
      if (!res.ok) {
        console.error("AI request failed", { status: res.status, model: provider.model });
        continue;
      }
      const json = (await res.json()) as { choices?: { finish_reason?: string; message?: { content?: string } }[] };
      const choice = json.choices?.[0];
      const text = choice?.message?.content?.trim() ?? "";
      if (!text) continue;
      return { configured: true as const, status, text, incomplete: choice?.finish_reason === "length" };
    } catch {
      console.error("AI network failure", { model: provider.model });
    }
  }
  return { configured: true as const, status };
}

export function studyModelError(status: number) {
  if (status === 429) return "وصل المساعد إلى حد الاستخدام المجاني مؤقتاً. حاول بعد قليل.";
  if (status === 401 || status === 403) return "مفتاح تشغيل المساعد غير صالح؛ يلزم تحديثه بواسطة صاحب المنصة.";
  return "تعذر الحصول على إجابة الآن. سؤالك محفوظ؛ تحقق من الاتصال وحاول لاحقاً.";
}
