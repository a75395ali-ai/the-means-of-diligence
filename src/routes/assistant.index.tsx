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
          "إجابات ذكية وشرح وحل مسائل مع خمسة أنماط مذاكرة ومحادثات محفوظة على جهازك.",
      },
      { property: "og:title", content: "المساعد الدراسي الذكي | وسيلة الاجتهاد" },
      {
        property: "og:description",
        content:
          "ابدأ جلسة مذاكرة بإجابات الذكاء الاصطناعي وراجع كتبك وأنماط المراجعة الخمسة.",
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
