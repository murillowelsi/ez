import { GlassRow } from "@/components/glass/GlassRow";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarPlus, ChevronDown, Ellipsis, Link2, MessagesSquare, Plus } from "lucide-react";
import { GlassButton } from "@/components/liquid-glass";
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { ChatService } from "@/services/chat";
import type { Team } from "@/types/team";
import type { WorkoutType } from "@/types/workout";

const TYPES: WorkoutType[] = ["running", "cycling", "swimming", "strength"];
const newWorkoutPath = (type: WorkoutType) => (type === "strength" ? "/admin/workouts/strength/new" : `/admin/workouts/new?type=${type}`);

/**
 * Header actions (CD-3, layout A): "Assign workout" is the one primary button;
 * the rest (new workout, team message, invite) live in "Actions". Feed posts
 * start from the + in the top bar.
 * Phones: the same list in a sheet, and Assign as a floating button.
 * All reuse flows that already exist; nothing new is stored.
 */
export function QuickActions({ teams, onAssign }: { teams: Team[]; onAssign: () => void }) {
  const { t } = useLanguage();
  const tv = t.admin.dashboard.v2;
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [sheet, setSheet] = useState(false);

  const messageTeam = async (team: Team) => {
    if (!user) return;
    const chat = await ChatService.createOrGetGroupChat(team.id, team.name, user.uid, team.memberIds);
    navigate("/admin/chat", { state: { openChatId: chat.id } });
  };
  const inviteTeam = async (team: Team) => {
    await navigator.clipboard.writeText(`${window.location.origin}/join/${team.inviteToken}`);
    toast({ title: tv.inviteCopied, description: team.name });
  };

  // Phone sheet rows: one per team when there are several
  const perTeam = (label: string, run: (team: Team) => void) =>
    teams.map((team) => ({ key: `${label}-${team.id}`, label: teams.length > 1 ? `${label} · ${team.name}` : label, run: () => run(team) }));

  return (
    <div className="flex items-center gap-2">
      {/* Desktop menu */}
      <div className="hidden md:block">
        <GlassDropdownMenu>
          {/* data-glass-fill: the glass takes this grey instead of the popup's near-black */}
          <GlassDropdownMenuTrigger data-glass-fill="" className="!h-11 dark:!bg-[#343436]">
            {tv.actions}
            <ChevronDown />
          </GlassDropdownMenuTrigger>
          <GlassDropdownMenuContent align="end" className="min-w-60">
            {TYPES.map((type) => (
              <GlassDropdownMenuItem key={type} onSelect={() => navigate(newWorkoutPath(type))}>
                <Plus />
                {tv.newWorkout}: {t.workoutMeta.types[type]}
              </GlassDropdownMenuItem>
            ))}
            <GlassDropdownMenuSeparator />
            {perTeam(tv.teamMessage, messageTeam).map((x) => (
              <GlassDropdownMenuItem key={x.key} onSelect={x.run}>
                <MessagesSquare />
                {x.label}
              </GlassDropdownMenuItem>
            ))}
            {perTeam(tv.inviteAthlete, inviteTeam).map((x) => (
              <GlassDropdownMenuItem key={x.key} onSelect={x.run}>
                <Link2 />
                {x.label}
              </GlassDropdownMenuItem>
            ))}
          </GlassDropdownMenuContent>
        </GlassDropdownMenu>
      </div>

      {/* Phone: Actions opens a sheet */}
      <GlassButton className="!h-11 w-11 !px-0 md:!hidden" aria-label={tv.actions} icon={<Ellipsis />} onClick={() => setSheet(true)} />
      <Drawer open={sheet} onOpenChange={setSheet}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{tv.actions}</DrawerTitle>
          </DrawerHeader>
          <div className="space-y-4 px-4 pb-6">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">{tv.newWorkout}</p>
              <div className="grid grid-cols-2 gap-2">
                {TYPES.map((type) => (
                  <GlassRow key={type} onClick={() => navigate(newWorkoutPath(type))}>
                    <Plus className="h-4 w-4" aria-hidden />
                    {t.workoutMeta.types[type]}
                  </GlassRow>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              {[
                ...perTeam(tv.teamMessage, messageTeam).map((x) => ({ ...x, icon: MessagesSquare })),
                ...perTeam(tv.inviteAthlete, inviteTeam).map((x) => ({ ...x, icon: Link2 })),
              ].map((row) => (
                <GlassRow
                  key={row.key}
                  onClick={() => {
                    setSheet(false);
                    row.run();
                  }}
                >
                  <row.icon className="h-5 w-5 shrink-0" aria-hidden />
                  {row.label}
                </GlassRow>
              ))}
            </div>
          </div>
        </DrawerContent>
      </Drawer>

      {/* The one primary action; on phones it floats */}
      <div className="hidden md:block">
        <GlassButton material="tinted" className="!h-11 bg-primary text-primary-foreground" icon={<CalendarPlus />} iconPosition="start" onClick={onAssign}>
          {t.admin.dashboard.quickAssign}
        </GlassButton>
      </div>
      <div className="fixed bottom-[calc(6.5rem+env(safe-area-inset-bottom))] right-4 z-40 md:hidden">
        <GlassButton size="xl" material="tinted" className="!h-14 !px-6 !text-base bg-primary text-primary-foreground shadow-lg" icon={<CalendarPlus />} iconPosition="start" onClick={onAssign}>
          {t.admin.dashboard.assign}
        </GlassButton>
      </div>
    </div>
  );
}
