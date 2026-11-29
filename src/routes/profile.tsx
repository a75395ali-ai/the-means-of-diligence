import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/ui";
import { GRADE_OPTIONS, joinStudentName, splitStudentName, useAuthUser, useProfile } from "@/lib/auth";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "ملفي الشخصي | وسيلة الاجتهاد" }, { name: "description", content: "عرض وتعديل اسم الطالب وصفه الدراسي" }, { property: "og:title", content: "ملفي الشخصي" }, { property: "og:description", content: "عرض وتعديل اسم الطالب وصفه الدراسي" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ProfilePage,
});

const field = "w-full rounded-xl border border-input bg-card px-4 py-3 text-sm";

function ProfilePage() {
  const { user, ready } = useAuthUser();
  const profile = useProfile(user?.id);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [f, setF] = useState({ firstName: "", lastName: "", grade: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile.data) setF({ ...splitStudentName(profile.data.full_name), grade: profile.data.grades?.code ?? "" });
  }, [profile.data]);

  if (!ready) return <p>جارٍ التحميل…</p>;
  if (!user) return <div className="card-surface p-5 text-center"><p>سجّل الدخول لعرض ملفك الشخصي.</p><Button asChild className="mt-3"><Link to="/auth">تسجيل الدخول</Link></Button></div>;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (f.firstName.trim().length < 2 || f.lastName.trim().length < 2) return void toast.error("اكتب الاسم الأول واللقب");
    if (!GRADE_OPTIONS.some((grade) => grade.code === f.grade)) return void toast.error("اختر الصف الدراسي");
    setBusy(true);
    const { data: grade, error: gradeError } = await supabase.from("grades").select("id").eq("code", f.grade).maybeSingle();
    if (gradeError || !grade) {
      setBusy(false);
      return void toast.error("تعذر تحديد الصف الدراسي");
    }
    const { error } = await supabase.from("profiles").update({ full_name: joinStudentName(f.firstName, f.lastName), grade_id: grade.id }).eq("id", user!.id);
    setBusy(false);
    if (error) return void toast.error("تعذر حفظ البيانات");
    toast.success("تم حفظ بياناتك");
    void queryClient.invalidateQueries({ queryKey: ["profile"] });
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const set = (key: keyof typeof f) => (event: { target: { value: string } }) => setF((value) => ({ ...value, [key]: event.target.value }));
  return <div className="mx-auto max-w-md"><PageHeader title="ملفي الشخصي" subtitle={user.email ?? ""} />
    <form onSubmit={save} className="card-surface space-y-3 p-5">
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">الاسم الأول<input className={field} value={f.firstName} onChange={set("firstName")} autoComplete="given-name" /></label>
        <label className="block text-sm">اللقب<input className={field} value={f.lastName} onChange={set("lastName")} autoComplete="family-name" /></label>
      </div>
      <label className="block text-sm">الصف الدراسي<select className={field} value={f.grade} onChange={set("grade")}><option value="">اختر الصف</option>{GRADE_OPTIONS.map((grade) => <option key={grade.code} value={grade.code}>{grade.label}</option>)}</select></label>
      <Button className="w-full" disabled={busy || profile.isLoading}>{busy ? "جارٍ الحفظ…" : "حفظ التعديلات"}</Button>
    </form>
    <Button variant="outline" className="mt-3 w-full" onClick={() => void signOut()}>تسجيل الخروج</Button>
  </div>;
}
