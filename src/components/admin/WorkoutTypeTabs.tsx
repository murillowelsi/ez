import { GlassTabs } from "@/components/liquid-glass";
import { SportIcon } from "@/components/icons/sport-icons";
import type { WorkoutType } from "@/types/workout";
import { modalityColors } from "@/utils/modalityColors";

const TYPES: WorkoutType[] = ["running", "cycling", "swimming", "strength"];

type Value = WorkoutType | "all";

/** Modality filter of the coach's workout lists: the library's tabs, with a count on each */
export function WorkoutTypeTabs({ value, onChange, counts, allLabel, typeLabel, label }: {
  /** Nothing is lit while a search looks through every sport */
  value: Value | null;
  onChange: (value: Value) => void;
  counts: Partial<Record<Value, number>>;
  /** Left out, there is no "all" */
  allLabel?: string;
  typeLabel: (type: WorkoutType) => string;
  label: string;
}) {
  const count = (v: Value) => <span className="tabular-nums opacity-60 max-md:hidden">{counts[v]}</span>;
  return (
    <div className="max-w-full max-md:w-full">
      <GlassTabs
        size="sm"
        aria-label={label}
        // A phone fits the five names, without icon and count
        className="max-md:!flex max-md:w-full max-md:[&>:not(canvas):not(svg)]:min-w-0 max-md:[&>:not(canvas):not(svg)]:flex-1 max-md:[&>:not(canvas):not(svg)]:!px-0 max-md:[&>:not(canvas):not(svg)]:!text-xs"
        value={value}
        onValueChange={onChange}
        options={[
          ...(allLabel ? [{ value: "all" as Value, label: <span className="flex items-center gap-1.5">{allLabel} {count("all")}</span> }] : []),
          ...TYPES.map((type) => ({
            value: type as Value,
            label: (
              <span className="flex items-center gap-1.5">
                <SportIcon type={type} className="h-3.5 w-3.5 max-md:hidden" style={{ color: modalityColors[type] }} aria-hidden />
                {typeLabel(type)} {count(type)}
              </span>
            ),
          })),
        ]}
      />
    </div>
  );
}
