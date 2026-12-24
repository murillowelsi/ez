import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { landingSecondary } from "./landingButtons";
import { SectionHeading } from "./SectionHeading";

/** Who the coach is, in short; the full story is on /about. */
const CoachSection = () => {
  const { t } = useLanguage();
  const tl = t.landing;

  return (
    <section className="border-t bg-card py-14 md:py-20">
      <div className="container mx-auto grid max-w-6xl items-center gap-8 px-4 md:px-6 md:grid-cols-[2fr_3fr] md:gap-14">
        <img
          src="/images/landing/race.webp"
          alt={tl.aboutAlt}
          width={900}
          height={1114}
          loading="lazy"
          className="aspect-square w-full rounded-2xl object-cover object-[50%_12%] md:aspect-[4/5]"
        />
        <div>
          <SectionHeading align="left" title={tl.aboutTitle} />
          <div className="-mt-3 max-w-xl space-y-4 leading-relaxed text-muted-foreground md:text-lg md:leading-relaxed">
            <p>{t.about.bio1}</p>
            <p>{t.about.certificationHighlight}</p>
          </div>
          <Link to="/about" className={`${landingSecondary} mt-7 w-full sm:w-auto`}>
            {tl.aboutLink}
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CoachSection;
