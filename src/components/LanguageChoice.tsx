import { GlassTabs } from "@/components/liquid-glass";
import GB from "country-flag-icons/react/3x2/GB";
import PT from "country-flag-icons/react/3x2/PT";
import { useLanguage } from "@/contexts/LanguageContext";

/** English or Portuguese, for the settings window */
export const LanguageChoice = () => {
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
        { value: "en", label: label(GB, "EN") },
        { value: "pt", label: label(PT, "PT") },
      ]}
    />
  );
};

export default LanguageChoice;
