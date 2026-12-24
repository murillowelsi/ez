import {
  GlassToast,
  GlassToastAction,
  GlassToastDescription,
  GlassToaster,
  GlassToastTitle,
} from "@/components/liquid-glass/glass-toast";
import { useLanguage } from "@/contexts/LanguageContext";

/** Filled discs with a white sign, as the iPhone has them */
const ICONS: Record<string, { from: string; to: string; sign: string }> = {
  success: { from: "#4ade80", to: "#16a34a", sign: "M7.6 12.4l3 3 5.8-6.2" },
  error: { from: "#fb7185", to: "#dc2626", sign: "M8.9 8.9l6.2 6.2M15.1 8.9l-6.2 6.2" },
  warning: { from: "#fbbf24", to: "#d97706", sign: "M12 7.2v5.6M12 16.4v.01" },
  info: { from: "#60a5fa", to: "#2563eb", sign: "M12 11.4v5.2M12 7.7v.01" },
};

function ToastIcon({ type }: { type: string }) {
  const icon = ICONS[type];
  if (!icon) return null;
  const fill = `toast-icon-${type}`;
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" className="size-7 shrink-0">
      <defs>
        <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={icon.from} />
          <stop offset="1" stopColor={icon.to} />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="11" fill={`url(#${fill})`} />
      <path d={icon.sign} stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Every notice of the app and of the site, in one place: show one with `toast()` from @/hooks/use-toast */
export function AppToaster() {
  const { t } = useLanguage();

  return (
    <GlassToaster
      labels={{ less: t.common.showLess, clear: t.common.clear }}
      // An open window takes the pointer away from the rest of the page: a notice over it still works
      className="pointer-events-auto"
    >
      {(item) => (
        <GlassToast icon={<ToastIcon type={item.type} />}>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-0.5">
            <GlassToastTitle />
            <GlassToastDescription />
          </div>
          <GlassToastAction />
        </GlassToast>
      )}
    </GlassToaster>
  );
}
