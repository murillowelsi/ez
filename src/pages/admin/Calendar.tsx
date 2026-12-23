import { GlassButton, GlassButtonGroup, GlassButtonGroupItem, GlassTabs } from "@/components/liquid-glass";
import { useIsMobile } from "@/hooks/use-mobile";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { SOFT_BUTTON } from "@/components/admin/dashboard/styles";
import { WorkoutSteps } from "@/components/workout/WorkoutPreview";
import { ChatService } from "@/services/chat";
import AdminLayout from "@/components/AdminLayout";
import UpcomingEventsBanner from "@/components/admin/UpcomingEventsBanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  deleteAssignment,
  rescheduleAssignment,
  setAssignmentWorkout,
  getAllAssignmentsWithDetails,
} from "@/services/workoutAssignmentsService";
import { getUsersByRole } from "@/services/usersService";
import type { User } from "@/types/user";
import type { WorkoutType } from "@/types/workout";
import type { AssignmentWithDetails } from "@/types/workoutAssignment";
import { SessionResults } from "@/components/workout/SessionResults";
import { addDays, addMonths, startOfDay, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, isTomorrow, isWeekend, startOfMonth, startOfWeek, subMonths } from "date-fns";
import { GrSwim, GrBike, GrRun } from "react-icons/gr";
import {
  Ban,
  Check,
  Clock,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  CalendarClock,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  MessageSquareText,
} from "lucide-react";
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { DndContext, DragOverlay, PointerSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { toDayString } from "@/utils/scheduledDay";
import { createPortal } from "react-dom";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CalendarAssignDialog } from "@/components/workout/CalendarAssignDialog";
import { useLanguage } from "../../contexts/LanguageContext";
import { getWorkoutEditPath } from "@/utils/workoutPaths";
import { workoutLabels } from "@/utils/workoutLabels";
import { Calendar as DayPickerCalendar } from "@/components/ui/calendar";
import { useAuth } from "@/contexts/AuthContext";
import { duplicateWorkoutForAthlete } from "@/services/workoutsService";
import { dateLocale, formatDate } from "@/lib/dates";
import { CalendarSkeleton } from "@/components/feedback/skeletons";
import {
  athleteChipClass,
  athleteColorVars,
  athleteDotClass,
  buildAthleteColorMap,
  type AthleteColor,
} from "@/lib/athleteColors";
import { SPORT_BG, sportKey } from "@/components/timeline/sport";

/** The sport, as a solid dot: the chip around it carries the athlete's colour */
function SportMark({ type, size = "sm" }: { type: WorkoutType; size?: "sm" | "lg" }) {
  const Icon = workoutTypeIcons[type];
  return (
    <span
      className={cn("grid shrink-0 place-items-center rounded-full text-white", SPORT_BG[sportKey(type)], size === "lg" ? "h-9 w-9" : "h-4 w-4")}
    >
      <Icon className={size === "lg" ? "h-5 w-5" : "h-2.5 w-2.5"} aria-hidden />
    </span>
  );
}

const workoutTypeIcons: Record<WorkoutType, React.ElementType> = {
  running: GrRun,
  cycling: GrBike,
  swimming: GrSwim,
  strength: Dumbbell,
};

type Status = "done" | "skipped" | "late" | "planned";

const STATUS_PILL: Record<Status, string> = {
  done: "bg-success-ink/15 text-success-ink",
  skipped: "bg-destructive/15 text-destructive-ink",
  late: "bg-warning-ink/15 text-warning-ink",
  planned: "bg-foreground/10 text-muted-foreground",
};

const statusOf = (a: AssignmentWithDetails): Status =>
  a.completedAt ? "done" : a.skipped ? "skipped" : !a.selfLogged && a.scheduledDate < startOfDay(new Date()) ? "late" : "planned";

function StatusIcon({ status, className }: { status: Status; className?: string }) {
  const { t } = useLanguage();
  const legend = t.admin.calendar.legend;
  if (status === "done") return <Check className={cn("h-3 w-3 shrink-0", className)} aria-label={t.admin.calendar.done} />;
  if (status === "skipped") return <Ban className={cn("h-3 w-3 shrink-0 text-destructive-ink", className)} aria-label={legend.skipped} />;
  if (status === "late") return <Clock className={cn("h-3 w-3 shrink-0 text-warning-ink", className)} aria-label={legend.late} />;
  return null;
}

