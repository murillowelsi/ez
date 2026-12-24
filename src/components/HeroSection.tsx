import { useLanguage } from "@/contexts/LanguageContext";
import { coachRecords } from "@/lib/coachRecords";
import { getWhatsAppLink } from "@/lib/whatsapp";
import { darkTokens } from "./darkTokens";
import { landingPrimary, landingSecondary } from "./landingButtons";

/**
 * The coach on the track fills the scene and melts into the page background;
 * the headline and his own race times (same as on /about) sit on top.
 * Always dark, in both themes, because the text is over the photo.
 */
const HeroSection = () => {
  const { t, language } = useLanguage();
  const tl = t.landing;

  const records = [
    { label: "5 km", time: coachRecords["5k"] },
    { label: "10 km", time: coachRecords["10k"] },
    { label: tl.half, time: coachRecords.half },
    { label: t.hero.records.marathon, time: coachRecords.marathon },
  ];

  return (
    <section
      id="home"
      style={darkTokens}
      className="dark relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-background text-foreground lg:min-h-[min(100svh,57vw)]"
    >
      {/* The photo itself fades out (mask), so there is no edge where it meets the page */}
      <picture>
        <source media="(min-width: 1024px)" srcSet="/images/landing/track.webp" />
        <img
          src="/images/landing/track-sm.webp"
          alt={t.hero.imageAlt}
          fetchPriority="high"
          className="absolute inset-x-0 top-0 -z-10 aspect-[1089/1395] max-h-[62svh] w-full object-cover object-top [mask-image:linear-gradient(to_top,transparent_4%,#000_42%)] lg:left-auto lg:right-0 lg:aspect-auto lg:h-full lg:max-h-none lg:w-[74%] lg:[mask-composite:intersect] lg:[mask-image:linear-gradient(to_right,transparent_2%,#000_46%),linear-gradient(to_top,transparent,#000_26%)]"
        />
      </picture>

      <div className="container mx-auto px-4 pt-24 md:px-6">
        <h1 className="font-display text-[clamp(3rem,14vw,5.5rem)] font-extrabold leading-[0.95] tracking-[-0.04em] lg:text-[clamp(4.5rem,7vw,6.75rem)]">
          <span className="block">{tl.headline[0]}</span>
          <span className="block text-primary">{tl.headline[1]}</span>
        </h1>
        <p className="mt-4 max-w-md text-pretty text-base leading-relaxed text-foreground/80 md:text-lg lg:mt-7">{tl.intro}</p>

        <div className="mt-6 flex gap-3 lg:mt-8">
          <a href={getWhatsAppLink(language)} target="_blank" rel="noopener noreferrer" className={`${landingPrimary} max-sm:flex-[3] max-sm:px-3`}>
            {tl.whatsapp}
          </a>
          <a href="#pricing" className={`${landingSecondary} max-sm:flex-[2] max-sm:px-3`}>
            {tl.plans}
          </a>
        </div>

        <h2 className="mt-7 text-sm font-semibold text-foreground/80 lg:mt-14">{tl.records}</h2>
        <dl className="mt-2 grid grid-cols-4 gap-x-2 pb-8 lg:flex lg:gap-x-14 lg:pb-10">
          {records.map((r) => (
            <div key={r.label} className="flex flex-col-reverse justify-end">
              <dt className="text-xs leading-tight text-foreground/70 md:text-sm">{r.label}</dt>
              <dd className="font-display text-lg font-extrabold tabular-nums tracking-tight md:text-3xl">{r.time}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};

export default HeroSection;
