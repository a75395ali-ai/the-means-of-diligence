CREATE TABLE public.study_memory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  subject_id uuid NOT NULL,
  subject_title text NOT NULL DEFAULT '' CHECK (char_length(subject_title) <= 120),
  topic text NOT NULL CHECK (char_length(topic) BETWEEN 1 AND 200),
  last_point text NOT NULL DEFAULT '' CHECK (char_length(last_point) <= 300),
  struggles text[] NOT NULL DEFAULT '{}' CHECK (cardinality(struggles) <= 10),
  mastered text[] NOT NULL DEFAULT '{}' CHECK (cardinality(mastered) <= 10),
  sessions integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, subject_id, topic)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_memory TO authenticated;
GRANT ALL ON public.study_memory TO service_role;
ALTER TABLE public.study_memory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own memory read" ON public.study_memory FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "own memory insert" ON public.study_memory FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "own memory update" ON public.study_memory FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "own memory delete" ON public.study_memory FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE INDEX study_memory_user_idx ON public.study_memory (user_id, updated_at DESC);