import { SportIcon } from "@/components/icons/sport-icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { useLanguage } from "@/contexts/LanguageContext";
import { sportKey } from "@/components/timeline/sport";
import { cn } from "@/lib/utils";
import type { Workout, WorkoutType } from "@/types/workout";
import { modalityColors } from "@/utils/modalityColors";
import { spanUnits, splitTitle, type LibraryItem, type LibraryKind, type ProfileBar } from "@/utils/workoutLibrary";
import { getWorkoutEditPath } from "@/utils/workoutPaths";
import { ChevronRight, Copy, Edit, Ellipsis, Loader2, Trash2, UserPlus } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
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
    <span aria-hidden className="flex h-7 w-20 shrink-0 items-end gap-px transition-opacity lg:w-24 [@media(hover:hover)]:group-hover/tile:opacity-0 group-has-[[aria-expanded=true]]/tile:opacity-0">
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

function Menu({ workout, title, identical, deletingId, onAssign, onDelete }: RowActions & {
  workout: Workout;
  title: string;
  identical?: { label: string; onClick: () => void };
}) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  return (
    <ActionMenu
      title={title}
      items={[
        { icon: UserPlus, label: t.admin.workouts.assignToAthletes, onClick: () => onAssign(workout) },
        { icon: Edit, label: t.common.edit, onClick: () => navigate(getWorkoutEditPath(workout)) },
        ...(identical ? [{ icon: Copy, ...identical }] : []),
        { icon: Trash2, label: t.common.delete, destructive: true, onClick: () => onDelete(workout) },
      ]}
    >
      <Button variant="ghost" size="sm" className="h-8 w-8 shrink-0 p-0" aria-label={`${t.common.actions}: ${title}`}>
        {deletingId === workout.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ellipsis className="h-4 w-4" />}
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
  const { size, how } = splitTitle(title);
  const under = how ? [showTotal && total, how].filter(Boolean).join(" · ") : "";
  // One flat bar draws nothing worth seeing
  const bars = new Set(item.profile.map((b) => b.level)).size > 1 ? item.profile : [];
  const created = (w: Workout) =>
    tw.copyFrom.replace("{{date}}", w.createdAt.toLocaleDateString(language === "pt" ? "pt-BR" : "en-GB", { day: "numeric", month: "short", year: "numeric" }));
  const identical = tw.identical.replace("{{count}}", String(copies.length + 1));

  const same = copies.length > 0 && <span className="mr-1 shrink-0 font-medium text-primary-ink">{identical}</span>;

  return (
    // A wash of the sport's colour over the panel, as on the calendar
    <li
      style={{ "--sport": `var(--sport-${sportKey(workout.type)})` } as CSSProperties}
      className="group/tile relative flex min-w-0 items-center glass-panel !rounded-[22px] !bg-[hsl(var(--sport)/0.08)] px-4 !shadow-none !border-[hsl(var(--sport)/0.25)] transition-colors hover:!bg-[hsl(var(--sport)/0.16)] max-md:pr-2 dark:!border-white/25 dark:!bg-[hsl(var(--sport)/0.12)] dark:hover:!bg-[hsl(var(--sport)/0.26)]"
    >
      <div className="flex min-w-0 flex-1 flex-col justify-center self-stretch py-2.5">
        <Link to={getWorkoutEditPath(workout)} title={[title, line].filter(Boolean).join("\n")} className="flex min-w-0 flex-1 items-center gap-3 after:absolute after:inset-0 after:rounded-[inherit]">
          {showSport && <SportIcon type={workout.type} className="h-4 w-4 shrink-0" style={{ color }} aria-hidden />}
          <span className="min-w-0 flex-1">
            <span className={cn("block font-semibold leading-snug", how ? "truncate text-base" : "line-clamp-2 text-sm")}>{size}</span>
            {under ? (
              <span className="block truncate text-xs text-foreground/70">{same}{under}</span>
            ) : (line || showTotal || same) && (
              <span className="mt-0.5 flex min-w-0 gap-1.5 text-xs text-muted-foreground">
                {same}
                {showTotal && <span className="shrink-0 font-medium tabular-nums text-foreground/80">{total}</span>}
                {line && <span className="truncate">{line}</span>}
              </span>
            )}
          </span>
          {!small && <Profile bars={bars} color={color} />}
        </Link>
      </div>
      {/* With a mouse it shows where the pointer is; a finger has no such hint, so there it stays */}
      <span className="relative z-10 ml-2 shrink-0 transition-opacity [@media(hover:hover)]:absolute [@media(hover:hover)]:right-2.5 [@media(hover:hover)]:top-1/2 [@media(hover:hover)]:-translate-y-1/2 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/tile:opacity-100 [@media(hover:hover)]:group-focus-within/tile:opacity-100 [@media(hover:hover)]:has-[[aria-expanded=true]]:opacity-100">
        <Menu workout={workout} title={title} identical={copies.length > 0 ? { label: identical, onClick: () => setOpen(true) } : undefined} {...actions} />
      </span>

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

/** How many columns the grid has now */
function useColumns(list: RefObject<HTMLUListElement | null>) {
  const [columns, setColumns] = useState(1);
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const read = () => setColumns(getComputedStyle(el).gridTemplateColumns.split(" ").length);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [list]);
  return columns;
}

/** One group of the coach's library. Without a sport it is the plain list, newest first. */
export function WorkoutLibrarySection({ type, kind, items, showSport, rows, ...actions }: RowActions & {
  type?: WorkoutType;
  kind?: LibraryKind;
  items: LibraryItem[];
  /** The list mixes sports: name them. With one sport, the tab above already does. */
  showSport: boolean;
  /** Lines of cards until the heading is pressed; left out, every workout shows */
  rows?: number;
}) {
  const { t } = useLanguage();
  const small = kind === "steady";
  const [all, setAll] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const columns = useColumns(list);
  // Phones have one or two columns: a line there would be next to nothing
  const limit = rows ? Math.max(columns * rows, small ? 4 : 2) : Infinity;
  const more = items.length > limit;
  const shown = useMemo(() => {
    if (all || !more) return items;
    // The newest ones, in the group's own order
    const newest = new Set([...items].sort((a, b) => b.workout.createdAt.getTime() - a.workout.createdAt.getTime()).slice(0, limit));
    return items.filter((i) => newest.has(i));
  }, [items, all, more, limit]);
  const heading = (
    <>
      {type && showSport && <SportIcon type={type} className="h-4 w-4 shrink-0" style={{ color: modalityColors[type] }} aria-hidden />}
      {!type ? t.admin.workouts.view.newest : showSport || !kind || kind === "strength" ? t.workoutMeta.types[type] : t.admin.workouts.kinds[kind]}
      {showSport && kind && kind !== "strength" && <span className="font-normal text-muted-foreground">{t.admin.workouts.kinds[kind]}</span>}
      <span className="font-normal tabular-nums text-muted-foreground">{items.length}</span>
    </>
  );
  return (
    <section>
      <h2 className="mb-1.5 text-sm font-semibold">
        {more ? (
          <button
            type="button"
            aria-expanded={all}
            title={all ? t.admin.workouts.seeLess : t.admin.workouts.seeAll}
            onClick={() => setAll(!all)}
            className="group/head flex min-h-9 max-w-full items-center gap-2 rounded-full px-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            {heading}
            <ChevronRight
              aria-hidden
              className={cn("-ml-1 h-4 w-4 shrink-0 text-muted-foreground transition group-hover/head:text-foreground", all && "rotate-90")}
            />
          </button>
        ) : (
          <span className="flex min-h-9 items-center gap-2 px-1">{heading}</span>
        )}
      </h2>
      <ul ref={list} className={cn("grid gap-2", small ? "grid-cols-2 md:grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))]" : "lg:grid-cols-2 2xl:grid-cols-3")}>
        {shown.map((item) => (
          <Tile key={item.workout.id} item={item} showSport={showSport && !type} small={small} {...actions} />
        ))}
      </ul>
    </section>
  );
}
