import { lazy, Suspense } from "react";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { loadStudyCatalog } from "@/lib/study-catalog";
const StudyWorkspace = lazy(() => import("@/components/app/study-workspace"));
export const Route = createFileRoute("/assistant/")({
  loader: ({ context }) => loadStudyCatalog(context.queryClient),
  head: () => ({
    meta: [
      { title: "المساعد الدراسي الذكي | وسيلة الاجتهاد" },
      {
        name: "description",
        content:
          "محادثات مذاكرة حسب الصف والمادة، وخمسة أنماط دراسة في وضع تجريبي محفوظ على جهازك.",
      },
      { property: "og:title", content: "المساعد الدراسي الذكي | وسيلة الاجتهاد" },
      {
        property: "og:description",
        content:
          "ابدأ جلسة مذاكرة منفصلة مع كتبك وأنماط المراجعة الخمسة، دون تشغيل ذكاء اصطناعي مباشر.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ClientOnly fallback={<p>جارٍ فتح المساعد…</p>}>
      <Suspense fallback={<p>جارٍ فتح المساعد…</p>}>
        <StudyWorkspace />
      </Suspense>
    </ClientOnly>
  ),
});
