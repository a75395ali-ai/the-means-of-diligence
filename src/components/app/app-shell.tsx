import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import appIcon from "@/assets/app-icon.jpg";
import { Home, BookOpen, FileText, CalendarCheck, MessageSquare, Trophy, Wifi, WifiOff, Download, UserRound } from "lucide-react";
import { useOnline } from "@/lib/use-online";
import { useDownloads } from "@/lib/store";
import { useAuthUser, useProfile } from "@/lib/auth";

export const NAV = [
  { to: "/", label: "الرئيسية", icon: Home },
  { to: "/curriculum", label: "المناهج", icon: BookOpen },
  { to: "/exams", label: "الاختبارات", icon: FileText },
  { to: "/planner", label: "جدولي الدراسي", icon: CalendarCheck },
  { to: "/assistant", label: "المساعد الذكي", icon: MessageSquare },
  { to: "/progress", label: "إنجازاتي", icon: Trophy },
] as const;

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <img src={appIcon} alt="" width={40} height={40} className="size-10 shrink-0 rounded-2xl shadow-soft" />
      <span className="leading-tight">
        <span className="block font-display text-sm font-bold text-primary">وسيلة الاجتهاد</span>
        <span className="block text-[11px] text-muted-foreground">والتفوق المستمر</span>
      </span>
    </Link>
  );
}

function StatusBar() {
  const online = useOnline();
  const { downloads } = useDownloads();
  const { user } = useAuthUser();
  const profile = useProfile(user?.id);
  const active = downloads.filter((d) => d.progress < 100).length;
  return (
    <div className="flex items-center gap-2">
      {user ? <Link to="/profile" className="flex max-w-40 items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium"><UserRound className="size-3.5 shrink-0" /><span className="truncate">{profile.data?.full_name ?? "حسابي"}{profile.data?.grades ? ` · ${profile.data.grades.name_ar}` : ""}</span></Link>
        : <Link to="/auth" className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">دخول</Link>}
      {active > 0 && (
        <Link to="/progress" className="flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
          <Download className="size-3.5 animate-bounce" /> {active}
        </Link>
      )}
      <span className={online ? "flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-xs font-medium text-success" : "flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-1 text-xs font-medium text-destructive"}>
        {online ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
        {online ? "متصل" : "غير متصل"}
      </span>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 right-0 hidden w-64 flex-col border-l border-border bg-sidebar p-5 lg:flex">
        <Logo />
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === "/" }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[status=active]:bg-primary data-[status=active]:text-primary-foreground data-[status=active]:shadow-soft">
              <Icon className="size-5" /> {label}
            </Link>
          ))}
        </nav>
        <p className="mt-auto text-xs text-muted-foreground">نموذج أولي — المرحلة الأولى</p>
      </aside>
      <div className="lg:pr-64">
        <header className="sticky top-0 z-20 flex pt-[max(0.75rem,env(safe-area-inset-top))] items-center justify-between border-b border-border bg-background/85 px-4 py-3 backdrop-blur lg:px-8">
          <div className="lg:hidden"><Logo /></div>
          <div className="hidden lg:block" />
          <StatusBar />
        </header>
        <main className="mx-auto max-w-5xl px-4 pb-28 pt-5 lg:px-8 lg:pb-10">{children}</main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-border bg-card/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} activeOptions={{ exact: to === "/" }}
            className="group flex flex-col items-center gap-1 py-2 text-[10px] font-medium text-muted-foreground data-[status=active]:text-primary">
            <span className="grid h-7 w-11 place-items-center rounded-full transition-colors group-data-[status=active]:bg-accent"><Icon className="size-5" /></span>
            <span className="truncate">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
