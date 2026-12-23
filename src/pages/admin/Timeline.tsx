import { useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import { FeedSidebar } from "@/components/admin/FeedSidebar";
import { TimelineFeed, type FeedFilter } from "@/components/timeline/TimelineFeed";
import { FeedFilters } from "@/components/timeline/FeedFilters";
import { useLanguage } from "@/contexts/LanguageContext";
import { useIsMobile } from "@/hooks/use-mobile";

/** Coach feed: the posts in a column, and on wide screens the team at a glance beside it */
const AdminTimeline = () => {
  const { t } = useLanguage();
  const isMobile = useIsMobile();
  const [filter, setFilter] = useState<FeedFilter>("all");

  const filters = (
    <FeedFilters value={filter} onChange={setFilter} className="h-[62px] !p-1.5" />
  );

  return (
    <AdminLayout fullHeight underNav>
      <div className="mx-auto flex h-full min-h-0 w-full max-w-[1080px] justify-center gap-4 lg:px-4">
        {/* The top bar shows the title; kept here for screen readers */}
        <h1 className="sr-only">{t.timeline.coach.title}</h1>
        <div className="flex min-h-0 min-w-0 max-w-[632px] flex-1 flex-col">
          {!isMobile && (
            <div className="mx-auto mt-4 shrink-0 lg:hidden">{filters}</div>
          )}
          <div className="min-h-0 flex-1">
            <TimelineFeed filter={filter} toolbar={isMobile && <FeedFilters value={filter} onChange={setFilter} className="h-12" />} />
          </div>
        </div>
        {!isMobile && (
          <aside className="hidden w-[22rem] shrink-0 overflow-y-auto pb-4 pt-4 lg:block">
            <div className="mb-4">{filters}</div>
            <FeedSidebar />
          </aside>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminTimeline;
