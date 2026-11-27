CREATE OR REPLACE FUNCTION public.handle_updated_at() RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;

CREATE TYPE public.app_role AS ENUM ('admin','student');
CREATE TABLE public.user_roles (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL, UNIQUE(user_id, role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user_roles_select_own" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT public.has_role(auth.uid(), 'admin') $$;

CREATE TABLE public.grades (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), code TEXT NOT NULL UNIQUE, name_ar TEXT NOT NULL, sort_order INTEGER NOT NULL DEFAULT 1, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
INSERT INTO public.grades (code, name_ar, sort_order) VALUES ('secondary-1','الأول الثانوي',1),('secondary-2','الثاني الثانوي',2),('secondary-3','الثالث الثانوي',3) ON CONFLICT (code) DO NOTHING;
CREATE TABLE public.subjects (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), grade_id UUID NOT NULL REFERENCES public.grades(id) ON DELETE CASCADE, title_ar TEXT NOT NULL, slug TEXT, sort_order INTEGER NOT NULL DEFAULT 1, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE (grade_id, title_ar));
CREATE TABLE public.units (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE, title_ar TEXT NOT NULL, unit_order INTEGER NOT NULL DEFAULT 1, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE (subject_id, unit_order));
CREATE TABLE public.lessons (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), unit_id UUID NOT NULL REFERENCES public.units(id) ON DELETE CASCADE, title_ar TEXT NOT NULL, summary_ar TEXT, estimated_minutes INTEGER NOT NULL DEFAULT 30 CHECK (estimated_minutes > 0), lesson_order INTEGER NOT NULL DEFAULT 1, is_published BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE (unit_id, lesson_order));
CREATE TABLE public.educational_pdfs (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE, unit_id UUID REFERENCES public.units(id) ON DELETE CASCADE, title_ar TEXT NOT NULL, storage_bucket TEXT NOT NULL DEFAULT 'educational-pdfs', storage_path TEXT NOT NULL, file_size_bytes BIGINT CHECK (file_size_bytes IS NULL OR file_size_bytes >= 0), version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), CHECK (lesson_id IS NOT NULL OR unit_id IS NOT NULL));

