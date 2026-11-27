import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const ICON_BY_SLUG: Record<string, string> = {
  quran: "BookOpen", islamic: "Moon", arabic: "PenLine", english: "Languages",
  math: "Sigma", physics: "Atom", chemistry: "FlaskConical", biology: "Leaf",
};

export const gradesQuery = queryOptions({
  queryKey: ["grades"],
  queryFn: async () => {
    const { data, error } = await supabase.from("grades").select("id,code,name_ar,sort_order").order("sort_order");
    if (error) throw error;
    return data;
  },
});

export const subjectsQuery = queryOptions({
  queryKey: ["subjects"],
  queryFn: async () => {
    const { data, error } = await supabase.from("subjects").select("id,grade_id,title_ar,slug,sort_order").order("sort_order");
    if (error) throw error;
    return data;
  },
});

export const examsQuery = queryOptions({
  queryKey: ["exams"],
  queryFn: async () => {
    const { data, error } = await supabase.from("exams")
      .select("id,grade_id,subject_id,exam_year,title_ar,pdf_storage_path")
      .order("exam_year", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export type ExamFile = { id: string; grade_id: string; subject_id: string; exam_year: number; title_ar: string; pdf_storage_path: string | null };
export const isBank = (title: string) => title.includes("بنك");
export const drivePreview = (id: string) => `https://drive.google.com/file/d/${id}/preview`;
export const driveDownload = (id: string) => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
