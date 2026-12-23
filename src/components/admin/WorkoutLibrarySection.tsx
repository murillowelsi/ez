import { SportIcon } from "@/components/icons/sport-icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import type { Workout, WorkoutType } from "@/types/workout";
import { modalityColors } from "@/utils/modalityColors";
import { spanUnits, type LibraryItem, type LibraryKind, type ProfileBar } from "@/utils/workoutLibrary";
import { getWorkoutEditPath } from "@/utils/workoutPaths";
import { Edit, EllipsisVertical, Loader2, Trash2, UserPlus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";

interface RowActions {
  deletingId: string | null;
  onAssign: (workout: Workout) => void;
  onDelete: (workout: Workout) => void;
}

/** The workout at a glance: wider is longer, taller is harder */
function Profile({ bars, color }: { bars: ProfileBar[]; color: string }) {
  if (!bars.length) return null;
  return (
    <span aria-hidden className="flex h-7 w-20 shrink-0 items-end gap-px lg:w-24">
      {bars.map((b, i) => (
        <span
          key={i}
          className="min-w-px rounded-[2px]"
          style={{ flex: `${b.weight} 1 0`, height: `${b.level * 20}%`, backgroundColor: color, opacity: 0.25 + b.level * 0.15 }}
        />
      ))}
    </span>
  );
}

function Menu({ workout, title, deletingId, onAssign, onDelete }: RowActions & { workout: Workout; title: string }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  return (
    <ActionMenu
      title={title}
      items={[
        { icon: UserPlus, label: t.admin.workouts.assignToAthletes, onClick: () => onAssign(workout) },
        { icon: Edit, label: t.common.edit, onClick: () => navigate(getWorkoutEditPath(workout)) },
        { icon: Trash2, label: t.common.delete, destructive: true, onClick: () => onDelete(workout) },
      ]}
    >
      <Button variant="ghost" size="sm" className="h-8 w-8 shrink-0 p-0" aria-label={`${t.common.actions}: ${title}`}>
        {deletingId === workout.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <EllipsisVertical className="h-4 w-4" />}
      </Button>
    </ActionMenu>
  );
}

/** One workout. `small` is for steady sessions, where the name says it all: "7 km Z2". */
function Tile({ item, showSport, small, ...actions }: RowActions & { item: LibraryItem; showSport: boolean; small: boolean }) {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const tw = t.admin.workouts;
  const { workout, title, summary, copies } = item;
  const color = modalityColors[workout.type];
  const count = workout.exercises?.length ?? 0;
  const total = workout.type === "strength"
    ? count === 1 ? tw.exercisesCountOne : tw.exercisesCount.replace("{{count}}", String(count))
    : item.total;
  // "7 km Z2" over "7 km" says nothing new
  const squeeze = (text: string) => text.replace(/[()·\s]/g, "").toLowerCase();
  const repeats = (text: string) => [title, spanUnits(title)].some((v) => squeeze(v).includes(squeeze(text)));
  const line = summary && !repeats(summary) ? summary : "";
  const showTotal = !!total && !repeats(total) && !summary.startsWith(total);
  // One flat bar draws nothing worth seeing
  const bars = new Set(item.profile.map((b) => b.level)).size > 1 ? item.profile : [];
  const created = (w: Workout) =>
    tw.copyFrom.replace("{{date}}", w.createdAt.toLocaleDateString(language === "pt" ? "pt-BR" : "en-GB", { day: "numeric", month: "short", year: "numeric" }));
  const identical = tw.identical.replace("{{count}}", String(copies.length + 1));

  return (
    <li className="flex min-w-0 items-center gap-2 rounded-2xl border bg-card pl-4 pr-2.5 transition-colors hover:border-primary/50">
      <div className="flex min-w-0 flex-1 flex-col justify-center self-stretch py-2.5">
        <Link to={getWorkoutEditPath(workout)} className="flex min-w-0 flex-1 items-center gap-3">
          {showSport && <SportIcon type={workout.type} className="h-4 w-4 shrink-0" style={{ color }} aria-hidden />}
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-sm font-semibold leading-snug">{title}</span>
            {(line || showTotal) && (
              <span className="mt-0.5 flex min-w-0 gap-1.5 text-xs text-muted-foreground">
                {showTotal && <span className="shrink-0 font-medium tabular-nums text-foreground/80">{total}</span>}
                {line && <span className="truncate">{line}</span>}
              </span>
            )}
          </span>
          {!small && <Profile bars={bars} color={color} />}
        </Link>
        {copies.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="-mb-1 mt-0.5 min-h-7 self-start text-xs font-medium text-primary hover:underline"
          >
            {identical}
          </button>
        )}
      </div>
      <Menu workout={workout} title={title} {...actions} />

      {copies.length > 0 && (
        <ResponsiveModal open={open} onOpenChange={setOpen} title={title} description={tw.identicalHint} size="sm">
          <ul className="divide-y divide-border/50">
            {[workout, ...copies].map((copy) => (
              <li key={copy.id} className="flex items-center gap-2 py-1">
                <Link to={getWorkoutEditPath(copy)} className="min-w-0 flex-1 truncate py-3 text-sm">{created(copy)}</Link>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 w-9 shrink-0 p-0"
                  aria-label={`${t.common.delete}: ${title}, ${created(copy)}`}
                  onClick={() => { setOpen(false); actions.onDelete(copy); }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        </ResponsiveModal>
      )}
    </li>
  );
}

/** One group of the coach's library. Without a sport it is the plain list, newest first. */
export function WorkoutLibrarySection({ type, kind, items, aside, ...actions }: RowActions & {
  type?: WorkoutType;
  kind?: LibraryKind;
  items: LibraryItem[];
  /** Shares the heading's line (the order switch) */
  aside?: ReactNode;
}) {
  const { t } = useLanguage();
  const small = kind === "steady";
  return (
    <section>
      <div className="mb-2 flex min-h-9 items-center justify-between gap-3">
        <h2 className="flex min-w-0 items-center gap-2 px-1 text-sm font-semibold">
          {type && <SportIcon type={type} className="h-4 w-4 shrink-0" style={{ color: modalityColors[type] }} aria-hidden />}
          {type ? t.workoutMeta.types[type] : t.admin.workouts.view.newest}
          {kind && kind !== "strength" && <span className="font-normal text-muted-foreground">{t.admin.workouts.kinds[kind]}</span>}
          <span className="font-normal tabular-nums text-muted-foreground">{items.length}</span>
        </h2>
        {aside}
      </div>
      <ul className={cn("grid gap-2", small ? "grid-cols-2 md:grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))]" : "lg:grid-cols-2 2xl:grid-cols-3")}>
        {items.map((item) => (
          <Tile key={item.workout.id} item={item} showSport={!type} small={small} {...actions} />
        ))}
      </ul>
    </section>
  );
}
