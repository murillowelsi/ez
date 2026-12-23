import { ChevronLeft } from "lucide-react";
import { GlassButton } from "@/components/liquid-glass";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";

/** The one "go back" control: the same round button on every screen */
export function BackButton({ onClick, label, className }: { onClick: () => void; label?: string; className?: string }) {
  const { t } = useLanguage();
  const name = label ?? t.common.back;

  return (
    <GlassButton
      className={cn("!h-11 w-11 !px-0 [&_svg]:!size-5", className)}
      onClick={onClick}
      aria-label={name}
      title={name}
      icon={<ChevronLeft />}
    />
  );
}
