import { useLanguage } from "@/contexts/LanguageContext";
import { SectionHeading } from "./SectionHeading";

/** How the coaching works, in order, next to the real app (screenshot with made-up demo data). */
const HowItWorksSection = () => {
  const { t, language } = useLanguage();
  const tl = t.landing;

  return (
    <section id="how" className="overflow-hidden bg-background pt-14 md:pt-24">
      <div className="container mx-auto grid max-w-6xl items-center gap-10 px-4 md:px-6 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
        <div className="lg:pb-24">
          <SectionHeading align="left" title={t.howItWorks.title} subtitle={t.services.cta.description} />
          <ol className="space-y-7">
            {tl.steps.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-primary/60 font-display text-base font-extrabold text-primary-ink">
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-lg font-bold leading-9">{step.title}</h3>
                  <p className="max-w-md text-muted-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* The phone runs off the bottom edge of the section */}
        <div className="mx-auto h-[430px] w-[270px] overflow-hidden lg:h-[600px] lg:w-[320px]">
          <div className="rounded-[2.75rem] border border-white/15 bg-black p-2.5 shadow-xl">
            <img
              src={`/images/landing/app-${language}.webp`}
              alt={tl.appAlt}
              width={600}
              height={1298}
              loading="lazy"
              className="block h-auto w-full rounded-[2.2rem]"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
