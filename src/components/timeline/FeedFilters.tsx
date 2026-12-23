import { GlassTabs } from "@/components/liquid-glass";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import type { FeedFilter } from "./TimelineFeed";

const FILTERS: FeedFilter[] = ["all", "notices", "workouts"];

/** All / Notices / Workouts, the same control in the coach's and the athlete's feed */
export function FeedFilters({ value, onChange, className }: { value: FeedFilter; onChange: (value: FeedFilter) => void; className?: string }) {
  const { t } = useLanguage();
  return (
    <GlassTabs<FeedFilter>
      aria-label={t.timeline.coach.title}
      value={value}
      onValueChange={onChange}
      options={FILTERS.map((option) => ({ value: option, label: t.timeline.coach.filters[option] }))}
      className={cn("flex w-full !items-stretch [&>*]:!h-auto [&>*]:flex-1", className)}
      highlightClassName="bg-neutral-200 dark:bg-neutral-700"
    />
  );
}
