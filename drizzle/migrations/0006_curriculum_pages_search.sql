CREATE OR REPLACE FUNCTION public.normalize_ar(_t text)
RETURNS text LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = public AS $$
  SELECT regexp_replace(
    translate(regexp_replace(lower(coalesce(_t, '')), '[ً-ٰٟـ]', '', 'g'), 'أإآىة', 'اااي' || 'ه'),
    '(^|\s)(وال|بال|فال|كال|لل|ال)', '\1', 'g')
$$;

CREATE TABLE public.curriculum_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.educational_pdfs(id) ON DELETE CASCADE,
  grade_id uuid NOT NULL REFERENCES public.grades(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  page_number integer NOT NULL CHECK (page_number > 0),
  content text NOT NULL,
  extraction_method text NOT NULL DEFAULT 'ocr' CHECK (extraction_method IN ('ocr', 'text-layer', 'manual')),
  search tsvector GENERATED ALWAYS AS (to_tsvector('simple', public.normalize_ar(content))) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (book_id, page_number)
);
CREATE INDEX curriculum_pages_search_idx ON public.curriculum_pages USING gin (search);
CREATE INDEX curriculum_pages_grade_subject_idx ON public.curriculum_pages (grade_id, subject_id);
CREATE INDEX curriculum_pages_subject_idx ON public.curriculum_pages (subject_id);

GRANT SELECT ON public.curriculum_pages TO authenticated;
GRANT ALL ON public.curriculum_pages TO service_role;
ALTER TABLE public.curriculum_pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY curriculum_pages_read_signed_in ON public.curriculum_pages FOR SELECT TO authenticated USING (true);
CREATE POLICY curriculum_pages_admin_all ON public.curriculum_pages FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER curriculum_pages_updated_at BEFORE UPDATE ON public.curriculum_pages FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.search_curriculum_pages(_grade_id uuid, _subject_id uuid, _book_id uuid, _terms text[], _limit integer DEFAULT 4)
RETURNS TABLE (book_id uuid, book_title text, page_number integer, content text, rank real)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH q AS (
    SELECT string_agg(nullif(plainto_tsquery('simple', public.normalize_ar(t))::text, ''), ' | ')::tsquery AS query
    FROM unnest(_terms[1:12]) AS t
  )
  SELECT c.book_id, b.title_ar, c.page_number, left(c.content, 1800), ts_rank_cd(c.search, q.query)
  FROM public.curriculum_pages c JOIN public.educational_pdfs b ON b.id = c.book_id, q
  WHERE q.query IS NOT NULL AND c.grade_id = _grade_id AND c.subject_id = _subject_id
    AND (_book_id IS NULL OR c.book_id = _book_id) AND c.search @@ q.query
  ORDER BY 5 DESC, c.page_number
  LIMIT least(greatest(coalesce(_limit, 4), 1), 6)
$$;
REVOKE ALL ON FUNCTION public.search_curriculum_pages(uuid, uuid, uuid, text[], integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.search_curriculum_pages(uuid, uuid, uuid, text[], integer) TO authenticated, service_role;

-- One-time loader for OCR page text; removed by the following migration once the pages are loaded.
CREATE OR REPLACE FUNCTION public.import_curriculum_pages(_token text, _rows jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE inserted integer;
BEGIN
  IF encode(extensions.digest(_token, 'sha256'), 'hex') <> 'cacd95567eda2f3889f15f35cbb9952e63ece6665e75ff203585f26abda9580d' THEN RAISE EXCEPTION 'not allowed'; END IF;
  INSERT INTO public.curriculum_pages (book_id, grade_id, subject_id, page_number, content, extraction_method)
  SELECT (r->>'book')::uuid, b.grade_id, b.subject_id, (r->>'page')::int, r->>'text', 'ocr'
  FROM jsonb_array_elements(_rows) r JOIN public.educational_pdfs b ON b.id = (r->>'book')::uuid
  WHERE b.grade_id IS NOT NULL AND b.subject_id IS NOT NULL
  ON CONFLICT (book_id, page_number) DO UPDATE SET content = excluded.content;
  GET DIAGNOSTICS inserted = ROW_COUNT;
  RETURN inserted;
END $$;
REVOKE ALL ON FUNCTION public.import_curriculum_pages(text, jsonb) FROM public;
GRANT EXECUTE ON FUNCTION public.import_curriculum_pages(text, jsonb) TO anon;