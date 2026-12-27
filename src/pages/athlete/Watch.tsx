import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { CircleCheck, Loader2, Watch as WatchIcon } from "lucide-react";
import { BackButton } from "@/components/BackButton";
import AthletePortalLayout from "@/components/athlete/AthletePortalLayout";
import { DetailSkeleton } from "@/components/feedback/skeletons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { disconnectWatch, finishWatchConnection, loadWatchStatus, startWatchConnection, useWatchStatus } from "@/services/watchService";

const INTERVALS_SETTINGS = "https://intervals.icu/settings";

/** Connects the athlete's watch, once. Intervals.icu sends them back here with a code. */
const Watch = () => {
  const { t } = useLanguage();
  const w = t.watch;
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const status = useWatchStatus();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  // Read once: the code works a single time, so it leaves the address right away
  const [answer] = useState(() => ({ code: params.get("code"), state: params.get("state"), error: params.get("error") }));
  const [missing, setMissing] = useState<string[]>([]);
  const [finishing, setFinishing] = useState(!!(answer.code && answer.state));
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const load = () => loadWatchStatus(true).catch(() => setFailed(true));
    if (location.search) navigate(location.pathname, { replace: true });
    if (answer.code && answer.state) {
      finishWatchConnection(answer.code, answer.state)
        .then((result) => setMissing(result.missing ?? []))
        .catch(() => {
          toast({ title: w.connectFailed, variant: "destructive" });
          return load();
        })
        .finally(() => setFinishing(false));
    } else {
      if (answer.error && answer.error !== "access_denied") toast({ title: w.connectFailed, variant: "destructive" });
      void load();
    }
  }, [answer, location, navigate, toast, w]);

  // Back from turning the watch on at Intervals.icu
  const waiting = !!status?.connected && status.devices.length === 0;
  useEffect(() => {
    if (!waiting) return;
    const check = () => {
      if (document.visibilityState === "visible") loadWatchStatus(true).catch(() => {});
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [waiting]);

  const connect = async () => {
    setBusy(true);
    try {
      window.location.assign(await startWatchConnection());
    } catch {
      toast({ title: w.connectFailed, variant: "destructive" });
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    try {
      await disconnectWatch();
      setConfirmOff(false);
    } catch {
      toast({ title: w.disconnectFailed, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  // Opened from Intervals.icu there is nothing of the app to go back to
  const goBack = () => (location.key === "default" || answer.code || answer.error ? navigate("/athlete") : navigate(-1));

  const ready = !!status?.connected && !waiting;
  const missingText = [
    missing.includes("CALENDAR:WRITE") && w.missingCalendar,
    missing.includes("SETTINGS:READ") && w.missingSettings,
    w.missingRetry,
  ].filter(Boolean).join(" ");
  const view = ready
    ? { title: w.readyTitle.replace("{{devices}}", status.devices.join(", ")), text: status.marksDone ? `${w.readyText} ${w.readyDone}` : w.readyText }
    : waiting
      ? { title: w.waitingTitle, text: w.waitingText }
      : missing.length
        ? { title: w.missingTitle, text: missingText }
        : answer.error === "access_denied"
          ? { title: w.deniedTitle, text: w.deniedText }
          : status?.expired
            ? { title: w.expiredTitle, text: w.expiredText }
            : { title: w.introTitle, text: w.introText };
  const Mark = ready ? CircleCheck : WatchIcon;
  const steps = ready ? null : waiting ? w.waitingSteps : w.introSteps;

  return (
    <AthletePortalLayout showHeader={false} hideBottomNav>
      <header className="sticky top-0 z-40 bg-background pt-[env(safe-area-inset-top)]">
        <div className="relative mx-auto flex h-14 max-w-lg items-center px-4">
          <BackButton className="!h-10 w-10" onClick={goBack} />
          <h1 className="pointer-events-none absolute inset-x-16 truncate text-center text-lg font-semibold">{w.title}</h1>
        </div>
      </header>

      <div className="mx-auto w-full max-w-lg px-4 pt-3 pb-6">
        {finishing ? (
          <div role="status" className="flex flex-col items-center gap-3 py-24 text-muted-foreground">
            <Loader2 className="size-8 animate-spin" aria-hidden />
            {w.connecting}
          </div>
        ) : status?.available ? (
          <div className="space-y-4">
            <Card className="px-5 py-6">
              <div className="text-center">
                <Mark className={`mx-auto size-14 ${ready ? "text-success-ink" : "text-primary-ink"}`} strokeWidth={1.5} aria-hidden />
                <h2 className="mt-3 font-display text-xl font-bold text-balance">{view.title}</h2>
                <p className="mt-1.5 text-muted-foreground text-balance">{view.text}</p>
              </div>
              {steps && (
                <ol className="mt-5 space-y-3 rounded-2xl bg-foreground/5 p-4">
                  {steps.map((step, i) => (
                    <li key={step} className="flex gap-3">
                      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{i + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              )}
            </Card>

            {waiting ? (
              <Button className="!h-12 w-full rounded-full" onClick={() => window.open(INTERVALS_SETTINGS, "_blank", "noopener")}>
                {w.openIntervals}
              </Button>
            ) : (
              !ready && (
                <Button className="!h-12 w-full rounded-full" disabled={busy} onClick={connect}>
                  {busy && <Loader2 className="size-4 animate-spin" />}
                  {status.expired || missing.length ? w.reconnect : w.connect}
                </Button>
              )
            )}
            {status.connected && !status.marksDone && (
              <Card className="space-y-3 px-5 py-4 text-center">
                <p className="text-sm text-muted-foreground text-balance">{w.doneOffText}</p>
                <Button size="lg" variant={waiting ? "outline" : "default"} className="w-full rounded-full" disabled={busy} onClick={connect}>
                  {busy && <Loader2 className="size-4 animate-spin" />}
                  {w.doneOffButton}
                </Button>
              </Card>
            )}
            {status.connected && (
              <Button variant="secondary" className="!h-12 w-full rounded-full !text-destructive-ink" onClick={() => setConfirmOff(true)}>
                {w.disconnect}
              </Button>
            )}
          </div>
        ) : failed || status ? (
          <p className="py-24 text-center text-muted-foreground text-balance">{w.unavailable}</p>
        ) : (
          <DetailSkeleton />
        )}
      </div>

      <ResponsiveConfirm
        open={confirmOff}
        onOpenChange={setConfirmOff}
        title={w.disconnectTitle}
        description={w.disconnectText}
        confirmLabel={w.disconnect}
        destructive
        loading={busy}
        onConfirm={disconnect}
      />
    </AthletePortalLayout>
  );
};

export default Watch;
