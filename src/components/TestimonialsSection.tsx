import { useEffect, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Pause, Play, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";
import { getApprovedTestimonials } from "@/services/testimonialsService";
import type { Testimonial } from "@/types/testimonial";

/** How long each testimonial rests before the next one slides in */
const REST_MS = 5000;

const roundButton =
  "grid h-11 w-11 place-items-center rounded-full border bg-background transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const TestimonialCard = ({ item }: { item: Testimonial }) => (
  <figure className="flex h-full flex-col rounded-2xl border bg-background p-6 md:p-7">
    <div className="flex gap-0.5" role="img" aria-label={`${item.stars}/5`}>
      {[...Array(item.stars)].map((_, i) => (
        <Star key={i} className="h-4 w-4 fill-current text-primary" aria-hidden />
      ))}
    </div>
    {/* A short testimonial gets bigger type, so its card is not mostly empty beside a long one */}
    <blockquote
      className={cn(
        "mt-4 flex-1 text-pretty",
        item.text.trim().length <= 120 ? "text-xl font-semibold leading-snug md:text-2xl md:leading-snug" : "leading-relaxed"
      )}
    >
      {item.text.trim()}
    </blockquote>
    <figcaption className="mt-6 flex items-center gap-4">
      <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-lg font-bold text-muted-foreground">
        {item.photoURL ? (
          <img src={item.photoURL} alt="" className="h-full w-full object-cover" />
        ) : (
          item.name.charAt(0).toUpperCase()
        )}
      </span>
      <span>
        <span className="block font-semibold">{item.name}</span>
        <span className="block text-sm text-muted-foreground">{item.role}</span>
      </span>
    </figcaption>
  </figure>
);

/** The testimonials slide by on their own, one card at a time, in a loop. They wait while someone is
    reading (mouse over, keyboard focus, finger dragging) and never start with reduced motion. */
const TestimonialsCarousel = ({ items }: { items: Testimonial[] }) => {
  const { t } = useLanguage();
  const [reducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [viewportRef, api] = useEmblaCarousel({ loop: true, align: "start", duration: 40 });

  const [playing, setPlaying] = useState(true);
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] = useState(0);
  const [movable, setMovable] = useState(false);

  useEffect(() => {
    if (!api) return;
    const sync = () => {
      setSelected(api.selectedScrollSnap());
      setMovable(api.scrollSnapList().length > 1);
    };
    const down = () => setDragging(true);
    const up = () => setDragging(false);
    sync();
    api.on("select", sync).on("reInit", sync).on("pointerDown", down).on("pointerUp", up);
    return () => {
      api.off("select", sync).off("reInit", sync).off("pointerDown", down).off("pointerUp", up);
    };
  }, [api]);

  const go = (step: 1 | -1) => {
    if (!api) return;
    if (step === 1) {
      if (api.canScrollNext()) api.scrollNext(reducedMotion);
      else api.scrollTo(0, reducedMotion);
    } else if (api.canScrollPrev()) api.scrollPrev(reducedMotion);
    else api.scrollTo(api.scrollSnapList().length - 1, reducedMotion);
  };

  const running = playing && movable && !reading && !dragging && !reducedMotion;

  // "selected" restarts the wait, so a card reached by hand also gets its full time
  useEffect(() => {
    if (!api || !running) return;
    const timer = window.setTimeout(() => {
      if (api.canScrollNext()) api.scrollNext();
      else api.scrollTo(0);
    }, REST_MS);
    return () => window.clearTimeout(timer);
  }, [api, running, selected]);

  return (
    <>
      <div className="mb-8 flex items-end justify-between gap-6 [&>div:first-child]:mb-0">
        <SectionHeading align="left" title={t.testimonials.title} highlight={t.testimonials.titleHighlight} />
        {movable && (
          <div className="flex shrink-0 gap-2">
            {!reducedMotion && (
              <button
                type="button"
                className={roundButton}
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? t.testimonials.pause : t.testimonials.play}
              >
                {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
              </button>
            )}
            <button type="button" className={cn(roundButton, "max-sm:hidden")} onClick={() => go(-1)} aria-label={t.testimonials.previous}>
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <button type="button" className={cn(roundButton, "max-sm:hidden")} onClick={() => go(1)} aria-label={t.testimonials.next}>
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </div>
        )}
      </div>

      <div
        ref={viewportRef}
        className="-mx-4 overflow-hidden px-4 md:mx-0 md:px-0"
        onPointerEnter={(e) => e.pointerType === "mouse" && setReading(true)}
        onPointerLeave={() => setReading(false)}
      >
        <ul className={cn("-ml-4 flex touch-pan-y md:-ml-5", movable && "cursor-grab active:cursor-grabbing")}>
          {items.map((item) => (
            <li
              key={item.id}
              className={cn(
                "min-w-0 shrink-0 grow-0 pl-4 md:basis-1/2 md:pl-5",
                items.length > 1 ? "basis-[88%]" : "basis-full",
                items.length > 2 && "lg:basis-1/3"
              )}
            >
              <TestimonialCard item={item} />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
};

/** Approved testimonials, as a carousel that runs by itself. Hidden while there are none. */
const TestimonialsSection = () => {
  const { t } = useLanguage();

  const [items, setItems] = useState<Testimonial[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    getApprovedTestimonials()
      .then((data) => {
        if (!active) return;
        setItems(data);
      })
      .catch((e) => {
        console.error("Failed to load testimonials", e);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!loaded || items.length === 0) return null;

  return (
    <section className="border-t bg-card py-14 md:py-20">
      <div className="container mx-auto max-w-6xl px-4 md:px-6">
        <TestimonialsCarousel items={items} />
      </div>
    </section>
  );
};

export default TestimonialsSection;
