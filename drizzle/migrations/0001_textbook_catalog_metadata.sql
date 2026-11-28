ALTER TABLE public.educational_pdfs ADD COLUMN IF NOT EXISTS grade_id uuid REFERENCES public.grades(id), ADD COLUMN IF NOT EXISTS subject_id uuid REFERENCES public.subjects(id), ADD COLUMN IF NOT EXISTS source_url text, ADD COLUMN IF NOT EXISTS page_count integer, ADD COLUMN IF NOT EXISTS text_searchable boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS cover_url text;
GRANT SELECT ON public.educational_pdfs TO anon;
CREATE POLICY textbooks_public_read ON public.educational_pdfs FOR SELECT TO anon USING (subject_id IS NOT NULL AND grade_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS educational_pdfs_subject_idx ON public.educational_pdfs(subject_id);
