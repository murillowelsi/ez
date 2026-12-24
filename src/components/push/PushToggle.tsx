import { Bell, BellOff } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePush } from "@/hooks/usePush";
import { SettingsRow } from "@/components/settings/SettingsRow";

/** "Notifications" row of the settings window */
export function PushToggle({ onGuide }: { onGuide: () => void }) {
  const { t } = useLanguage();
  const p = t.push.toggle;
  const { state, busy, isIOSDevice, enable, disable } = usePush();

  // On and off are the switch's to say; the line below the name is for what it cannot
  const status =
    state === "blocked"
      ? isIOSDevice
        ? p.blockedIOS
        : p.blockedBrowser
      : state === "unsupported"
      ? p.unsupported
      : state === "needs-install"
      ? p.needsInstall
      : null;

  const toggle = (checked: boolean) => {
    if (checked) void enable();
    else void disable();
  };

  const off = busy || state === "blocked" || state === "unsupported";

  return (
      <SettingsRow
        icon={state === "on" ? Bell : BellOff}
        label={p.label}
        labelId="push-toggle-label"
        onToggle={off || state === "needs-install" ? undefined : () => toggle(state !== "on")}
        hint={
          status && (
            <>
              <span className={state === "blocked" ? "text-warning-ink" : "text-muted-foreground"}>{status}</span>
              {state === "needs-install" && (
                <button type="button" onClick={onGuide} className="block min-h-8 font-semibold text-primary-ink underline-offset-2 hover:underline">
                  {p.howToInstall}
                </button>
              )}
            </>
          )
        }
      >
        {state !== "needs-install" && (
          <Switch
            aria-labelledby="push-toggle-label"
            checked={state === "on"}
            disabled={off}
            onCheckedChange={toggle}
          />
        )}
      </SettingsRow>
  );
}
