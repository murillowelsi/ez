import { useEffect, useRef } from "react";

import { Switch as GlassSwitch } from "@/components/liquid-glass/controls/Switch";
import { ACCENT } from "@/components/glass/accent";

interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  /** Id of the text that names it; not needed inside a <label> */
  "aria-labelledby"?: string;
}

/** The library's switch, in the brand's gold */
export function Switch({ checked, onCheckedChange, disabled, "aria-labelledby": labelledBy }: SwitchProps) {
  const box = useRef<HTMLSpanElement>(null);
  // The library names its switch only through a label of its own
  useEffect(() => {
    if (labelledBy) box.current?.querySelector('[role="switch"]')?.setAttribute("aria-labelledby", labelledBy);
  }, [labelledBy]);
  return (
    <span ref={box} data-vaul-no-drag="" className="inline-flex shrink-0">
      <GlassSwitch label="" color={ACCENT} checked={checked} onChange={onCheckedChange} disabled={disabled} />
    </span>
  );
}
