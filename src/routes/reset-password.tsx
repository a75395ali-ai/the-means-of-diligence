import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "تعيين كلمة مرور جديدة | وسيلة الاجتهاد" }, { name: "description", content: "تعيين كلمة مرور جديدة لحساب الطالب" }, { property: "og:title", content: "تعيين كلمة مرور جديدة" }, { property: "og:description", content: "تعيين كلمة مرور جديدة لحساب الطالب" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Reset,
});

function Reset() {
  const navigate = useNavigate();
  const [p, setP] = useState(""); const [c, setC] = useState(""); const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (p.length < 8) return void toast.error("كلمة المرور 8 أحرف على الأقل");
    if (p !== c) return void toast.error("كلمتا المرور غير متطابقتين");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: p });
    setBusy(false);
    if (error) return void toast.error("انتهت صلاحية الرابط، اطلب رابطاً جديداً");
    toast.success("تم تغيير كلمة المرور"); navigate({ to: "/" });
  }
  return <form onSubmit={save} className="card-surface mx-auto max-w-md space-y-3 p-5"><h1 className="text-xl font-bold">كلمة مرور جديدة</h1>
    <label className="block text-sm">كلمة المرور الجديدة<input type="password" className="w-full rounded-xl border border-input bg-card px-4 py-3" value={p} onChange={(e) => setP(e.target.value)} autoComplete="new-password" /></label>
    <label className="block text-sm">تأكيد كلمة المرور<input type="password" className="w-full rounded-xl border border-input bg-card px-4 py-3" value={c} onChange={(e) => setC(e.target.value)} autoComplete="new-password" /></label>
    <Button className="w-full" disabled={busy}>{busy ? "جارٍ الحفظ…" : "حفظ"}</Button></form>;
}