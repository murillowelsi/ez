import { GlassButton, GlassTabs } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { toast } from "@/hooks/use-toast";
import { SportIcon } from "@/components/icons/sport-icons";
import { sportKey } from "@/components/timeline/sport";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAthleteZones } from "@/hooks/useAthleteZones";
import { cn } from "@/lib/utils";
import { saveAthleteZone } from "@/services/athleteRecordsService";
import {
  limitsInOrder, parseZoneValue, zoneLimits, zoneRange, zoneValueText, ZONE_KINDS, ZONE_RULES, type ZoneKind, type ZoneSetting,
} from "@/utils/zones";
import { useState } from "react";

const SPORT = { hr: null, runPace: "running", power: "cycling", swimPace: "swimming" } as const;

/** The zones of one athlete. The coach fills them in; the athlete only sees the ones that are set. */
export const ZonesPanel = ({ athleteId, readOnly = false, className }: { athleteId: string; readOnly?: boolean; className?: string }) => {
  const { t } = useLanguage();
  const { zones, failed } = useAthleteZones(athleteId);
  const [picked, setPicked] = useState<ZoneKind | null>(null);

  if (failed) return readOnly ? null : <p className="text-sm text-destructive">{t.zones.loadError}</p>;
  if (!zones) return null;
  const kinds = readOnly ? ZONE_KINDS.filter((kind) => zoneLimits(kind, zones[kind])) : ZONE_KINDS;
  if (!kinds.length) return null;

  // The athlete looks up one sport at a time: all of them stacked would fill three screens
  if (readOnly) {
    const kind = picked && kinds.includes(picked) ? picked : kinds[0];
    return (
      <section className={cn("space-y-2", className)} aria-label={t.zones.title}>
        <h2 className="px-1 text-base font-bold">{t.zones.title}</h2>
        {kinds.length > 1 && (
          <GlassTabs
            aria-label={t.zones.title}
            size="md"
            value={kind}
            onValueChange={(v) => setPicked(v as ZoneKind)}
            options={kinds.map((value) => ({ value, label: t.zones.kinds[value].short, "aria-label": t.zones.kinds[value].title }))}
            className="!flex w-full [&>:not(canvas):not(svg)]:flex-1"
          />
        )}
        <ZoneCard key={kind} kind={kind} athleteId={athleteId} saved={zones[kind]} readOnly />
      </section>
    );
  }

  return (
    <section className={cn("space-y-3", className)} aria-label={t.zones.title}>
      <p className="px-1 text-sm text-muted-foreground">{t.zones.coachHint}</p>
      <div className="grid items-start gap-3 sm:grid-cols-2 min-[60rem]:grid-cols-4">
        {kinds.map((kind) => (
          <ZoneCard key={kind} kind={kind} athleteId={athleteId} saved={zones[kind]} readOnly={false} />
        ))}
      </div>
    </section>
  );
};

interface Draft {
  base: string;
  /** Text of each limit while they are set by hand; null = worked out from the base */
  limits: string[] | null;
}

