import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export const GRADE_OPTIONS = [
  { code: "secondary-1", label: "الأول الثانوي" },
  { code: "secondary-2", label: "الثاني الثانوي" },
  { code: "secondary-3", label: "الثالث الثانوي" },
] as const;

export function normalizeYemeniPhone(input: string) {
  const digits = input.replace(/[^\d+]/g, "").replace(/^00/, "+");
  const local = digits.replace(/^\+?967/, "");
  return /^7\d{8}$/.test(local) ? `+967${local}` : null;
}

export function useAuthUser() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { setUser(data.user); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  return { user, ready };
}

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id,full_name,email,phone,governorate,school_name,grade_id,grades(code,name_ar)").eq("id", userId!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}