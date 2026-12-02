import { supabase } from "@/integrations/supabase/client";
import { mergeMemory, type MemoryUpdate, type QuizResult } from "./study-models";

// Saved only for signed-in students; guests keep the result in the chat only.
export async function saveQuizResult(result: QuizResult, subjectId: string, topic: string) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return false;
  const subject = await supabase.from("subjects").select("title_ar").eq("id", subjectId).maybeSingle();
  const { error } = await supabase.from("quiz_results").insert({
    user_id: data.session.user.id,
    subject_id: subjectId,
    subject_title: subject.data?.title_ar ?? "",
    topic: topic.slice(0, 200),
    kind: result.kind,
    score: result.score,
    total: result.total,
    review_topics: result.review,
  });
  if (error) console.error("Quiz result save failed", { code: error.code });
  return !error;
}

// Learning memory: owner-only rows (RLS), so another student can never read them.
export async function loadStudyMemory(subjectId: string) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return undefined;
  const [mem, quizzes] = await Promise.all([
    supabase.from("study_memory").select("topic,last_point,struggles,mastered,sessions,updated_at").eq("subject_id", subjectId).order("updated_at", { ascending: false }).limit(8),
    supabase.from("quiz_results").select("topic,score,total,review_topics,created_at").eq("subject_id", subjectId).order("created_at", { ascending: false }).limit(5),
  ]);
  const lines: string[] = [];
  for (const m of mem.data ?? []) {
    lines.push(`- درس «${m.topic}»: آخر نقطة: ${m.last_point || "غير محددة"}${m.struggles.length ? `؛ صعوبات: ${m.struggles.join("، ")}` : ""}${m.mastered.length ? `؛ أتقن: ${m.mastered.join("، ")}` : ""}`);
  }
  for (const q of quizzes.data ?? []) {
    lines.push(`- اختبار «${q.topic}»: ${Number(q.score)} من ${Number(q.total)}${q.review_topics.length ? `؛ يحتاج مراجعة: ${q.review_topics.join("، ")}` : ""}`);
  }
  return lines.length ? lines.join("\n").slice(0, 3000) : undefined;
}

export async function saveStudyMemory(update: MemoryUpdate, subjectId: string) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return false;
  const userId = data.session.user.id;
  const prev = await supabase.from("study_memory").select("id,struggles,mastered,sessions").eq("subject_id", subjectId).eq("topic", update.topic).maybeSingle();
  const merged = mergeMemory(prev.data, update);
  if (prev.data) {
    const { error } = await supabase.from("study_memory").update({ ...merged, last_point: update.lastPoint, sessions: prev.data.sessions + 1, updated_at: new Date().toISOString() }).eq("id", prev.data.id);
    return !error;
  }
  const subject = await supabase.from("subjects").select("title_ar").eq("id", subjectId).maybeSingle();
  const { error } = await supabase.from("study_memory").insert({ user_id: userId, subject_id: subjectId, subject_title: subject.data?.title_ar ?? "", topic: update.topic, last_point: update.lastPoint, ...merged });
  if (error) console.error("Study memory save failed", { code: error.code });
  return !error;
}