function ZoneCard({ kind, athleteId, saved, readOnly }: { kind: ZoneKind; athleteId: string; saved?: ZoneSetting; readOnly: boolean }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const tz = t.zones;
  const { unit, min, max } = ZONE_RULES[kind];
  const sport = SPORT[kind];
  const color = sport ? `var(--sport-${sportKey(sport)})` : "var(--primary)";

  const toDraft = (s?: ZoneSetting): Draft => ({
    base: zoneValueText(kind, s?.base),
    limits: s?.limits?.map((v) => zoneValueText(kind, v)) ?? null,
  });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const shown = draft ?? toDraft(saved);

  const base = parseZoneValue(kind, shown.base);
  const baseError = shown.base.trim() !== "" && (base === undefined || base < min || base > max);
  const typed = shown.limits?.map((text) => parseZoneValue(kind, text));
  const limits = typed?.every((v): v is number => v !== undefined) ? typed : undefined;
  const limitsError = !!typed && (!limits || !limitsInOrder(kind, limits));
  const setting: ZoneSetting = {
    ...(base !== undefined && !baseError && { base }),
    ...(limits && !limitsError && { limits }),
  };
  const auto = zoneLimits(kind, setting);

  const save = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await saveAthleteZone(athleteId, kind, setting, user.uid);
      setDraft(null);
    } catch (error) {
      console.error("Error saving zones:", error);
      toast({ title: t.common.error, description: tz.saveError, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        {/* Read only, the tab above already names it */}
        {!readOnly && (
          <h3 className="flex items-center gap-2 text-base font-semibold">
            {sport && <SportIcon type={sport} className="h-4 w-4 shrink-0" style={{ color: `hsl(${color})` }} aria-hidden />}
            {tz.kinds[kind].title}
          </h3>
        )}

        {readOnly ? (
          saved?.base && (
            <p className="text-sm text-muted-foreground">
              {tz.kinds[kind].base}: <span className="font-semibold tabular-nums text-foreground">{zoneValueText(kind, saved.base)} {unit}</span>
            </p>
          )
        ) : (
          <div className="space-y-1.5">
            <label htmlFor={`zone-${kind}`} className="block text-sm text-muted-foreground">{tz.kinds[kind].base}</label>
            <GlassInput
              id={`zone-${kind}`}
              className="w-full"
              clearable={false}
              inputMode={ZONE_RULES[kind].pace ? "text" : "numeric"}
              autoComplete="off"
              placeholder={ZONE_RULES[kind].pace ? "mm:ss" : "—"}
              end={<span className="text-sm text-muted-foreground">{unit}</span>}
              value={shown.base}
              aria-invalid={baseError}
              onChange={(e) => setDraft({ ...shown, base: e.target.value })}
            />
            {baseError && (
              <p className="text-xs text-destructive-ink">
                {tz.baseError.replace("{{min}}", zoneValueText(kind, min)).replace("{{max}}", zoneValueText(kind, max))}
              </p>
            )}
          </div>
        )}

        {(auto || shown.limits) && (
          <ol className="space-y-1">
            {Array.from({ length: ZONE_RULES[kind].shares.length + 1 }, (_, i) => (
              <li key={i} className={cn("flex items-center gap-2 text-sm", readOnly ? "h-7" : "h-9")}>
                <span
                  aria-hidden
                  className="h-4 w-1 shrink-0 rounded-full"
                  style={{ backgroundColor: `hsl(${color} / ${0.25 + (0.75 * i) / ZONE_RULES[kind].shares.length})` }}
                />
                <span className="font-semibold">Z{i + 1}</span>
                {!readOnly && shown.limits && i < shown.limits.length ? (
                  <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
                    {tz.upTo}
                    <Input
                      className="h-8 w-20 px-2 text-center tabular-nums"
                      inputMode={ZONE_RULES[kind].pace ? "text" : "numeric"}
                      autoComplete="off"
                      aria-label={`Z${i + 1}: ${tz.upTo} (${unit})`}
                      aria-invalid={typed?.[i] === undefined}
                      value={shown.limits[i]}
                      onChange={(e) => setDraft({ ...shown, limits: shown.limits!.map((v, j) => (j === i ? e.target.value : v)) })}
                    />
                  </label>
                ) : (
                  <span className="ml-auto tabular-nums text-muted-foreground">{zoneRange(kind, setting, i + 1) ?? "—"}</span>
                )}
              </li>
            ))}
          </ol>
        )}
        {limitsError && <p className="text-xs text-destructive-ink">{ZONE_RULES[kind].pace ? tz.paceOrderError : tz.orderError}</p>}

        {!readOnly && (
          <div className="flex flex-wrap gap-2">
            {(auto || shown.limits) && (
              <GlassButton
                className="flex-1"
                // Automatic needs the base to work from
                disabled={!!shown.limits && !base}
                onClick={() => setDraft({ ...shown, limits: shown.limits ? null : auto!.map((v) => zoneValueText(kind, v)) })}
              >
                {shown.limits ? tz.automatic : tz.adjust}
              </GlassButton>
            )}
            {draft && (
              <GlassButton
                material="tinted"
                className="flex-1 bg-primary text-primary-foreground"
                disabled={saving || baseError || limitsError}
                onClick={save}
              >
                {t.common.save}
              </GlassButton>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
