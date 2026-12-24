import { Button } from "@/components/glass/AppButton";
import { GlassRow } from "@/components/glass/GlassRow";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { useLanguage } from "@/contexts/LanguageContext";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

export interface SessionListItem {
  id: string;
  thumb: ReactNode;
  title: string;
  detail: string;
  done: number;
  total: number;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Asked for only while the list is open */
  items: () => SessionListItem[];
  currentId?: string;
  description: string;
  onSelect: (id: string) => void;
  onFinish: () => void;
}

function Rows({ items, currentId, onSelect }: Pick<Props, "items" | "currentId" | "onSelect">) {
  return (
    <div className="space-y-2 p-0.5">
      {items().map((item) => (
        <GlassRow key={item.id} selected={item.id === currentId} onClick={() => onSelect(item.id)}>
          {item.thumb}
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 font-semibold leading-snug">{item.title}</span>
            <span className="block truncate text-sm font-normal tabular-nums text-muted-foreground">{item.detail}</span>
          </span>
          {item.done === item.total ? (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-success text-background">
              <Check className="h-4 w-4" strokeWidth={3} />
            </span>
          ) : (
            <span className="shrink-0 text-sm font-semibold tabular-nums text-muted-foreground">{item.done}/{item.total}</span>
          )}
        </GlassRow>
      ))}
    </div>
  );
}

/** The whole workout: jump to any exercise, or finish. */
export function SessionList({ open, onOpenChange, items, currentId, description, onSelect, onFinish }: Props) {
  const { t } = useLanguage();
  const ts = t.athlete.session;
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={ts.yourWorkout}
      description={description}
      footer={
        <Button type="button" variant="outline" onClick={onFinish} className="!h-12 w-full rounded-full text-base font-bold">
          {ts.finishWorkout}
        </Button>
      }
    >
      <Rows items={items} currentId={currentId} onSelect={onSelect} />
    </ResponsiveModal>
  );
}
