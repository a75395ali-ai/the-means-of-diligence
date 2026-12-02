CREATE TABLE public.planner_settings (user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE, settings jsonb NOT NULL DEFAULT '{}'::jsonb, revision integer NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE,DELETE ON public.planner_settings TO authenticated;
GRANT ALL ON public.planner_settings TO service_role;
ALTER TABLE public.planner_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY planner_settings_owner ON public.planner_settings FOR ALL TO authenticated USING (auth.uid()=user_id) WITH CHECK (auth.uid()=user_id);
ALTER TABLE public.study_tasks ADD COLUMN subject_id uuid REFERENCES public.subjects(id), ADD COLUMN scheduled_time text NOT NULL DEFAULT '17:00', ADD COLUMN planner_mode text NOT NULL DEFAULT 'manual';
CREATE OR REPLACE FUNCTION public.planner_task_revision() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$ BEGIN UPDATE public.planner_settings SET revision=revision+1,updated_at=now() WHERE user_id=COALESCE(NEW.user_id,OLD.user_id); RETURN COALESCE(NEW,OLD); END; $$;
CREATE TRIGGER planner_task_revision AFTER INSERT OR UPDATE OR DELETE ON public.study_tasks FOR EACH ROW EXECUTE FUNCTION public.planner_task_revision();
CREATE OR REPLACE FUNCTION public.apply_planner_schedule(_revision integer, _rows jsonb) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE r jsonb; uid uuid := auth.uid(); p uuid; current_revision integer; old_date date;
BEGIN
IF uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
SELECT revision INTO current_revision FROM public.planner_settings WHERE user_id=uid FOR UPDATE;
IF current_revision IS DISTINCT FROM _revision THEN RAISE EXCEPTION 'Planner changed; reload and retry'; END IF;
IF jsonb_typeof(_rows)<>'array' OR jsonb_array_length(_rows)>250 THEN RAISE EXCEPTION 'Invalid schedule'; END IF;
SELECT id INTO p FROM public.study_plans WHERE user_id=uid AND local_id='planner-smart-v1' LIMIT 1;
IF p IS NULL THEN INSERT INTO public.study_plans(user_id,title_ar,start_date,end_date,local_id) VALUES(uid,'جدولي الذكي',current_date,current_date+30,'planner-smart-v1') RETURNING id INTO p; END IF;
FOR r IN SELECT value FROM jsonb_array_elements(_rows) LOOP
IF r->>'existingId' IS NOT NULL THEN
SELECT scheduled_date INTO old_date FROM public.study_tasks WHERE id=(r->>'existingId')::uuid AND user_id=uid AND planner_mode='smart' AND NOT is_completed FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Task changed'; END IF;
UPDATE public.study_tasks SET scheduled_date=(r->>'date')::date,scheduled_time=r->>'time' WHERE id=(r->>'existingId')::uuid AND user_id=uid;
IF old_date<>(r->>'date')::date THEN INSERT INTO public.schedule_adjustments(task_id,user_id,previous_date,new_date,reason,source) VALUES((r->>'existingId')::uuid,uid,old_date,(r->>'date')::date,'إعادة توزيع حسب وقت المذاكرة والاختبارات','ai'); END IF;
ELSE
INSERT INTO public.study_tasks(user_id,plan_id,title_ar,subject_id,scheduled_date,scheduled_time,estimated_minutes,planner_mode) VALUES(uid,p,r->>'title',(r->>'subjectId')::uuid,(r->>'date')::date,r->>'time',(r->>'minutes')::integer,'smart');
END IF;
END LOOP;
END; $$;
REVOKE ALL ON FUNCTION public.apply_planner_schedule(integer,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.apply_planner_schedule(integer,jsonb) TO authenticated;
REVOKE ALL ON FUNCTION public.planner_task_revision() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.planner_task_revision() TO authenticated;