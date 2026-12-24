import { useLanguage } from "@/contexts/LanguageContext";
import { getWhatsAppLink } from "@/lib/whatsapp";
import { landingPrimary } from "./landingButtons";

/** Last call before the footer: one question, one button. */
const FinalCallSection = () => {
  const { t, language } = useLanguage();
  const tl = t.landing;

  return (
    <section className="border-t bg-card">
      <div className="container mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 md:px-6 py-12 md:flex-row md:items-center md:justify-between md:py-14">
        <div>
          <h2 className="text-balance font-display text-3xl font-extrabold tracking-tight md:text-4xl">{tl.finalTitle}</h2>
          <p className="mt-2 max-w-xl text-muted-foreground md:text-lg">{tl.finalText}</p>
        </div>
        <a
          href={getWhatsAppLink(language)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${landingPrimary} w-full shrink-0 sm:w-auto`}
        >
          {tl.whatsapp}
        </a>
      </div>
    </section>
  );
};

export default FinalCallSection;
