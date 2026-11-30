import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GRADE_OPTIONS, joinStudentName, studentSignupSchema } from "@/lib/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "حساب الطالب | وسيلة الاجتهاد" }, { name: "description", content: "إنشاء حساب طالب وتسجيل الدخول واستعادة كلمة المرور" }, { property: "og:title", content: "حساب الطالب | وسيلة الاجتهاد" }, { property: "og:description", content: "إنشاء حساب طالب وتسجيل الدخول" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AuthPage,
});

const field = "w-full rounded-xl border border-input bg-card px-4 py-3 text-sm";
const initialForm = { firstName: "", lastName: "", email: "", password: "", confirm: "", grade: "" };

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const [f, setF] = useState(initialForm);
  const set = (key: keyof typeof f) => (event: { target: { value: string } }) => setF((value) => ({ ...value, [key]: event.target.value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email.trim(), password: f.password });
        if (error) throw new Error(error.message.includes("confirmed") ? "أكّد بريدك الإلكتروني أولاً من الرسالة المرسلة إليك" : "البريد أو كلمة المرور غير صحيحة");
        toast.success("تم تسجيل الدخول");
        navigate({ to: "/" });
      } else if (mode === "forgot") {
        const email = z.string().trim().email().safeParse(f.email);
        if (!email.success) throw new Error("أدخل بريداً إلكترونياً صحيحاً");
        const { error } = await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw new Error("تعذر إرسال رابط الاستعادة، حاول لاحقاً");
        setSent("أرسلنا رابط استعادة كلمة المرور إلى بريدك.");
      } else {
        const parsed = studentSignupSchema.safeParse(f);
        if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "تحقق من البيانات");
        const value = parsed.data;
        const { data, error } = await supabase.auth.signUp({
          email: value.email,
          password: value.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: joinStudentName(value.firstName, value.lastName), grade_code: value.grade },
          },
        });
        if (error) throw new Error(error.message.includes("registered") ? "هذا البريد مسجل مسبقاً" : "تعذر إنشاء الحساب، تحقق من البيانات وحاول مجدداً");
        if (data.session) { toast.success("تم إنشاء الحساب"); navigate({ to: "/" }); return; }
        setSent("تم إنشاء الحساب. سجّل الدخول الآن ببريدك وكلمة المرور.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "حدث خطأ");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="card-surface p-5">
        <h1 className="text-xl font-bold">{mode === "login" ? "تسجيل الدخول" : mode === "signup" ? "إنشاء حساب طالب" : "استعادة كلمة المرور"}</h1>
        {mode === "signup" && <p className="mt-1 text-sm text-muted-foreground">بيانات بسيطة تكفي لبدء الدراسة.</p>}
        {sent ? <div className="mt-4 space-y-3"><p role="status" className="text-sm">{sent}</p><Button variant="outline" onClick={() => { setSent(""); setMode("login"); }}>العودة لتسجيل الدخول</Button></div> : (
          <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
            {mode === "signup" && <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">الاسم الأول *<input className={field} value={f.firstName} onChange={set("firstName")} autoComplete="given-name" /></label>
              <label className="block text-sm">اللقب *<input className={field} value={f.lastName} onChange={set("lastName")} autoComplete="family-name" /></label>
            </div>}
            <label className="block text-sm">البريد الإلكتروني *<input className={field} type="email" dir="ltr" value={f.email} onChange={set("email")} autoComplete="email" /></label>
            {mode !== "forgot" && <label className="block text-sm">كلمة المرور *<input className={field} type="password" value={f.password} onChange={set("password")} autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>}
            {mode === "signup" && <>
              <label className="block text-sm">تأكيد كلمة المرور *<input className={field} type="password" value={f.confirm} onChange={set("confirm")} autoComplete="new-password" /></label>
              <label className="block text-sm">الصف الدراسي *<select className={field} value={f.grade} onChange={set("grade")}><option value="">اختر الصف</option>{GRADE_OPTIONS.map((grade) => <option key={grade.code} value={grade.code}>{grade.label}</option>)}</select></label>
            </>}
            <Button className="w-full" size="lg" disabled={busy}>{busy ? "جارٍ التنفيذ…" : mode === "login" ? "دخول" : mode === "signup" ? "إنشاء الحساب" : "إرسال رابط الاستعادة"}</Button>
          </form>
        )}
        {!sent && <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
          {mode !== "login" && <button className="text-secondary" onClick={() => { setMode("login"); setSent(""); }}>لدي حساب</button>}
          {mode !== "signup" && <button className="text-secondary" onClick={() => { setMode("signup"); setSent(""); }}>إنشاء حساب جديد</button>}
          {mode === "login" && <button className="text-secondary" onClick={() => { setMode("forgot"); setSent(""); }}>نسيت كلمة المرور؟</button>}
        </div>}
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground"><Link to="/">العودة للرئيسية</Link></p>
    </div>
  );
}