/** What a workout looks like on the grid; the drag preview uses it too */
function ChipBody({ assignment, detailed }: { assignment: AssignmentWithDetails; detailed?: boolean }) {
  const { t } = useLanguage();
  const status = statusOf(assignment);
  return (
    <>
      <SportMark type={assignment.workout.type} />
      <span className="min-w-0">
        <span className={cn("block truncate", status === "done" && "line-through")}>
          {assignment.athlete.displayName.split(" ")[0]}
        </span>
        {detailed && <span className="line-clamp-2 block whitespace-normal text-[11px] leading-snug text-muted-foreground">{assignment.workout.name}</span>}
      </span>
      <span className="ml-auto flex shrink-0 items-center gap-1">
        {assignment.athleteNotes && <MessageSquareText className="h-3 w-3 text-primary" aria-label={t.admin.results.note} />}
        <StatusIcon status={status} />
      </span>
    </>
  );
}

const chipClass = (assignment: AssignmentWithDetails, detailed?: boolean) =>
  cn(
    "w-full text-left text-xs px-1.5 py-0.5 rounded-full truncate flex items-center gap-1",
    detailed && "gap-2 rounded-xl px-2 py-1.5",
    athleteChipClass,
    statusOf(assignment) === "done" && "opacity-60",
    statusOf(assignment) === "skipped" && "border border-dashed border-destructive-ink/60 opacity-80"
  );

/** Planned and missed sessions can be dragged to another day; what was done stays put */
const DayChip = forwardRef<HTMLButtonElement, {
  assignment: AssignmentWithDetails;
  detailed?: boolean;
  color?: AthleteColor;
  onClick: () => void;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color" | "onClick">>(function DayChip({ assignment, detailed, color, onClick, ...rest }, ref) {
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: assignment.id,
    disabled: !!assignment.completedAt || !!assignment.selfLogged,
  });
  return (
    <button
      {...rest}
      {...listeners}
      ref={(node) => {
        setNodeRef(node);
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      onClick={onClick}
      style={athleteColorVars(color)}
      className={cn(chipClass(assignment, detailed), isDragging && "opacity-30")}
    >
      <ChipBody assignment={assignment} detailed={detailed} />
    </button>
  );
});

interface CalendarDayProps {
  /** Week view: every workout, with its name */
  detailed?: boolean;
  date: Date;
  currentMonth: Date;
  assignments: AssignmentWithDetails[];
  athleteColors: Map<string, AthleteColor>;
  onAssignmentClick: (assignment: AssignmentWithDetails) => void;
  onEmptyCellClick: (date: Date) => void;
}

