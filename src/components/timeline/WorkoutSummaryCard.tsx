import { useLayoutEffect, useRef } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { paintPoster, posterText } from "@/lib/postImages";
import { cn } from "@/lib/utils";
import type { WorkoutSummary } from "@/types/timeline";

/**
 * A finished workout as the gold poster, drawn by the same code as the image
 * people share, so the feed and Instagram look alike. A little wider than tall on its own;
 * pass `h-full` classes to fill another box (a slide next to photos).
 */
export function WorkoutSummaryCard({ summary, className }: { summary: WorkoutSummary; className?: string }) {
  const { t, language } = useLanguage();
  const ref = useRef<HTMLCanvasElement>(null);
  const content = { summary, labels: t.timeline.summary, locale: language === "pt" ? "pt-BR" : "en" };
  // Callers build `summary` on every render: only new content is worth a new drawing
  const key = JSON.stringify(content);

  useLayoutEffect(() => {
    const canvas = ref.current;
    const box = canvas?.parentElement;
    if (!canvas || !box) return;
    let last = 0;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const id = ++last;
      if (width && height) void paintPoster(canvas, width, height, JSON.parse(key), () => id === last);
    });
    observer.observe(box);
    return () => {
      last = -1;
      observer.disconnect();
    };
  }, [key]);

  return (
    <div className={cn("relative aspect-[5/4] w-full overflow-hidden", summary.dark ? "bg-[#161718]" : "bg-primary", className)}>
      <canvas ref={ref} role="img" aria-label={posterText(content)} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
