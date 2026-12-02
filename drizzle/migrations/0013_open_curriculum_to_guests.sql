GRANT SELECT ON public.grades, public.subjects, public.units, public.educational_pdfs, public.curriculum_pages TO anon;
GRANT EXECUTE ON FUNCTION public.search_curriculum_pages(uuid,uuid,uuid,text[],integer) TO anon;
CREATE POLICY grades_select_guest ON public.grades FOR SELECT TO anon USING (true);
CREATE POLICY subjects_select_guest ON public.subjects FOR SELECT TO anon USING (true);
CREATE POLICY units_select_guest ON public.units FOR SELECT TO anon USING (true);
CREATE POLICY curriculum_pages_select_guest ON public.curriculum_pages FOR SELECT TO anon USING (true);