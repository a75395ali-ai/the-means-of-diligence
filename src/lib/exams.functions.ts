import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { canTakeExam, scoreExam } from "./education-rules";

export const submitExam = createServerFn({ method: "POST" })
  .inputValidator(z.object({ examId: z.string().uuid(), answers: z.record(z.string().uuid(), z.string().max(2000)).refine((x) => Object.keys(x).length <= 500) }))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("تعذر الاتصال بخدمة التصحيح");
    const publicClient = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } } });
    const { data: exam, error } = await publicClient.from("exams").select("id,grade_id,is_published").eq("id", data.examId).eq("is_published", true).maybeSingle();
    if (error || !exam) throw new Error("هذا الاختبار غير متاح");
    const { data: grade } = await publicClient.from("grades").select("code").eq("id", exam.grade_id).maybeSingle();
    if (!grade || !canTakeExam(grade.code)) throw new Error("الحل الإلكتروني متاح للثالث الثانوي فقط حالياً");
    // Answer keys are privileged grading data. Only read keys for the publicly
    // available exam validated above; return corrections only after submission.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: questions, error: questionError } = await supabaseAdmin.from("exam_questions").select("id,question_type,correct_answer,points,explanation,model_solution").eq("exam_id", exam.id).order("question_order");
    if (questionError || !questions?.length || questions.some((q) => !["mcq", "true_false"].includes(q.question_type) || !q.correct_answer.trim() || q.points <= 0)) throw new Error("لم تُضف أسئلة هذا الاختبار وإجاباته المعتمدة بعد");
    if (Object.keys(data.answers).some((id) => !questions.some((q) => q.id === id))) throw new Error("توجد إجابات لا تنتمي لهذا الاختبار");
    return scoreExam(questions, data.answers);
  });