CREATE TABLE public.profiles (id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, full_name TEXT NOT NULL, email TEXT, grade_id UUID REFERENCES public.grades(id) ON DELETE SET NULL, preferences JSONB NOT NULL DEFAULT '{}'::jsonb, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE default_grade_id UUID;
BEGIN
  SELECT id INTO default_grade_id FROM public.grades WHERE code = COALESCE(NEW.raw_user_meta_data->>'grade_code','secondary-1') LIMIT 1;
  INSERT INTO public.profiles (id, full_name, email, grade_id, preferences)
  VALUES (NEW.id, COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'),''),'طالب'), NEW.email, default_grade_id,
    CASE WHEN jsonb_typeof(NEW.raw_user_meta_data->'preferences') = 'object' THEN NEW.raw_user_meta_data->'preferences' ELSE '{}'::jsonb END)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student') ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.exams (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), grade_id UUID NOT NULL REFERENCES public.grades(id) ON DELETE CASCADE, subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE, exam_year INTEGER NOT NULL CHECK (exam_year BETWEEN 1950 AND 2100), title_ar TEXT NOT NULL, duration_minutes INTEGER CHECK (duration_minutes IS NULL OR duration_minutes > 0), pdf_storage_path TEXT, is_published BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE public.exam_questions (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE, question_order INTEGER NOT NULL DEFAULT 1, question_type TEXT NOT NULL DEFAULT 'mcq' CHECK (question_type IN ('mcq','true_false','short_answer','essay')), question_text TEXT NOT NULL, options JSONB, correct_answer TEXT NOT NULL, model_solution TEXT, explanation TEXT, points NUMERIC(6,2) NOT NULL DEFAULT 1.0 CHECK (points > 0), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE (exam_id, question_order));

CREATE TABLE public.study_plans (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, title_ar TEXT NOT NULL, start_date DATE NOT NULL, end_date DATE NOT NULL, status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','completed','archived')), local_id TEXT, client_updated_at TIMESTAMPTZ, sync_status TEXT NOT NULL DEFAULT 'synced' CHECK (sync_status IN ('pending','synced','conflict')), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), CHECK (end_date >= start_date));
CREATE TABLE public.study_tasks (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), plan_id UUID NOT NULL REFERENCES public.study_plans(id) ON DELETE CASCADE, user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL, title_ar TEXT NOT NULL, scheduled_date DATE NOT NULL, estimated_minutes INTEGER NOT NULL DEFAULT 30 CHECK (estimated_minutes > 0), is_completed BOOLEAN NOT NULL DEFAULT FALSE, completed_at TIMESTAMPTZ, local_id TEXT, client_updated_at TIMESTAMPTZ, sync_status TEXT NOT NULL DEFAULT 'synced' CHECK (sync_status IN ('pending','synced','conflict')), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE public.schedule_adjustments (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), task_id UUID NOT NULL REFERENCES public.study_tasks(id) ON DELETE CASCADE, user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, previous_date DATE NOT NULL, new_date DATE NOT NULL, reason TEXT, source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','catch_up_rule','future_scheduler')), adjusted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE public.lesson_progress (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE, is_completed BOOLEAN NOT NULL DEFAULT FALSE, completion_percentage SMALLINT NOT NULL DEFAULT 0 CHECK (completion_percentage BETWEEN 0 AND 100), completed_at TIMESTAMPTZ, local_id TEXT, client_updated_at TIMESTAMPTZ, sync_status TEXT NOT NULL DEFAULT 'synced' CHECK (sync_status IN ('pending','synced','conflict')), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE (user_id, lesson_id));
CREATE TABLE public.exam_attempts (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE, score NUMERIC(8,2) NOT NULL DEFAULT 0, max_score NUMERIC(8,2) NOT NULL DEFAULT 0, answered_count INTEGER NOT NULL DEFAULT 0 CHECK (answered_count >= 0), total_questions INTEGER NOT NULL DEFAULT 0 CHECK (total_questions >= 0), submitted_at TIMESTAMPTZ, local_id TEXT, client_updated_at TIMESTAMPTZ, sync_status TEXT NOT NULL DEFAULT 'synced' CHECK (sync_status IN ('pending','synced','conflict')), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE public.exam_attempt_answers (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), attempt_id UUID NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE, question_id UUID NOT NULL REFERENCES public.exam_questions(id) ON DELETE CASCADE, user_answer TEXT, is_correct BOOLEAN, earned_points NUMERIC(6,2) NOT NULL DEFAULT 0, answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE (attempt_id, question_id));
CREATE TABLE public.study_logs (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL, duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0), study_date DATE NOT NULL DEFAULT CURRENT_DATE, notes TEXT, local_id TEXT, client_updated_at TIMESTAMPTZ, sync_status TEXT NOT NULL DEFAULT 'synced' CHECK (sync_status IN ('pending','synced','conflict')), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());

CREATE INDEX idx_subjects_grade_id ON public.subjects(grade_id);
CREATE INDEX idx_units_subject_id ON public.units(subject_id);
CREATE INDEX idx_lessons_unit_id ON public.lessons(unit_id);
CREATE INDEX idx_educational_pdfs_lesson_id ON public.educational_pdfs(lesson_id);
CREATE INDEX idx_educational_pdfs_unit_id ON public.educational_pdfs(unit_id);
CREATE INDEX idx_profiles_grade_id ON public.profiles(grade_id);
CREATE INDEX idx_exams_grade_subject_year ON public.exams(grade_id, subject_id, exam_year);
CREATE INDEX idx_exam_questions_exam_id ON public.exam_questions(exam_id);
CREATE INDEX idx_study_plans_user_id ON public.study_plans(user_id);
CREATE INDEX idx_study_tasks_user_date ON public.study_tasks(user_id, scheduled_date);
CREATE INDEX idx_study_tasks_plan_id ON public.study_tasks(plan_id);
CREATE INDEX idx_schedule_adjustments_user_id ON public.schedule_adjustments(user_id);
CREATE INDEX idx_lesson_progress_user_id ON public.lesson_progress(user_id);
CREATE INDEX idx_exam_attempts_user_exam ON public.exam_attempts(user_id, exam_id);
CREATE INDEX idx_study_logs_user_date ON public.study_logs(user_id, study_date);

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['grades','subjects','units','lessons','educational_pdfs','profiles','exams','exam_questions','study_plans','study_tasks','lesson_progress','exam_attempts','study_logs'] LOOP
    EXECUTE format('CREATE TRIGGER set_updated_at_%1$s BEFORE UPDATE ON public.%1$I FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at()', t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['grades','subjects','units','lessons','exams','exam_questions'] LOOP
    EXECUTE format('GRANT SELECT ON public.%I TO anon', t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['grades','subjects','units','lessons','educational_pdfs','profiles','exams','exam_questions','study_plans','study_tasks','schedule_adjustments','lesson_progress','exam_attempts','exam_attempt_answers','study_logs'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

CREATE POLICY "grades_select_all" ON public.grades FOR SELECT USING (TRUE);
CREATE POLICY "grades_admin_all" ON public.grades FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "subjects_select_all" ON public.subjects FOR SELECT USING (TRUE);
CREATE POLICY "subjects_admin_all" ON public.subjects FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "units_select_all" ON public.units FOR SELECT USING (TRUE);
CREATE POLICY "units_admin_all" ON public.units FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "lessons_select_published_or_admin" ON public.lessons FOR SELECT USING (is_published = TRUE OR public.is_admin());
CREATE POLICY "lessons_admin_all" ON public.lessons FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "pdfs_select_authenticated" ON public.educational_pdfs FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "pdfs_admin_all" ON public.educational_pdfs FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "exams_select_published_or_admin" ON public.exams FOR SELECT USING (is_published = TRUE OR public.is_admin());
CREATE POLICY "exams_admin_all" ON public.exams FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "exam_questions_select_published_or_admin" ON public.exam_questions FOR SELECT USING (public.is_admin() OR EXISTS (SELECT 1 FROM public.exams e WHERE e.id = exam_questions.exam_id AND e.is_published = TRUE));
CREATE POLICY "exam_questions_admin_all" ON public.exam_questions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "profiles_select_own_or_admin" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id OR public.is_admin()) WITH CHECK (auth.uid() = id OR public.is_admin());

CREATE POLICY "study_plans_owner_or_admin" ON public.study_plans FOR ALL TO authenticated USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "study_tasks_owner_or_admin" ON public.study_tasks FOR ALL TO authenticated USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "schedule_adjustments_owner_or_admin" ON public.schedule_adjustments FOR ALL TO authenticated USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "lesson_progress_owner_or_admin" ON public.lesson_progress FOR ALL TO authenticated USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "exam_attempts_owner_or_admin" ON public.exam_attempts FOR ALL TO authenticated USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "exam_attempt_answers_owner_or_admin" ON public.exam_attempt_answers FOR ALL TO authenticated
  USING (public.is_admin() OR EXISTS (SELECT 1 FROM public.exam_attempts ea WHERE ea.id = exam_attempt_answers.attempt_id AND ea.user_id = auth.uid()))
  WITH CHECK (public.is_admin() OR EXISTS (SELECT 1 FROM public.exam_attempts ea WHERE ea.id = exam_attempt_answers.attempt_id AND ea.user_id = auth.uid()));
CREATE POLICY "study_logs_owner_or_admin" ON public.study_logs FOR ALL TO authenticated USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());