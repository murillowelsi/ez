import { useState } from "react";
import AthletePortalLayout from "@/components/athlete/AthletePortalLayout";
import { FeedFilters } from "@/components/timeline/FeedFilters";
import { TimelineFeed, type FeedFilter } from "@/components/timeline/TimelineFeed";
import { useLanguage } from "@/contexts/LanguageContext";

const AthleteTimeline = () => {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<FeedFilter>("all");
  return (
    <AthletePortalLayout title={t.athlete.nav.timeline} fullHeight underNav>
      <TimelineFeed filter={filter} toolbar={<FeedFilters value={filter} onChange={setFilter} className="h-12" />} />
    </AthletePortalLayout>
  );
};

export default AthleteTimeline;
