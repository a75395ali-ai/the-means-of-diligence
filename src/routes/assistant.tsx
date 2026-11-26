import { createFileRoute } from "@tanstack/react-router";
import { Sparkles, Send, Lightbulb } from "lucide-react";
import { PageHeader } from "@/components/app/ui";

export const Route = createFileRoute("/assistant")({
  head: () => ({ meta: [{ title: "المساعد الذكي | وسيلة الاجتهاد" }, { name: "description", content: "اطرح أسئلتك الدراسية واحصل على شروحات — قريباً" }, { property: "og:title", content: "المساعد الذكي | وسيلة الاجتهاد" }, { property: "og:description", content: "اطرح أسئلتك الدراسية واحصل على شروحات — قريباً" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Assistant,
});

const IDEAS = ["اشرح لي قانون نيوتن الثاني", "كيف أحل معادلة من الدرجة الثانية؟", "ما الفرق بين المبتدأ والفاعل؟"];

function Assistant() {
  return (
    <div className="flex min-h-[70vh] flex-col">
      <PageHeader title="المساعد الذكي" subtitle="مساعدك في الشرح والمراجعة" />
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <span className="grid size-20 place-items-center rounded-3xl bg-teal-gradient text-secondary-foreground shadow-elevated"><Sparkles className="size-9" /></span>
        <h2 className="mt-4 text-lg font-bold">المساعد الذكي قيد التطوير</h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">سيتمكن الطلاب قريباً من طرح الأسئلة التعليمية والحصول على شروحات مبسطة. هذه الواجهة نموذج للتصميم فقط.</p>
        <div className="mt-6 w-full max-w-md space-y-2">
          <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground"><Lightbulb className="size-3.5" />أمثلة على الأسئلة</p>
          {IDEAS.map((q) => <div key={q} className="rounded-2xl border border-dashed border-border bg-card px-4 py-3 text-sm text-muted-foreground">{q}</div>)}
        </div>
      </div>
      <div className="card-surface sticky bottom-24 mt-6 flex items-center gap-2 p-2 lg:bottom-4">
        <input disabled placeholder="ستتوفر المحادثة في المرحلة القادمة" className="flex-1 bg-transparent px-3 py-2 text-sm disabled:cursor-not-allowed" />
        <button disabled aria-label="إرسال" className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground opacity-50"><Send className="size-4" /></button>
      </div>
    </div>
  );
}
