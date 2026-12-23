import { GlassTabs } from "@/components/liquid-glass";
import { SportIcon } from "@/components/icons/sport-icons";
import type { WorkoutType } from "@/types/workout";
import { modalityColors } from "@/utils/modalityColors";

const TYPES: WorkoutType[] = ["running", "cycling", "swimming", "strength"];

type Value = WorkoutType | "all";

/** Modality filter of the coach's workout lists: the library's tabs, with a count on each */
export function WorkoutTypeTabs({ value, onChange, counts, allLabel, typeLabel, label }: {
  value: Value;
  onChange: (value: Value) => void;
  counts: Record<Value, number>;
  allLabel: string;
  typeLabel: (type: WorkoutType) => string;
  label: string;
}) {
  const count = (v: Value) => <span className="tabular-nums opacity-60">{counts[v]}</span>;
  return (
    // Five tabs don't fit a narrow phone: they scroll sideways
    <div className="max-w-full overflow-x-auto scrollbar-hide">
      <GlassTabs
        size="sm"
        aria-label={label}
        value={value}
        onValueChange={onChange}
        options={[
          { value: "all" as Value, label: <span className="flex items-center gap-1.5">{allLabel} {count("all")}</span> },
          ...TYPES.map((type) => ({
            value: type as Value,
            label: (
              <span className="flex items-center gap-1.5">
                <SportIcon type={type} className="h-3.5 w-3.5" style={{ color: modalityColors[type] }} aria-hidden />
                {typeLabel(type)} {count(type)}
              </span>
            ),
          })),
        ]}
      />
    </div>
  );
}
