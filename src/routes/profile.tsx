import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/ui";
import { GRADE_OPTIONS, normalizeYemeniPhone, useAuthUser, useProfile } from "@/lib/auth";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "ملفي الشخصي | وسيلة الاجتهاد" }, { name: "description", content: "عرض وتعديل بيانات الطالب" }, { property: "og:title", content: "ملفي الشخصي" }, { property: "og:description", content: "عرض وتعديل بيانات الطالب" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ProfilePage,
});

const field = "w-full rounded-xl border border-input bg-card px-4 py-3 text-sm";
function ProfilePage() {
  const { user, ready } = useAuthUser();
  const profile = useProfile(user?.id);
  const qc = useQueryClient(); const navigate = useNavigate();
  const [f, setF] = useState({ full_name: "", phone: "", governorate: "", school_name: "", grade: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => { const p = profile.data; if (p) setF({ full_name: p.full_name, phone: p.phone?.replace("+967", "") ?? "", governorate: p.governorate ?? "", school_name: p.school_name ?? "", grade: p.grades?.code ?? "" }); }, [profile.data]);
  if (!ready) return <p>جارٍ التحميل…</p>;
  if (!user) return <div className="card-surface p-5 text-center"><p>سجّل الدخول لعرض ملفك الشخصي.</p><Button asChild className="mt-3"><Link to="/auth">تسجيل الدخول</Link></Button></div>;
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (f.full_name.trim().length < 2) return void toast.error("اكتب الاسم الكامل");
    const phone = f.phone.trim() ? normalizeYemeniPhone(f.phone) : null;
    if (f.phone.trim() && !phone) return void toast.error("رقم الهاتف غير صحيح");
    setBusy(true);
    const { data: g } = await supabase.from("grades").select("id").eq("code", f.grade).maybeSingle();
    const { error } = await supabase.from("profiles").update({ full_name: f.full_name.trim(), phone, governorate: f.governorate.trim() || null, school_name: f.school_name.trim() || null, ...(g ? { grade_id: g.id } : {}) }).eq("id", user!.id);
    setBusy(false);
    if (error) return void toast.error(error.code === "23505" ? "رقم الهاتف مستخدم في حساب آخر" : "تعذر حفظ البيانات");
    toast.success("تم حفظ بياناتك"); void qc.invalidateQueries({ queryKey: ["profile"] });
  }
  async function signOut() { await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); navigate({ to: "/auth", replace: true }); }
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  return <div className="mx-auto max-w-md"><PageHeader title="ملفي الشخصي" subtitle={user.email ?? ""} />
    <form onSubmit={save} className="card-surface space-y-3 p-5">
      <label className="block text-sm">الاسم الكامل<input className={field} value={f.full_name} onChange={set("full_name")} /></label>
      <label className="block text-sm">الصف الدراسي<select className={field} value={f.grade} onChange={set("grade")}>{GRADE_OPTIONS.map((g) => <option key={g.code} value={g.code}>{g.label}</option>)}</select></label>
      <label className="block text-sm">رقم الهاتف<input className={field} dir="ltr" value={f.phone} onChange={set("phone")} placeholder="7XXXXXXXX" /></label>
      <label className="block text-sm">المحافظة<input className={field} value={f.governorate} onChange={set("governorate")} /></label>
      <label className="block text-sm">اسم المدرسة<input className={field} value={f.school_name} onChange={set("school_name")} /></label>
      <Button className="w-full" disabled={busy}>{busy ? "جارٍ الحفظ…" : "حفظ التعديلات"}</Button>
    </form>
    <Button variant="outline" className="mt-3 w-full" onClick={() => void signOut()}>تسجيل الخروج</Button></div>;
}