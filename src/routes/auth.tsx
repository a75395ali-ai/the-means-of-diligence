import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GRADE_OPTIONS, normalizeYemeniPhone } from "@/lib/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "حساب الطالب | وسيلة الاجتهاد" }, { name: "description", content: "إنشاء حساب طالب وتسجيل الدخول واستعادة كلمة المرور" }, { property: "og:title", content: "حساب الطالب | وسيلة الاجتهاد" }, { property: "og:description", content: "إنشاء حساب طالب وتسجيل الدخول" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AuthPage,
});

const field = "w-full rounded-xl border border-input bg-card px-4 py-3 text-sm";
const signupSchema = z.object({
  fullName: z.string().trim().min(2, "اكتب الاسم الكامل").max(120, "الاسم طويل جداً"),
  email: z.string().trim().email("أدخل بريداً إلكترونياً صحيحاً").max(255),
  phone: z.string().trim().max(20),
  password: z.string().min(8, "كلمة المرور 8 أحرف على الأقل").max(72),
  confirm: z.string(),
  grade: z.enum(["secondary-1", "secondary-2", "secondary-3"], { message: "اختر الصف الدراسي" }),
  governorate: z.string().trim().max(80, "اسم المحافظة طويل"),
  school: z.string().trim().max(160, "اسم المدرسة طويل"),
}).refine((v) => v.password === v.confirm, { message: "كلمتا المرور غير متطابقتين", path: ["confirm"] })
  .refine((v) => !v.phone || normalizeYemeniPhone(v.phone), { message: "أدخل رقم هاتف يمني صحيحاً يبدأ بـ 7", path: ["phone"] });

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const [f, setF] = useState({ fullName: "", email: "", phone: "", password: "", confirm: "", grade: "", governorate: "", school: "" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
        if (error) throw new Error(error.message.includes("confirmed") ? "أكّد بريدك الإلكتروني أولاً من الرسالة المرسلة إليك" : "البريد أو كلمة المرور غير صحيحة");
        toast.success("تم تسجيل الدخول"); navigate({ to: "/" });
      } else if (mode === "forgot") {
        const email = z.string().trim().email().safeParse(f.email);
        if (!email.success) throw new Error("أدخل بريداً إلكترونياً صحيحاً");
        const { error } = await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw new Error("تعذر إرسال رابط الاستعادة، حاول لاحقاً");
        setSent("أرسلنا رابط استعادة كلمة المرور إلى بريدك.");
      } else {
        const parsed = signupSchema.safeParse(f);
        if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "تحقق من البيانات");
        const v = parsed.data;
        const { error } = await supabase.auth.signUp({ email: v.email, password: v.password, options: { emailRedirectTo: window.location.origin, data: { full_name: v.fullName, grade_code: v.grade, phone: v.phone ? normalizeYemeniPhone(v.phone) : "", governorate: v.governorate, school_name: v.school } } });
        if (error) throw new Error(error.message.includes("registered") ? "هذا البريد مسجل مسبقاً" : error.message.includes("database") ? "رقم الهاتف مستخدم في حساب آخر أو البيانات غير صحيحة" : "تعذر إنشاء الحساب");
        setSent("تم إنشاء الحساب. افتح الرسالة المرسلة إلى بريدك لتأكيده ثم سجّل الدخول.");
      }
    } catch (err) { toast.error(err instanceof Error ? err.message : "حدث خطأ"); }
    finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="card-surface p-5">
        <h1 className="text-xl font-bold">{mode === "login" ? "تسجيل الدخول" : mode === "signup" ? "إنشاء حساب طالب" : "استعادة كلمة المرور"}</h1>
        {sent ? <div className="mt-4 space-y-3"><p role="status" className="text-sm">{sent}</p><Button variant="outline" onClick={() => { setSent(""); setMode("login"); }}>العودة لتسجيل الدخول</Button></div> : (
        <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
          {mode === "signup" && <label className="block text-sm">الاسم الكامل *<input className={field} value={f.fullName} onChange={set("fullName")} autoComplete="name" /></label>}
          <label className="block text-sm">البريد الإلكتروني *<input className={field} type="email" dir="ltr" value={f.email} onChange={set("email")} autoComplete="email" /></label>
          {mode === "signup" && <label className="block text-sm">رقم الهاتف (اختياري)<input className={field} type="tel" dir="ltr" placeholder="7XXXXXXXX" value={f.phone} onChange={set("phone")} /></label>}
          {mode !== "forgot" && <label className="block text-sm">كلمة المرور *<input className={field} type="password" value={f.password} onChange={set("password")} autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>}
          {mode === "signup" && <>
            <label className="block text-sm">تأكيد كلمة المرور *<input className={field} type="password" value={f.confirm} onChange={set("confirm")} autoComplete="new-password" /></label>
            <label className="block text-sm">الصف الدراسي *<select className={field} value={f.grade} onChange={set("grade")}><option value="">اختر الصف</option>{GRADE_OPTIONS.map((g) => <option key={g.code} value={g.code}>{g.label}</option>)}</select></label>
            <label className="block text-sm">المحافظة (اختياري)<input className={field} value={f.governorate} onChange={set("governorate")} /></label>
            <label className="block text-sm">اسم المدرسة (اختياري)<input className={field} value={f.school} onChange={set("school")} /></label>
          </>}
          <Button className="w-full" size="lg" disabled={busy}>{busy ? "جارٍ التنفيذ…" : mode === "login" ? "دخول" : mode === "signup" ? "إنشاء الحساب" : "إرسال رابط الاستعادة"}</Button>
        </form>)}
        {!sent && <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
          {mode !== "login" && <button className="text-secondary" onClick={() => setMode("login")}>لدي حساب</button>}
          {mode !== "signup" && <button className="text-secondary" onClick={() => setMode("signup")}>إنشاء حساب جديد</button>}
          {mode === "login" && <button className="text-secondary" onClick={() => setMode("forgot")}>نسيت كلمة المرور؟</button>}
        </div>}
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground"><Link to="/">العودة للرئيسية</Link></p>
    </div>
  );
}