const CalendarDay = ({
  date,
  currentMonth,
  assignments,
  athleteColors,
  onAssignmentClick,
  onEmptyCellClick,
  detailed,
}: CalendarDayProps) => {
  const { t, language } = useLanguage();
  const isCurrentMonth = isSameMonth(date, currentMonth);
  const isTodayDate = isToday(date);
  const isWeekendDay = isWeekend(date);
  const dayAssignments = assignments.filter((a) =>
    isSameDay(a.scheduledDate, date)
  );

  const { setNodeRef, isOver } = useDroppable({ id: toDayString(date) });
  // A month cell holds three rows: with more workouts, the third row is the "+N" button
  const maxVisible = detailed || dayAssignments.length <= 3 ? dayAssignments.length : 2;
  const visibleAssignments = dayAssignments.slice(0, maxVisible);
  const hiddenCount = dayAssignments.length - maxVisible;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "min-h-[120px] border border-border p-1 relative group md:flex md:min-h-0 md:flex-col md:overflow-hidden",
        !isCurrentMonth && "bg-muted/30",
        isWeekendDay && isCurrentMonth && "bg-muted/10",
        isTodayDate && "bg-primary/5 ring-2 ring-primary ring-inset",
        isOver && "bg-primary/15"
      )}
    >
      {/* Date number */}
      <div className="flex shrink-0 items-center justify-between">
        <span
          className={cn(
            "text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full",
            !isCurrentMonth && "text-muted-foreground",
            isTodayDate && "bg-primary text-primary-foreground"
          )}
        >
          {format(date, "d")}
        </span>

        {/* Quick assign button - shows on hover */}
        {isCurrentMonth && (
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={() => onEmptyCellClick(date)}
          >
            <Plus className="h-3 w-3" />
          </Button>
        )}
      </div>

      {/* Assignments */}
      <ScrollArea className="h-[calc(100%-32px)] md:h-auto md:min-h-0 md:flex-1">
        <div className="space-y-1 pr-2">
          {visibleAssignments.map((assignment) => {
            const isCompleted = !!assignment.completedAt;
            const status = statusOf(assignment);

            return (
              <Tooltip key={assignment.id}>
                <TooltipTrigger asChild>
                  <DayChip
                    assignment={assignment}
                    detailed={detailed}
                    color={athleteColors.get(assignment.athleteId)}
                    onClick={() => onAssignmentClick(assignment)}
                  />
                </TooltipTrigger>
                <TooltipContent side="right" className="max-w-[250px]">
                  <div className="space-y-1">
                    <p className="font-medium">
                      {assignment.workout.name}
                      {assignment.selfLogged && (
                        <Badge variant="outline" className="ml-1.5 text-[10px] px-1.5 py-0">{t.admin.calendar.extra}</Badge>
                      )}
                    </p>
                    <p className="text-muted-foreground">
                      {assignment.athlete.displayName}
                    </p>
                    {(status === "skipped" || status === "late") && (
                      <p className="text-xs font-medium">{t.admin.calendar.legend[status]}</p>
                    )}
                    {isCompleted && (
                      <p className="text-green-600 text-xs">
                        {t.admin.calendar.completedOn} {formatDate(assignment.completedAt!, "dateTime", language)}
                      </p>
                    )}
                    {assignment.rpe !== undefined && (
                      <p className="text-xs">
                        {t.admin.results.effort}: {t.admin.results.effortValue.replace("{{n}}", String(assignment.rpe))}
                      </p>
                    )}
                    {assignment.athleteNotes && (
                      <p className="text-xs italic line-clamp-3">“{assignment.athleteNotes}”</p>
                    )}
                  </div>
                </TooltipContent>
              </Tooltip>
            );
          })}

          {/* Show more indicator */}
          {hiddenCount > 0 && (
            <Popover>
              <PopoverTrigger asChild>
                <button className="w-full rounded-full bg-foreground/[0.07] px-1.5 py-0.5 text-center text-xs font-medium text-muted-foreground hover:bg-foreground/[0.12] hover:text-foreground">
                  +{hiddenCount} {t.admin.calendar.more}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-2" align="start">
                <div className="max-h-[320px] overflow-y-auto space-y-1 pr-1">
                  {dayAssignments.map((assignment) => {
                      const isCompleted = !!assignment.completedAt;

                      return (
                        <button
                          key={assignment.id}
                          onClick={() => onAssignmentClick(assignment)}
                          style={athleteColorVars(athleteColors.get(assignment.athleteId))}
                          className={cn(
                            "w-full text-left text-xs p-2 rounded-xl flex items-center gap-2",
                            athleteChipClass,
                            isCompleted && "opacity-60"
                          )}
                        >
                          <SportMark type={assignment.workout.type} />
                          <div className="truncate">
                            <p
                              className={cn(
                                "font-medium",
                                isCompleted && "line-through"
                              )}
                            >
                              {assignment.athlete.displayName}
                            </p>
                            <p className="opacity-75 truncate">
                              {assignment.workout.name}
                            </p>
                          </div>
                          <StatusIcon status={statusOf(assignment)} className="ml-auto" />
                        </button>
                      );
                    })}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};

const AdminCalendar = () => {
  const { t, language } = useLanguage();
  const dateFnsLocale = dateLocale(language);
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // ?date=yyyy-MM-dd (from the dashboard's week card) opens the calendar on that day
  const focusDate = useMemo(() => {
    const raw = searchParams.get("date");
    const parsed = raw ? new Date(`${raw}T12:00:00`) : null;
    return parsed && !isNaN(parsed.getTime()) ? parsed : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [currentMonth, setCurrentMonth] = useState(() => focusDate ?? new Date());
  const [assignments, setAssignments] = useState<AssignmentWithDetails[]>([]);
  const [athletes, setAthletes] = useState<User[]>([]);
  const athleteColors = useMemo(() => buildAthleteColorMap(athletes), [athletes]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"month" | "week">("month");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  // A small distance, so a click still opens the workout
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const [selectedAthleteId, setSelectedAthleteId] = useState<string>("all");
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [preSelectedWorkoutId, setPreSelectedWorkoutId] = useState<string | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [copyingWorkout, setCopyingWorkout] = useState(false);
  const [selectedAssignment, setSelectedAssignment] =
    useState<AssignmentWithDetails | null>(null);
  const [deletingAssignment, setDeletingAssignment] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const todayRef = useRef<HTMLDivElement>(null);
  const stickyHeaderRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  const formatDateLabel = (date: Date) => {
    if (isToday(date)) return t.admin.calendar.today;
    if (isTomorrow(date)) return t.admin.calendar.tomorrow;
    return formatDate(date, "dayName", language);
  };

  const scrollToToday = (behavior: ScrollBehavior = "smooth") => {
    const el = todayRef.current;
    const header = stickyHeaderRef.current;
    if (!el) return;
    // If sub-header is hidden (mobile), fall back to AdminTopBar height (73px)
    const headerBottom =
      header && header.getBoundingClientRect().height > 0
        ? header.getBoundingClientRect().bottom
        : 73;
    const diff = el.getBoundingClientRect().top - headerBottom;
    window.scrollBy({ top: diff, behavior });
  };

  // Generate calendar days for current month view
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const calendarDays = eachDayOfInterval({
    start: calendarStart,
    end: calendarEnd,
  });

  const weekStart = startOfWeek(currentMonth, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: addDays(weekStart, 6) });
  const byWeek = view === "week" && !isMobile;

  // Group days into weeks
  const weeks: Date[][] = [];
  if (byWeek) weeks.push(weekDays);
  else for (let i = 0; i < calendarDays.length; i += 7) {
    weeks.push(calendarDays.slice(i, i + 7));
  }

  // Phones list the month day by day
  const mobileDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const periodLabel = byWeek
    ? `${format(weekDays[0], "d")} – ${formatDate(weekDays[6], "short", language)}`
    : format(currentMonth, "LLLL yyyy", { locale: dateFnsLocale });

  const loadData = async () => {
    try {
      const [assignmentsData, athletesData] = await Promise.all([
        getAllAssignmentsWithDetails(),
        getUsersByRole("athlete"),
      ]);
      setAssignments(assignmentsData);
      setAthletes(athletesData);
    } catch (error) {
      console.error("Error loading calendar data:", error);
      toast({
        title: t.common.error,
        description: t.admin.calendar.toast.loadError,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loading) {
      setTimeout(() => scrollToToday("instant"), 0);
    }
  }, [loading]);

  useEffect(() => {
    if (focusDate ? isSameMonth(currentMonth, focusDate) : isSameMonth(currentMonth, new Date())) {
      setTimeout(() => scrollToToday("instant"), 0);
    } else if (isMobile) {
      window.scrollTo(0, 0);
    }
  }, [currentMonth, focusDate]);

  // Check for return from workout editor with new workout
  useEffect(() => {
    const newWorkoutId = searchParams.get("newWorkoutId");
    if (newWorkoutId) {
      // Restore state from sessionStorage
      const savedState = sessionStorage.getItem("calendarAssignState");
      if (savedState) {
        try {
          const { date } = JSON.parse(savedState);
          if (date) {
            const restoredDate = new Date(date);
            setSelectedDate(restoredDate);
            setCurrentMonth(restoredDate); // Navigate calendar to that month
            setPreSelectedWorkoutId(newWorkoutId);
            setAssignDialogOpen(true);
          }
          // Clean up
          sessionStorage.removeItem("calendarAssignState");
        } catch (e) {
          console.error("Failed to parse calendar state:", e);
        }
      }
      // Remove the query param from URL
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handlePrevMonth = () => {
    setCurrentMonth((prev) => (byWeek ? addDays(prev, -7) : subMonths(prev, 1)));
  };

  const handleNextMonth = () => {
    setCurrentMonth((prev) => (byWeek ? addDays(prev, 7) : addMonths(prev, 1)));
  };

  const handleToday = () => {
    setCurrentMonth(new Date());
  };


  const handleAssignmentClick = (assignment: AssignmentWithDetails) => {
    setSelectedAssignment(assignment);
    setDetailsDialogOpen(true);
  };

  const handleEmptyCellClick = (date: Date) => {
    setSelectedDate(date);
    setAssignDialogOpen(true);
  };

  const handleAssignSuccess = () => {
    loadData();
  };

  const handleEditWorkout = () => {
    if (selectedAssignment) {
      setDetailsDialogOpen(false);
      navigate(getWorkoutEditPath(selectedAssignment.workout));
    }
  };

  // Copy the workout for this athlete only and point the assignment at the copy
  const handleEditForAthlete = async () => {
    if (!selectedAssignment || !currentUser) return;
    setCopyingWorkout(true);
    try {
      const copyId = await duplicateWorkoutForAthlete(
        selectedAssignment.workout,
        selectedAssignment.athlete.displayName,
        currentUser.uid
      );
      await setAssignmentWorkout(selectedAssignment.id, copyId);
      toast({ title: t.admin.calendar.copyCreated });
      setDetailsDialogOpen(false);
      navigate(getWorkoutEditPath({ id: copyId, type: selectedAssignment.workout.type }));
    } catch (error) {
      console.error("Error copying workout:", error);
      toast({ title: t.common.error, variant: "destructive" });
    } finally {
      setCopyingWorkout(false);
    }
  };

  const handleReschedule = async (date: Date | undefined) => {
    if (!selectedAssignment || !date) return;
    setRescheduleOpen(false);
    try {
      const moved = await rescheduleAssignment(selectedAssignment, date);
      if (!moved) {
        toast({ title: t.admin.calendar.dateClash, variant: "destructive" });
        return;
      }
      toast({
        title: t.admin.calendar.dateChanged.replace(
          "{{date}}",
          formatDate(date, "weekdayLong", language)
        ),
      });
      setSelectedAssignment({ ...selectedAssignment, scheduledDate: date });
      loadData();
    } catch (error) {
      console.error("Error rescheduling:", error);
      toast({ title: t.common.error, variant: "destructive" });
    }
  };

  const handleMessageAthlete = async () => {
    if (!selectedAssignment || !currentUser) return;
    try {
      const { athleteId, athlete } = selectedAssignment;
      const chat = await ChatService.createOrGetChat(athleteId, athlete.displayName, currentUser.uid);
      navigate("/admin/chat", { state: { openChatId: chat.id } });
    } catch (error) {
      console.error("Error opening chat:", error);
      toast({ title: t.common.error, variant: "destructive" });
    }
  };

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    setDraggingId(null);
    const assignment = assignments.find((a) => a.id === active.id);
    if (!assignment || !over) return;
    const day = String(over.id);
    if (day === toDayString(assignment.scheduledDate)) return;
    const date = new Date(`${day}T00:00:00`);
    const moveTo = (scheduledDate: Date) =>
      setAssignments((prev) => prev.map((a) => (a.id === assignment.id ? { ...a, scheduledDate } : a)));
    moveTo(date);
    try {
      if (!(await rescheduleAssignment(assignment, date))) {
        moveTo(assignment.scheduledDate);
        toast({ title: t.admin.calendar.dateClash, variant: "destructive" });
        return;
      }
      toast({ title: t.admin.calendar.dateChanged.replace("{{date}}", formatDate(date, "weekdayLong", language)) });
    } catch (error) {
      console.error("Error rescheduling:", error);
      moveTo(assignment.scheduledDate);
      toast({ title: t.common.error, variant: "destructive" });
    }
  };

  const handleDeleteAssignment = async () => {
    if (!selectedAssignment) return;

    setDeletingAssignment(true);
    try {
      await deleteAssignment(selectedAssignment.id);
      toast({
        title: t.admin.calendar.toast.assignmentDeleted,
        description: t.admin.calendar.toast.assignmentDeletedDescription,
      });
      setConfirmDeleteOpen(false);
      setDetailsDialogOpen(false);
      setSelectedAssignment(null);
      loadData();
    } catch (error) {
      console.error("Error deleting assignment:", error);
      toast({
        title: t.common.error,
        description: t.admin.calendar.toast.deleteError,
        variant: "destructive",
      });
    } finally {
      setDeletingAssignment(false);
    }
  };

  // Filter assignments by selected athlete
  const filteredAssignments =
    selectedAthleteId === "all"
      ? assignments
      : assignments.filter((a) => a.athleteId === selectedAthleteId);

  const dragged = assignments.find((a) => a.id === draggingId);
  const hasResult = !!(selectedAssignment?.completedAt || selectedAssignment?.skipped || selectedAssignment?.selfLogged);

  if (loading) {
    return (
      <AdminLayout>
        <CalendarSkeleton className="p-4 md:p-8" />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="flex flex-col md:h-full">
        {isMobile && <UpcomingEventsBanner athleteIdFilter={selectedAthleteId} />}
        {/* Header */}
        <div ref={stickyHeaderRef} className="@container sticky top-[73px] md:top-0 px-4 py-3 border-b bg-background z-10">
          {/* Where you are on the left, what you're looking at on the right.
              One line from md up: when it gets tight, words go before anything wraps */}
          <div className="flex flex-wrap items-center gap-2 md:flex-nowrap md:gap-1.5 @3xl:md:gap-2">
            <h1 className="sr-only">{t.admin.calendar.title}</h1>
            <h2 className="min-w-0 mr-auto text-xl font-bold capitalize tracking-tight md:mr-0 md:shrink-0 md:whitespace-nowrap @3xl:md:mr-2 md:text-lg @4xl:md:text-xl @5xl:md:min-w-52 @5xl:md:text-2xl" aria-live="polite">
              <span className="md:hidden @3xl:md:inline">{periodLabel}</span>
              <span className="hidden md:inline @3xl:md:hidden">{byWeek ? periodLabel : format(currentMonth, "LLL yy", { locale: dateFnsLocale })}</span>
            </h2>
            {/* One control for moving through time */}
            <GlassButtonGroup material="clear" size="lg" className="shrink-0 !p-0.5">
              <GlassButtonGroupItem className="md:!px-2 @4xl:md:!px-4" aria-label={t.admin.calendar.previous} onClick={handlePrevMonth}>
                <ChevronLeft />
              </GlassButtonGroupItem>
              <GlassButtonGroupItem className="md:!px-2 @4xl:md:!px-4" onClick={handleToday}>{t.admin.calendar.today}</GlassButtonGroupItem>
              <GlassButtonGroupItem className="md:!px-2 @4xl:md:!px-4" aria-label={t.admin.calendar.next} onClick={handleNextMonth}>
                <ChevronRight />
              </GlassButtonGroupItem>
            </GlassButtonGroup>
            <div className="hidden shrink-0 md:mr-auto md:block">
              {!isMobile && <UpcomingEventsBanner compact athleteIdFilter={selectedAthleteId} />}
            </div>
            {/* What you're looking at, then the one action; a line of its own on phones */}
            <div className="flex w-full items-center gap-2 md:w-auto md:min-w-0">
            {!isMobile && (
              <GlassTabs<"month" | "week">
                aria-label={t.admin.calendar.title}
                value={view}
                onValueChange={setView}
                options={(["month", "week"] as const).map((option) => ({
                  value: option,
                  label: option === "month" ? t.admin.calendar.viewMonth : t.admin.calendar.viewWeek,
                }))}
                className="shrink-0 !p-1.5"
                highlightClassName="bg-neutral-200 dark:bg-neutral-700"
              />
            )}
            <Select value={selectedAthleteId} onValueChange={setSelectedAthleteId}>
              <SelectTrigger className={cn(SOFT_BUTTON, "min-w-0 flex-1 px-4 text-sm md:w-48 md:min-w-20 md:flex-initial md:px-3 @4xl:md:min-w-36 @4xl:md:px-4")} aria-label={t.admin.calendar.allAthletes}>
                <SelectValue placeholder={t.admin.calendar.allAthletes} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.admin.calendar.allAthletes}</SelectItem>
                {athletes.map((athlete) => (
                  <SelectItem key={athlete.id} value={athlete.id}>
                    <span className="flex items-center gap-2">
                      <span
                        className={cn("h-2.5 w-2.5 rounded-full shrink-0", athleteDotClass)}
                        style={athleteColorVars(athleteColors.get(athlete.id))}
                      />
                      {athlete.displayName}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <GlassButton material="tinted" aria-label={t.admin.dashboard.assign} className="!h-11 shrink-0 bg-primary text-primary-foreground" icon={<Plus />} iconPosition="start" onClick={() => handleEmptyCellClick(startOfDay(new Date()))}>
              <span className="md:hidden @3xl:md:inline">{t.admin.dashboard.assign}</span>
            </GlassButton>
            </div>
          </div>
        </div>

        {/* Calendar Grid — desktop only */}
        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragStart={({ active }) => setDraggingId(String(active.id))}
          onDragCancel={() => setDraggingId(null)}
          onDragEnd={handleDragEnd}
        >
        <div className="hidden md:block min-h-0 flex-1 px-3 py-2">
          <div className="ez-month flex h-full flex-col">
            {/* Day headers */}
            <div className="grid grid-cols-7 gap-0 mb-1">
              {t.admin.calendar.days.map((day) => (
                <div
                  key={day}
                  className="text-center text-xs font-medium text-muted-foreground"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Week rows */}
            <div className="grid min-h-0 flex-1 auto-rows-[minmax(0,1fr)] grid-cols-1 gap-0">
              {weeks.map((week, weekIndex) => (
                <div key={weekIndex} className="grid min-h-0 grid-cols-7 grid-rows-[minmax(0,1fr)] gap-0">
                  {week.map((day) => (
                    <CalendarDay
                      key={day.toISOString()}
                      date={day}
                      currentMonth={byWeek ? day : currentMonth}
                      detailed={byWeek}
                      assignments={filteredAssignments}
                      athleteColors={athleteColors}
                      onAssignmentClick={handleAssignmentClick}
                      onEmptyCellClick={handleEmptyCellClick}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {createPortal(
        <DragOverlay dropAnimation={null}>
          {dragged && (
            <div style={athleteColorVars(athleteColors.get(dragged.athleteId))} className={cn(chipClass(dragged, byWeek), "shadow-lg")}>
              <ChipBody assignment={dragged} detailed={byWeek} />
            </div>
          )}
        </DragOverlay>,
          document.body
        )}
        </DndContext>

        {/* Mobile List View — visible below md breakpoint */}
        <div className="md:hidden flex-1 overflow-auto divide-y divide-border/50">
          {mobileDays.map((day) => {
              const dayAssignments = filteredAssignments.filter((a) =>
                isSameDay(a.scheduledDate, day)
              );
              const isTodayDate = isToday(day);
              const hasWorkouts = dayAssignments.length > 0;

              return (
                <div
                  key={day.toISOString()}
                  ref={(focusDate ? isSameDay(day, focusDate) : isTodayDate) ? todayRef : undefined}
                  className={cn(
                    "transition-colors",
                    isTodayDate && "bg-primary/5"
                  )}
                >
                  {/* Date Header */}
                  <div className="px-4 py-3 flex items-center gap-3">
                    {isTodayDate && (
                      <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    )}
                    <div className="flex-1">
                      <span
                        className={cn(
                          "font-semibold",
                          isTodayDate ? "text-primary" : "text-foreground"
                        )}
                      >
                        {formatDateLabel(day)}
                      </span>
                      <span className="text-muted-foreground ml-2">
                        {formatDate(day, "short", language)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {hasWorkouts && (
                        <Badge
                          variant={isTodayDate ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {dayAssignments.length}{" "}
                          {dayAssignments.length > 1
                            ? t.admin.calendar.workouts
                            : t.admin.calendar.workout}
                        </Badge>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground"
                        onClick={() => handleEmptyCellClick(day)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Assignments for this day */}
                  {hasWorkouts && (
                    <div className="px-4 pb-3">
                      {dayAssignments.map((assignment) => {
                        const isCompleted = !!assignment.completedAt;

                        return (
                          <button
                            key={assignment.id}
                            onClick={() => handleAssignmentClick(assignment)}
                            className="w-full mb-2 text-left"
                          >
                            <Card
                              className={cn(
                                "transition-all hover:shadow-md",
                                isCompleted
                                  ? "bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800"
                                  : "hover:border-primary/50"
                              )}
                            >
                              <CardContent className="p-3">
                                <div className="flex items-center gap-3">
                                  <div
                                    style={athleteColorVars(athleteColors.get(assignment.athleteId))}
                                    className="rounded-full p-0.5 ring-2 ring-[hsl(var(--ah)_var(--as)_var(--al))]"
                                  >
                                    <SportMark type={assignment.workout.type} size="lg" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p
                                      className={cn(
                                        "font-medium truncate",
                                        isCompleted &&
                                          "line-through text-muted-foreground"
                                      )}
                                    >
                                      {assignment.workout.name}
                                      {assignment.selfLogged && (
                                        <Badge variant="outline" className="ml-1.5 text-[10px] px-1.5 py-0">{t.admin.calendar.extra}</Badge>
                                      )}
                                    </p>
                                    <p className="text-xs text-muted-foreground truncate">
                                      {assignment.athlete.displayName} · {workoutLabels(t).type(assignment.workout.type)}
                                      {assignment.rpe !== undefined &&
                                        ` · ${t.admin.results.effort} ${t.admin.results.effortValue.replace("{{n}}", String(assignment.rpe))}`}
                                    </p>
                                    {assignment.athleteNotes && (
                                      <p className="text-xs text-primary truncate flex items-center gap-1 mt-0.5">
                                        <MessageSquareText className="h-3 w-3 shrink-0" />
                                        <span className="truncate italic">{assignment.athleteNotes}</span>
                                      </p>
                                    )}
                                  </div>
                                  {(statusOf(assignment) === "skipped" || statusOf(assignment) === "late") && (
                                    <StatusIcon status={statusOf(assignment)} className="h-5 w-5" />
                                  )}
                                  {isCompleted ? (
                                    <Badge
                                      variant="secondary"
                                      className="bg-green-100 text-green-700 dark:bg-green-900/50 shrink-0"
                                    >
                                      {t.admin.calendar.done}
                                    </Badge>
                                  ) : (
                                    <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
        </div>

        {/* Legend: the chip says who, the dot says which sport */}
        <div className="p-4 border-t bg-background md:shrink-0 md:px-4 md:py-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm md:text-xs">
            {(["swimming", "cycling", "running", "strength"] as WorkoutType[]).map((type) => (
              <span key={type} className="flex items-center gap-1.5">
                <SportMark type={type} />
                {workoutLabels(t).type(type)}
              </span>
            ))}
            <span className="h-4 w-px bg-border" aria-hidden />
            {athletes
              .filter((a) => filteredAssignments.some((x) => x.athleteId === a.id && (byWeek ? weekDays.some((d) => isSameDay(d, x.scheduledDate)) : isSameMonth(x.scheduledDate, currentMonth))))
              .map((athlete) => (
                <span key={athlete.id} className="flex items-center gap-1.5">
                  <span className={cn("h-3 w-3 rounded-sm", athleteDotClass)} style={athleteColorVars(athleteColors.get(athlete.id))} />
                  {athlete.displayName.split(" ")[0]}
                </span>
              ))}
            <span className="flex items-center gap-1 text-muted-foreground">
              <Check className="h-3 w-3" />
              {t.admin.calendar.legend.completed}
            </span>
            {(["skipped", "late"] as const).map((status) => (
              <span key={status} className="flex items-center gap-1 text-muted-foreground">
                <StatusIcon status={status} />
                {t.admin.calendar.legend[status]}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Assignment Details Modal: who and how it went, what it is, then the actions */}
      <ResponsiveModal
        open={detailsDialogOpen}
        onOpenChange={setDetailsDialogOpen}
        title={selectedAssignment?.workout.name ?? ""}
        description={
          selectedAssignment
            ? `${
                selectedAssignment.workout.type === "strength"
                  ? t.admin.assign.exercisesCount.replace("{{n}}", String(selectedAssignment.workout.exercises?.length || 0))
                  : t.admin.assign.stagesCount.replace("{{n}}", String(selectedAssignment.workout.stages.length))
              } · ${workoutLabels(t).type(selectedAssignment.workout.type)}`
            : undefined
        }
        footer={
          selectedAssignment && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-col-reverse gap-2 md:flex-row md:items-center">
                <Button
                  variant="ghost"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="h-11 rounded-full text-destructive-ink hover:bg-destructive/10 hover:text-destructive-ink md:mr-auto"
                >
                  <Trash2 />
                  {t.common.delete}
                </Button>
                <Button variant="ghost" className={SOFT_BUTTON} onClick={handleMessageAthlete}>
                  <MessageCircle />
                  {t.admin.calendar.message}
                </Button>
                <Button variant="ghost" className={SOFT_BUTTON} onClick={handleEditWorkout} title={t.admin.calendar.editForAllHint}>
                  {t.admin.calendar.editForAll}
                </Button>
                <Button className="h-11 rounded-full px-5" onClick={handleEditForAthlete} disabled={copyingWorkout}>
                  {copyingWorkout ? <Loader2 className="animate-spin" /> : <Pencil />}
                  {t.admin.calendar.editForAthlete.replace("{{name}}", selectedAssignment.athlete.displayName.split(" ")[0])}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground md:text-right">{t.admin.calendar.editForAllHint}</p>
            </div>
          )
        }
      >
        {selectedAssignment && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-foreground/[0.06] p-3">
              <span style={athleteColorVars(athleteColors.get(selectedAssignment.athleteId))} className="rounded-full p-0.5 ring-2 ring-[hsl(var(--ah)_var(--as)_var(--al))]">
                <CachedAvatar
                  src={selectedAssignment.athlete.photoURL}
                  alt=""
                  fallback={selectedAssignment.athlete.displayName.charAt(0).toUpperCase()}
                  className="h-10 w-10"
                />
              </span>
              <p className="mr-auto min-w-0 truncate text-base font-semibold">{selectedAssignment.athlete.displayName}</p>
              <span className={cn("flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium", STATUS_PILL[statusOf(selectedAssignment)])}>
                <StatusIcon status={statusOf(selectedAssignment)} className="h-4 w-4 text-current" />
                {statusOf(selectedAssignment) === "done"
                  ? `${t.admin.calendar.completedOn} ${formatDate(selectedAssignment.completedAt!, "dateTime", language)}`
                  : t.admin.calendar.legend[statusOf(selectedAssignment) as "skipped" | "late" | "planned"]}
              </span>
              <Popover open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
                <PopoverTrigger asChild>
                  <Button variant="ghost" className={cn(SOFT_BUTTON, "h-9")} aria-label={t.admin.calendar.changeDate}>
                    <CalendarClock />
                    {formatDate(selectedAssignment.scheduledDate, "long", language)}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <p className="px-3 pt-3 text-xs font-medium text-muted-foreground">{t.admin.calendar.changeDate}</p>
                  <DayPickerCalendar
                    mode="single"
                    selected={selectedAssignment.scheduledDate}
                    onSelect={handleReschedule}
                    locale={dateFnsLocale}
                    weekStartsOn={1}
                    defaultMonth={selectedAssignment.scheduledDate}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className={cn("grid gap-4", hasResult && "md:grid-cols-2")}>
              <div className="min-w-0 space-y-3">
                <WorkoutSteps workout={selectedAssignment.workout} />
                {selectedAssignment.workout.notes && (
                  <div>
                    <p className="mb-1 text-sm text-muted-foreground">{t.admin.calendar.notes}</p>
                    <p className="rounded-2xl bg-foreground/[0.06] p-3 text-sm">{selectedAssignment.workout.notes}</p>
                  </div>
                )}
              </div>
              {hasResult && (
                <div className="min-w-0">
                  <p className="mb-2 text-sm text-muted-foreground">{t.admin.results.title}</p>
                  <SessionResults
                    assignment={selectedAssignment}
                    history={assignments.filter((a) => a.athleteId === selectedAssignment.athleteId)}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </ResponsiveModal>

      {/* Delete Assignment Confirm */}
      <ResponsiveConfirm
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={t.admin.calendar.deleteAssignment}
        description={t.admin.calendar.deleteAssignmentDescription}
        confirmLabel={t.common.delete}
        destructive
        loading={deletingAssignment}
        onConfirm={handleDeleteAssignment}
      />

      {/* Assign Workout Dialog */}
      <CalendarAssignDialog
        selectedDate={selectedDate}
        open={assignDialogOpen}
        onOpenChange={setAssignDialogOpen}
        onSuccess={handleAssignSuccess}
        preSelectedWorkoutId={preSelectedWorkoutId}
        onClearPreSelectedWorkout={() => setPreSelectedWorkoutId(null)}
      />
    </AdminLayout>
  );
};

export default AdminCalendar;
