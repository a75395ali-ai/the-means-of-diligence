ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text, ADD COLUMN IF NOT EXISTS governorate text, ADD COLUMN IF NOT EXISTS school_name text;
CREATE UNIQUE INDEX IF NOT EXISTS profiles_phone_unique ON public.profiles(phone) WHERE phone IS NOT NULL;
CREATE OR REPLACE FUNCTION public.validate_student_profile() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF length(trim(NEW.full_name)) < 2 OR length(NEW.full_name) > 120 THEN RAISE EXCEPTION 'الاسم الكامل يجب أن يكون بين حرفين و120 حرفاً'; END IF;
 IF NEW.phone IS NOT NULL AND NEW.phone !~ '^\+9677[0-9]{8}$' THEN RAISE EXCEPTION 'أدخل رقم هاتف يمني صحيحاً'; END IF;
 IF length(COALESCE(NEW.governorate,'')) > 80 OR length(COALESCE(NEW.school_name,'')) > 160 THEN RAISE EXCEPTION 'بيانات المحافظة أو المدرسة أطول من المسموح'; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER validate_student_profile BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.validate_student_profile();
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE selected_grade uuid;
BEGIN
 SELECT id INTO selected_grade FROM public.grades WHERE code = COALESCE(NEW.raw_user_meta_data->>'grade_code','secondary-1') LIMIT 1;
 IF selected_grade IS NULL THEN RAISE EXCEPTION 'الصف الدراسي غير صحيح'; END IF;
 INSERT INTO public.profiles(id,full_name,email,grade_id,preferences,phone,governorate,school_name)
 VALUES(NEW.id,COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'),''),'طالب'),NEW.email,selected_grade,
 CASE WHEN jsonb_typeof(NEW.raw_user_meta_data->'preferences')='object' THEN NEW.raw_user_meta_data->'preferences' ELSE '{}'::jsonb END,
 NULLIF(NEW.raw_user_meta_data->>'phone',''),NULLIF(NEW.raw_user_meta_data->>'governorate',''),NULLIF(NEW.raw_user_meta_data->>'school_name','')) ON CONFLICT(id) DO NOTHING;
 INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'student') ON CONFLICT DO NOTHING;
 RETURN NEW;
END; $$;
CREATE TABLE public.textbook_progress (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 pdf_id uuid NOT NULL REFERENCES public.educational_pdfs(id) ON DELETE CASCADE,
 opened_at timestamptz NOT NULL DEFAULT now(), is_completed boolean NOT NULL DEFAULT false, completed_at timestamptz,
 UNIQUE(user_id,pdf_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.textbook_progress TO authenticated;
GRANT ALL ON public.textbook_progress TO service_role;
ALTER TABLE public.textbook_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY textbook_progress_own ON public.textbook_progress FOR ALL TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;