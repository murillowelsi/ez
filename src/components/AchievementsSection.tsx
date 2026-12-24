import { useLanguage } from "@/contexts/LanguageContext";
import { coachRecords } from "@/lib/coachRecords";
import { cn } from "@/lib/utils";

const FULL_KM = [3.8, 180, 42.2];
const HALF_KM = [1.9, 90, 21.1];
const total = (legs: number[]) => legs.reduce((sum, km) => sum + km, 0);
const LEG_TONE = ["bg-foreground", "bg-primary", "bg-primary/45"];

/** What the coach has raced: both triathlons drawn to one scale, then the running times with the marathon up front. */
const AchievementsSection = () => {
  const { t, language } = useLanguage();
  const ta = t.achievements;
  const format = (km: number) => km.toLocaleString(language === "pt" ? "pt-BR" : "en-GB");

  const races = [
    { name: ta.course, legs: FULL_KM },
    { name: ta.courseHalf, legs: HALF_KM },
  ];
  const legNames = [ta.swim, ta.bike, ta.run];
  const otherTimes = [
    { label: t.landing.half, time: coachRecords.half },
    { label: "10 km", time: coachRecords["10k"] },
    { label: "5 km", time: coachRecords["5k"] },
  ];

  return (
    <section className="bg-background py-20 md:py-32">
      <div className="container mx-auto max-w-6xl px-4 md:px-6">
        <h2 className="font-display text-4xl font-extrabold tracking-tight md:text-6xl">
          {ta.title} {ta.titleHighlight.toLowerCase()}
        </h2>
        <p className="mt-4 text-muted-foreground md:text-lg">{ta.scale}</p>

        <div className="mt-12 space-y-12 md:mt-16 md:space-y-16">
          {races.map((race) => (
            <article key={race.name}>
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-display text-xl font-extrabold tracking-tight md:text-3xl">{race.name}</h3>
                <p className="shrink-0 font-display text-xl font-extrabold tabular-nums tracking-tight md:text-3xl">
                  {format(Math.round(total(race.legs)))} km
                </p>
              </div>
              <div
                aria-hidden
                className="mt-4 flex h-10 gap-0.5 md:h-16"
                style={{ width: `${(total(race.legs) / total(FULL_KM)) * 100}%` }}
              >
                {race.legs.map((km, i) => (
                  <span key={legNames[i]} className={cn("first:rounded-l-md last:rounded-r-md", LEG_TONE[i])} style={{ flex: `${km} 0 0` }} />
                ))}
              </div>
              <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground md:gap-x-10 md:text-base">
                {race.legs.map((km, i) => (
                  <li key={legNames[i]} className="flex items-center gap-2">
                    <span aria-hidden className={cn("size-2.5 rounded-xs", LEG_TONE[i])} />
                    <span>
                      <strong className="font-semibold tabular-nums text-foreground">{format(km)} km</strong> {legNames[i]}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <dl className="mt-16 lg:mt-20 lg:flex lg:items-end lg:justify-between lg:gap-12">
          <div className="flex flex-col-reverse">
            <dt className="mt-2 font-semibold md:text-lg">{ta.marathonNote}</dt>
            <dd className="font-display whitespace-nowrap text-6xl md:text-7xl font-extrabold tabular-nums leading-none tracking-tight text-primary-ink">
              {coachRecords.marathon}
            </dd>
          </div>
          <div className="mt-8 grid grid-cols-3 gap-4 md:gap-12 lg:mt-0">
            {otherTimes.map((r) => (
              <div key={r.label} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-sm text-muted-foreground md:mt-2 md:text-lg">{r.label}</dt>
                <dd className="font-display text-2xl font-extrabold tabular-nums leading-none tracking-tight md:text-4xl">{r.time}</dd>
              </div>
            ))}
          </div>
        </dl>

        <p className="mt-12 max-w-xl text-muted-foreground md:mt-16 md:text-lg">
          <strong className="font-semibold text-foreground">{ta.podiums}.</strong> {ta.podiumsText}
        </p>
      </div>
    </section>
  );
};

export default AchievementsSection;
