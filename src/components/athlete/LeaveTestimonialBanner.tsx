import { CloseButton } from "@/components/CloseButton";
import { GlassSurface } from "@/components/glass/GlassSurface";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { ChevronRight, MessageSquareQuote } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Link } from "react-router-dom";
import { getTestimonialByAthlete } from "@/services/testimonialsService";
import type { Testimonial } from "@/types/testimonial";

interface LeaveTestimonialBannerProps {
  /**
   * "home": banner disappears as soon as the athlete submits any testimonial.
   * "profile": banner stays visible and lets the athlete edit it later.
   * "nudge": one dismissible line (athlete profile); gone once a testimonial exists,
   *   and for 30 days after dismissing it.
   */
  mode: "home" | "profile" | "nudge";
}

const NUDGE_SNOOZE_MS = 30 * 24 * 60 * 60 * 1000;
const nudgeKey = (uid: string) => `ez-testimonial-nudge-v1:${uid}`;

const isNudgeSnoozed = (uid: string, now = Date.now()): boolean => {
  try {
    const at = Number(localStorage.getItem(nudgeKey(uid)));
    return at > 0 && now - at < NUDGE_SNOOZE_MS;
  } catch {
    return false;
  }
};

const snoozeNudge = (uid: string) => {
  try {
    localStorage.setItem(nudgeKey(uid), String(Date.now()));
  } catch {
    /* private mode: it just shows again next time */
  }
};

export function LeaveTestimonialBanner({ mode }: LeaveTestimonialBannerProps) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const tt = t.athlete.testimonial;

  const [myTestimonial, setMyTestimonial] = useState<Testimonial | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [snoozed, setSnoozed] = useState(() => (user ? isNudgeSnoozed(user.uid) : false));

  useEffect(() => {
    if (!user) return;
    let active = true;
    getTestimonialByAthlete(user.uid)
      .then((data) => {
        if (active) setMyTestimonial(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (!loaded) return null;
  if (mode === "home" && myTestimonial) return null;

  if (mode === "nudge") {
    if (myTestimonial || snoozed || !user) return null;
    return (
      <GlassSurface className="flex items-center gap-2.5 py-1 pl-4 pr-1.5 text-sm">
        <MessageSquareQuote className="h-[18px] w-[18px] shrink-0 text-primary-ink" aria-hidden />
        <Link
          to="/athlete/testimonial"
          className="min-w-0 flex-1 truncate py-2.5 rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          {/* The question only where it fits on one line */}
          <span className="hidden min-[420px]:inline">{tt.nudgeText} </span>
          <span className="font-semibold text-primary-ink">{tt.nudgeCta}</span>
        </Link>
        <CloseButton
          size="sm"
          onClick={() => {
            snoozeNudge(user.uid);
            setSnoozed(true);
          }}
          aria-label={tt.nudgeDismiss}
        />
      </GlassSurface>
    );
  }

  const ctaLabel = myTestimonial ? tt.editCta : tt.cta;
  const hintCopy = !myTestimonial
    ? tt.subtitle
    : myTestimonial.approved
      ? tt.publishedHint
      : tt.pendingHint;

  return (
    <Link
      to="/athlete/testimonial"
      className="block rounded-[28px] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card>
        <div className="flex items-center gap-3 p-4">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary-ink">
            <MessageSquareQuote className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display font-bold text-base leading-tight truncate">
              {ctaLabel}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
              {hintCopy}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
        </div>
      </Card>
    </Link>
  );
}
