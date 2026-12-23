import { GlassTabs } from "@/components/liquid-glass";
import GB from "country-flag-icons/react/3x2/GB";
import PT from "country-flag-icons/react/3x2/PT";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";

/**
 * Two-up language picker used in the athlete portal (profile drawer and
 * the settings card on the profile page).
 */
export const LanguageChoice = ({ className }: { className?: string }) => {
  const { language, changeLanguage } = useLanguage();

  const label = (Flag: typeof GB, name: string) => (
    <span className="inline-flex items-center gap-2">
      <Flag className="h-4 w-5 shrink-0 rounded-sm" />
      {name}
    </span>
  );

  return (
    <GlassTabs
      aria-label="English / Português"
      value={language as "en" | "pt"}
      onValueChange={changeLanguage}
      options={[
        { value: "en", label: label(GB, "English") },
        { value: "pt", label: label(PT, "Português") },
      ]}
      className={cn("!flex w-full [&>:not(canvas):not(svg)]:flex-1", className)}
    />
  );
};

export default LanguageChoice;
