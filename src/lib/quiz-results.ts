import { supabase } from "@/integrations/supabase/client";
import type { QuizResult } from "./study-models";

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
