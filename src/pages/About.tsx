import AchievementsSection from "@/components/AchievementsSection";
import FinalCallSection from "@/components/FinalCallSection";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { darkTokens } from "@/components/darkTokens";
import { SectionHeading } from "@/components/SectionHeading";
import { useLanguage } from "@/contexts/LanguageContext";
import { Check } from "lucide-react";

const About = () => {
  const { t } = useLanguage();
  const { about, certifications } = t;

  const stats = [
    { value: about.stats.experience, label: about.stats.experienceDesc },
    { value: about.stats.clients, label: about.stats.clientsDesc },
    { value: about.stats.level, label: about.stats.levelDesc },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        {/* Same scene as the home hero: always dark, the photo melts into the page */}
        <section
          style={darkTokens}
          className="dark relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-background text-foreground lg:min-h-[min(100svh,57vw)]"
        >
          <img
            src="/images/landing/about.webp"
            alt={t.landing.aboutAlt}
            width={1380}
            height={1440}
            fetchPriority="high"
            className="absolute inset-x-0 top-16 -z-10 h-[56svh] w-full object-cover object-[72%_top] brightness-[.85] [mask-image:linear-gradient(to_top,transparent_2%,#000_45%)] lg:left-auto lg:h-[calc(100%-4rem)] lg:w-[66%] lg:object-top lg:[mask-composite:intersect] lg:[mask-image:linear-gradient(to_right,transparent_2%,#000_48%),linear-gradient(to_top,transparent,#000_26%)]"
          />
          <div className="container mx-auto px-4 pb-10 pt-24 md:px-6 lg:pb-16">
            <h1 className="font-display text-[clamp(3.25rem,16vw,5.5rem)] font-extrabold leading-[0.92] tracking-[-0.04em] lg:text-[clamp(5rem,8vw,7.5rem)]">
              <span className="block">Edgar</span>
              <span className="block">Zanin</span>
            </h1>
            <p className="mt-4 text-lg font-semibold text-primary md:text-2xl">{about.profession}</p>
            <p className="mt-4 max-w-lg text-pretty leading-relaxed text-foreground/80 md:text-lg md:leading-relaxed">{about.bio1}</p>
            <dl className="mt-8 flex gap-8 lg:gap-14">
              {stats.map((s) => (
                <div key={s.value} className="flex flex-col-reverse justify-end">
                  <dt className="text-xs leading-snug text-foreground/70 md:text-sm">{s.label}</dt>
                  <dd className="font-display text-2xl font-extrabold tracking-tight md:text-3xl">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="bg-card lg:grid lg:min-h-[44rem] lg:grid-cols-2">
          <img
            src="/images/landing/bike.webp"
            alt={t.achievements.bikeAlt}
            width={1500}
            height={1270}
            loading="lazy"
            className="aspect-[5/4] w-full object-cover object-[35%_30%] lg:aspect-auto lg:h-full"
          />
          <div className="flex items-center px-4 py-14 md:px-6 lg:px-16 lg:py-20 xl:px-24">
            <p className="max-w-xl text-pretty font-display text-xl font-semibold leading-snug tracking-tight md:text-[1.75rem] md:leading-[1.35]">
              {about.bio2}
            </p>
          </div>
        </section>

        <AchievementsSection />

        <section className="border-t border-border bg-background py-16 md:py-24">
          <div className="container mx-auto grid max-w-6xl gap-2 px-4 md:grid-cols-2 md:gap-14 md:px-6">
            <div>
              <SectionHeading align="left" title={certifications.title} highlight={certifications.subtitle} />
              <p className="-mt-3 max-w-xl text-pretty leading-relaxed text-muted-foreground md:text-lg md:leading-relaxed">
                {certifications.text}
              </p>
              <p className="mt-5 text-sm font-semibold text-foreground">
                {certifications.badges.ymca}
                <br />
                {certifications.badges.ofqual}
              </p>
            </div>
            <ul className="mt-6 divide-y divide-border border-y border-border md:mt-1 md:self-start">
              {certifications.items.map((item) => (
                <li key={item} className="flex items-start gap-3 py-4 font-medium md:py-5">
                  <Check className="mt-0.5 size-5 shrink-0 text-primary-ink" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <FinalCallSection />
      </main>
      <Footer />
    </div>
  );
};

export default About;
