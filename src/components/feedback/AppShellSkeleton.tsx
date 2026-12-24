import { EzMark } from "@/components/EzMark";
import { useLocation } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CalendarSkeleton,
  DetailSkeleton,
  FeedSkeleton,
  FormSkeleton,
  ListSkeleton,
  ProfileSkeleton,
  StatsSkeleton,
  TodaySkeleton,
} from "@/components/feedback/skeletons";

/**
 * App start (auth + role still loading): the shell of the area the URL points
 * to, with the screen's skeleton inside, instead of a full-screen spinner.
 * Coach = top bar + sidebar (desktop) / tab bar (mobile); athlete = top bar + tab bar.
 */
const screenFor = (path: string) => {
  if (path.startsWith("/admin")) {
    if (path === "/admin") return <StatsSkeleton />;
    if (path.startsWith("/admin/calendar")) return <CalendarSkeleton />;
    if (path.startsWith("/admin/timeline")) return <FeedSkeleton />;
    if (/\/(new|edit)\b/.test(path)) return <FormSkeleton />;
    if (/^\/admin\/athletes\/[^/]+/.test(path)) return <DetailSkeleton />;
    return <ListSkeleton />;
  }
  if (path === "/athlete" || path === "/app") return <TodaySkeleton />;
  if (path.startsWith("/athlete/calendar")) return <CalendarSkeleton />;
  if (path.startsWith("/athlete/timeline")) return <FeedSkeleton />;
  if (path.startsWith("/athlete/profile")) return <ProfileSkeleton />;
  if (path.startsWith("/athlete/testimonial")) return <FormSkeleton fields={2} />;
  if (path.startsWith("/athlete/watch")) return <DetailSkeleton />;
  if (/\/session$/.test(path)) return <ListSkeleton rows={4} avatar={false} />;
  if (/^\/athlete\/(workout|activity|events)\/[^/]+/.test(path)) return <DetailSkeleton />;
  return <ListSkeleton />;
};

const TabBar = ({ tabs, className }: { tabs: number; className?: string }) => (
  <div
    aria-hidden="true"
    className={`fixed inset-x-4 z-chrome mx-auto w-fit ${className ?? ""}`}
    style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
  >
    <div className="flex h-14 items-center rounded-full border bg-card/80 px-1">
      {Array.from({ length: tabs }, (_, i) => (
        <Skeleton key={i} className="mx-4.5 h-7 w-7 rounded-full" />
      ))}
    </div>
  </div>
);

/** The phone's top bar, piece by piece where the real one has them, so nothing jumps when the page opens */
const TopBar = ({ actions, className }: { actions: string; className?: string }) => (
  <div className={`flex items-center gap-3 ${className ?? ""}`}>
    <span className="grid size-[50px] shrink-0 place-items-center rounded-full border bg-card/80">
      <EzMark className="!h-[25px] !w-auto" />
    </span>
    <Skeleton className="mx-auto h-5 w-20 rounded-full" />
    <Skeleton className={`h-[50px] rounded-full ${actions}`} />
  </div>
);

export const AppShellSkeleton = () => {
  const { pathname } = useLocation();
  const screen = screenFor(pathname);

  if (pathname.startsWith("/admin")) {
    return (
      <div data-app-shell-skeleton="coach" className="min-h-dvh bg-background">
        <header aria-hidden="true" className="fixed z-chrome w-full bg-background px-4 py-4 md:pl-7 md:pr-8">
          <TopBar actions="w-[130px]" className="h-10 md:hidden" />
          <div className="hidden h-10 items-center justify-between md:flex">
            <EzMark className="h-9" />
            <Skeleton className="h-[50px] w-[130px] rounded-full" />
          </div>
        </header>
        <div className="flex pt-[73px]">
          <aside aria-hidden="true" className="fixed left-0 top-[73px] hidden h-[calc(100dvh-73px)] w-64 flex-col gap-2 border-r bg-card p-3 pt-4 md:flex">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </aside>
          <main className="flex-1 p-4 pb-28 md:ml-64 md:p-8">{screen}</main>
        </div>
        <TabBar tabs={5} className="md:hidden" />
      </div>
    );
  }

  return (
    <div data-app-shell-skeleton="athlete" className="min-h-dvh bg-background">
      <header aria-hidden="true" className="sticky top-0 z-chrome bg-background pt-[env(safe-area-inset-top)]">
        <TopBar actions="w-[90px]" className="h-16 px-4" />
      </header>
      <main className="mx-auto max-w-2xl p-4 pb-28">{screen}</main>
      <TabBar tabs={4} />
    </div>
  );
};
