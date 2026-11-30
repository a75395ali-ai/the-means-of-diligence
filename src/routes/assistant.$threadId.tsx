import { lazy, Suspense } from "react";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { loadStudyCatalog } from "@/lib/study-catalog";
const StudyWorkspace = lazy(() => import("@/components/app/study-workspace"));
export const Route = createFileRoute("/assistant/$threadId")({
  loader: ({ context }) => loadStudyCatalog(context.queryClient),
  head: () => ({
    meta: [
      { title: "محادثة المذاكرة | وسيلة الاجتهاد" },
      {
        name: "description",
        content: "جلسة المذاكرة المحفوظة على جهازك مع سياق الصف والمادة والكتاب ونمط التعلم.",
      },
      { property: "og:title", content: "محادثة المذاكرة | وسيلة الاجتهاد" },
      {
        property: "og:description",
        content: "تابع أسئلتك وإجابات المساعد الذكي وراجع رسائلك المحفوظة في هذا المتصفح.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ThreadPage,
});
function ThreadPage() {
  const { threadId } = Route.useParams();
  return (
    <ClientOnly fallback={<p>جارٍ فتح المحادثة…</p>}>
      <Suspense fallback={<p>جارٍ فتح المحادثة…</p>}>
        <StudyWorkspace key={threadId} threadId={threadId} />
      </Suspense>
    </ClientOnly>
  );
}
