import { Component, Suspense, type ReactNode } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useAuthUser } from "@/lib/auth";
import { readPlanner, changePlanner } from "@/lib/planner.functions";
import type { PlannerAction } from "@/lib/planner.functions";
import { Button } from "@/components/ui/button";

const Loading = () => <p role="status" className="py-12 text-center text-muted-foreground">جارٍ تحميل جدولك…</p>;
class PlannerError extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? <div role="alert" className="space-y-3 py-12 text-center"><p>تعذر تحميل جدولك. تحقق من الاتصال.</p><Button onClick={() => window.location.reload()}>إعادة المحاولة</Button></div> : this.props.children; }
}
function Access({ children }: { children: (userId: string) => ReactNode }) {
  const { user, ready } = useAuthUser();
  if (!ready || !user) return <Loading />;
  return <PlannerError key={user.id}><Suspense fallback={<Loading />}>{children(user.id)}</Suspense></PlannerError>;
}
export function PlannerAccess({ children }: { children: (userId: string) => ReactNode }) {
  return <ClientOnly fallback={<Loading />}><Access>{children}</Access></ClientOnly>;
}
export function usePlanner(userId: string) {
  const read = useServerFn(readPlanner), change = useServerFn(changePlanner), client = useQueryClient();
  const queryKey = ["planner", userId];
  const query = useSuspenseQuery({ queryKey, queryFn: () => read(), staleTime: 15000 });
  const mutation = useMutation({ mutationFn: (data: PlannerAction) => change({ data }), onSuccess: async result => { await client.invalidateQueries({ queryKey }); toast.success(result.message); }, onError: (error: Error) => toast.error(error.message) });
  return { ...query, mutation };
}
