import { useEffect, useRef } from "react";

import { Checkbox as GlassCheckbox } from "@/components/liquid-glass/controls/Checkbox";
import { ACCENT } from "@/components/glass/accent";

interface CheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** Not needed inside a <label> */
  "aria-label"?: string;
}

/** The library's checkbox, in the brand's gold. A tap on it stays here: the row around it may toggle too */
export function Checkbox({ checked, onCheckedChange, "aria-label": name }: CheckboxProps) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (name) box.current?.querySelector('[role="checkbox"]')?.setAttribute("aria-label", name);
  }, [name]);
  return (
    <span ref={box} className="inline-flex shrink-0" onClick={(e) => e.stopPropagation()}>
      <GlassCheckbox label="" color={ACCENT} checked={checked} onChange={onCheckedChange} />
    </span>
  );
}
