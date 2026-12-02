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
IF old_date<>(r->>'date')::date THEN INSERT INTO public.schedule_adjustments(task_id,user_id,previous_date,new_date,reason,source) VALUES((r->>'existingId')::uuid,uid,old_date,(r->>'date')::date,'إعادة توزيع حسب وقت المذاكرة والاختبارات','future_scheduler'); END IF;
ELSE
INSERT INTO public.study_tasks(user_id,plan_id,title_ar,subject_id,scheduled_date,scheduled_time,estimated_minutes,planner_mode) VALUES(uid,p,r->>'title',(r->>'subjectId')::uuid,(r->>'date')::date,r->>'time',(r->>'minutes')::integer,'smart');
END IF;
END LOOP;
END; $$;
REVOKE ALL ON FUNCTION public.apply_planner_schedule(integer,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.apply_planner_schedule(integer,jsonb) TO authenticated;