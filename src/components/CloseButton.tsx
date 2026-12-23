import { X } from "lucide-react";
import type { ComponentProps } from "react";
import { GlassButton } from "@/components/liquid-glass";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";

const SIZES = {
  /** Inside a chip */
  xs: "!h-6 w-6 [&_svg]:!size-3",
  /** On a photo, a banner or a toast; still easy to hit with a thumb */
  sm: "!h-8 w-8 [&_svg]:!size-4 after:absolute after:-inset-1 after:content-['']",
  md: "!h-10 w-10 [&_svg]:!size-5",
};

/** The one X: closes, dismisses or takes something away, always as round liquid glass */
export function CloseButton({
  size = "md",
  className,
  ...props
}: Omit<ComponentProps<typeof GlassButton>, "size" | "children" | "icon"> & { size?: keyof typeof SIZES }) {
  const { t } = useLanguage();
  return (
    <GlassButton aria-label={t.common.close} pull={size !== "xs"} {...props} className={cn("!px-0", SIZES[size], className)} icon={<X aria-hidden />} />
  );
}
