GRANT SELECT (id, exam_id, question_order, question_type, question_text, options, points) ON public.exam_questions TO anon;
GRANT ALL ON public.exam_questions TO service_role;