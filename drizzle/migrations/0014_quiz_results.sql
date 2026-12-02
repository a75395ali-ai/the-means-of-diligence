CREATE TABLE public.quiz_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  subject_id uuid,
  subject_title text NOT NULL DEFAULT '' CHECK (char_length(subject_title) <= 120),
  topic text NOT NULL DEFAULT '' CHECK (char_length(topic) <= 200),
  kind text NOT NULL DEFAULT 'lesson' CHECK (kind IN ('lesson','ministerial')),
  score numeric NOT NULL CHECK (score >= 0),
  total numeric NOT NULL CHECK (total > 0 AND total <= 100 AND score <= total),
  review_topics text[] NOT NULL DEFAULT '{}' CHECK (cardinality(review_topics) <= 8),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.quiz_results TO authenticated;
GRANT ALL ON public.quiz_results TO service_role;
ALTER TABLE public.quiz_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own quiz results read" ON public.quiz_results FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "own quiz results insert" ON public.quiz_results FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "own quiz results delete" ON public.quiz_results FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE INDEX quiz_results_user_idx ON public.quiz_results (user_id, created_at DESC);