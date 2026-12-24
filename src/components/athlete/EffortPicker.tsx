import { GlassTabs } from "@/components/liquid-glass";
import { useLanguage } from "@/contexts/LanguageContext";

const OPTIONS = Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: i + 1 }));

/** "How hard was it?" from 1 to 10, the same after any workout */
export function EffortPicker({ value, onChange }: { value?: number; onChange: (value: number) => void }) {
  const { t } = useLanguage();
  const ts = t.athlete.session.summary;
  return (
    <div className="space-y-3">
      <p className="text-center text-lg font-semibold">{ts.rpeQuestion}</p>
      <GlassTabs
        size="lg"
        aria-label={ts.rpeQuestion}
        highlightClassName="bg-primary"
        className="!flex w-full !gap-0 [&>:not(canvas):not(svg)]:min-w-0 [&>:not(canvas):not(svg)]:flex-1 [&>:not(canvas):not(svg)]:!px-0"
        value={value ? String(value) : null}
        onValueChange={(v) => onChange(Number(v))}
        options={OPTIONS}
      />
      <div className="flex justify-between px-2 text-sm text-muted-foreground">
        <span>{ts.rpeEasy}</span>
        <span>{ts.rpeMax}</span>
      </div>
    </div>
  );
}
