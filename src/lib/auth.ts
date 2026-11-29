import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const GRADE_OPTIONS = [
  { code: "secondary-1", label: "الأول الثانوي" },
  { code: "secondary-2", label: "الثاني الثانوي" },
  { code: "secondary-3", label: "الثالث الثانوي" },
] as const;

export const studentSignupSchema = z.object({
  firstName: z.string().trim().min(2, "اكتب الاسم الأول").max(60, "الاسم الأول طويل جداً"),
  lastName: z.string().trim().min(2, "اكتب اللقب").max(60, "اللقب طويل جداً"),
  email: z.string().trim().email("أدخل بريداً إلكترونياً صحيحاً").max(255),
  password: z.string().min(8, "كلمة المرور 8 أحرف على الأقل").max(72),
  confirm: z.string(),
  grade: z.enum(["secondary-1", "secondary-2", "secondary-3"], { message: "اختر الصف الدراسي" }),
}).refine((value) => value.password === value.confirm, {
  message: "كلمتا المرور غير متطابقتين",
  path: ["confirm"],
});

export function joinStudentName(firstName: string, lastName: string) {
  return `${firstName.trim()} ${lastName.trim()}`.replace(/\s+/g, " ").trim();
}

export function splitStudentName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return { firstName: parts[0] ?? "", lastName: parts.slice(1).join(" ") };
}

export function useAuthUser() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { setUser(data.user); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  return { user, ready };
}

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id,full_name,email,grade_id,grades(code,name_ar)").eq("id", userId!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}
