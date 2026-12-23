import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { GlassTabs } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { useToast } from "@/hooks/use-toast";
import { createUser, deleteUser, getAllUsers, updateUser } from "@/services/usersService";
import { getAllAssignmentsWithDetails } from "@/services/workoutAssignmentsService";
import type { User, UserFormData, UserRole } from "@/types/user";
import type { AssignmentWithDetails } from "@/types/workoutAssignment";
import type { WorkoutType } from "@/types/workout";
import { actualDurationSec, estimateWorkoutDurationSec } from "@/utils/workoutDuration";
import AthleteOverviewCard, { type AthleteAggregate } from "@/components/admin/AthleteOverviewCard";
import { isThisWeek } from "date-fns";
import { EllipsisVertical, Loader2, Pencil, Plus, Save, Search, Trash2, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import { AdminEmptyState } from "../../components/admin/AdminEmptyState";
import { AdminPageHeader } from "../../components/admin/AdminPageHeader";
import { ListItemCard } from "../../components/shared/ListItemCard";
import { useAuth } from "../../contexts/AuthContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { ListSkeleton } from "@/components/feedback/skeletons";

function getInitials(name: string) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

/** Edit / delete for one person */
function UserMenu({ label, busy, editLabel, deleteLabel, onEdit, onDelete }: {
  label: string;
  busy?: boolean;
  editLabel: string;
  deleteLabel: string;
  onEdit: () => void;
  onDelete?: () => void;
}) {
  return (
    <GlassDropdownMenu>
      <GlassDropdownMenuTrigger data-glass-fill="" className="!h-10 !w-10 shrink-0 !px-0 dark:!bg-[#343436]" aria-label={label}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <EllipsisVertical className="h-4 w-4" />}
      </GlassDropdownMenuTrigger>
      <GlassDropdownMenuContent>
        <GlassDropdownMenuItem onSelect={onEdit}>
          <Pencil className="h-4 w-4" />
          {editLabel}
        </GlassDropdownMenuItem>
        {onDelete && (
          <GlassDropdownMenuItem destructive onSelect={onDelete}>
            <Trash2 className="h-4 w-4" />
            {deleteLabel}
          </GlassDropdownMenuItem>
        )}
      </GlassDropdownMenuContent>
    </GlassDropdownMenu>
  );
}

const AdminUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [assignments, setAssignments] = useState<AssignmentWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmUser, setConfirmUser] = useState<User | null>(null);
  const [isNewUserOpen, setIsNewUserOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState<Pick<UserFormData, "displayName" | "role">>({ displayName: "", role: "athlete" });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("athletes");
  const [newUserForm, setNewUserForm] = useState<UserFormData>({
    email: "",
    displayName: "",
    role: "athlete",
    password: "",
  });
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const [allUsers, allAssignments] = await Promise.all([
        getAllUsers(),
        getAllAssignmentsWithDetails().catch(() => [] as AssignmentWithDetails[]),
      ]);
      setUsers(allUsers);
      setAssignments(allAssignments);
    } catch (error) {
      console.error("Error loading users:", error);
      toast({
        title: t.common.error,
        description: t.admin.users.toast.loadError,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.displayName.trim() || !newUserForm.email.trim()) return;
    if (!newUserForm.password || newUserForm.password.length < 6) {
      toast({ title: t.common.error, description: t.admin.userForm.toast.passwordTooShort, variant: "destructive" });
      return;
    }
    setCreating(true);
    try {
      await createUser(newUserForm);
      toast({ title: t.admin.userForm.toast.created, description: t.admin.userForm.toast.createdDescription });
      setIsNewUserOpen(false);
      setNewUserForm({ email: "", displayName: "", role: "athlete", password: "" });
      loadUsers();
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : t.common.error;
      toast({ title: t.common.error, description: msg, variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const handleOpenEdit = async (u: User) => {
    setEditForm({ displayName: u.displayName, role: u.role });
    setEditingUser(u);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSaving(true);
    try {
      await updateUser(editingUser.id, { displayName: editForm.displayName, role: editForm.role });
      toast({ title: t.admin.userForm.toast.updated, description: t.admin.userForm.toast.updatedDescription });
      setEditingUser(null);
      loadUsers();
    } catch (error) {
      const msg = error instanceof Error ? error.message : t.common.error;
      toast({ title: t.common.error, description: msg, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (id === user?.uid) {
      toast({
        title: t.common.error,
        description: t.admin.users.delete.selfDeleteError,
        variant: "destructive",
      });
      return;
    }

    setDeleting(id);
    try {
      await deleteUser(id);
      setUsers(users.filter((u) => u.id !== id));
      toast({
        title: t.admin.users.toast.deleted,
        description: t.admin.users.toast.deletedDescription,
      });
    } catch (error) {
      console.error("Error deleting user:", error);
      toast({
        title: t.common.error,
        description: t.admin.users.toast.deleteError,
        variant: "destructive",
      });
    } finally {
      setDeleting(null);
    }
  };

  const query = search.toLowerCase();
  const matchesQuery = (u: User) =>
    !query || u.displayName.toLowerCase().includes(query) || u.email.toLowerCase().includes(query);

  const athletes = useMemo(() => users.filter((u) => u.role === "athlete"), [users]);
  const teamMembers = useMemo(
    () => users.filter((u) => u.role !== "athlete"),
    [users]
  );

  const aggregates = useMemo<AthleteAggregate[]>(() => {
    const weekly = assignments.filter((a) => isThisWeek(a.scheduledDate, { weekStartsOn: 1 }));
    return athletes.map((athlete) => {
      const items = weekly.filter((a) => a.athleteId === athlete.id);
      const perType: Record<WorkoutType, { planned: number; completed: number }> = {
        running: { planned: 0, completed: 0 },
        cycling: { planned: 0, completed: 0 },
        swimming: { planned: 0, completed: 0 },
        strength: { planned: 0, completed: 0 },
      };
      let totalPlanned = 0;
      let totalCompleted = 0;
      for (const a of items) {
        const planned = estimateWorkoutDurationSec(a.workout);
        const completed = a.completedAt ? actualDurationSec(a) || planned : 0;
        perType[a.workout.type].planned += planned;
        perType[a.workout.type].completed += completed;
        totalPlanned += planned;
        totalCompleted += completed;
      }
      return { athlete, totalPlanned, totalCompleted, perType };
    });
  }, [athletes, assignments]);

  const filteredAggregates = aggregates.filter((a) => matchesQuery(a.athlete));
  const filteredTeam = teamMembers.filter(matchesQuery);
  const roleOptions = (["admin", "athlete"] as const).map((value) => ({ value, label: t.admin.users.roles[value] }));
  const menuFor = (u: User) => (
    <UserMenu
      label={`${t.admin.userForm.editTitle}: ${u.displayName}`}
      busy={deleting === u.id}
      editLabel={t.admin.userForm.editTitle}
      deleteLabel={t.common.delete}
      onEdit={() => handleOpenEdit(u)}
      onDelete={u.id === user?.uid ? undefined : () => setConfirmUser(u)}
    />
  );

  return (
    <AdminLayout>
      <div className="p-4 md:p-5 pb-24 md:pb-5">
        <AdminPageHeader
          title={t.admin.users.title}
          action={{ label: t.admin.users.newUser, icon: Plus, onClick: () => setIsNewUserOpen(true) }}
          toolbar={
            <>
              <GlassTabs
                aria-label={t.admin.users.title}
                className="self-start md:self-auto"
                value={tab}
                onValueChange={setTab}
                options={[
                  { value: "athletes", label: `${t.admin.athletes.tabAthletes} (${athletes.length})` },
                  { value: "team", label: `${t.admin.athletes.tabTeam} (${teamMembers.length})` },
                ]}
              />
              <GlassInput
                type="search"
                className="w-full md:flex-1"
                start={<Search />}
                aria-label={t.admin.users.searchPlaceholder}
                placeholder={t.admin.users.searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </>
          }
        />

        {loading ? (
          <ListSkeleton />
        ) : (
          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsContent value="athletes" className="space-y-3 mt-0">
              {filteredAggregates.length === 0 ? (
                <AdminEmptyState
                  icon={Users}
                  title={t.admin.athletes.empty}
                  description={t.admin.athletes.subtitle}
                />
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
                  {filteredAggregates.map((agg) => (
                    <div key={agg.athlete.id} className="relative">
                      <AthleteOverviewCard agg={agg} />
                      <div className="absolute right-2 top-2 z-10">{menuFor(agg.athlete)}</div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="team" className="space-y-2 mt-0">
              {filteredTeam.length === 0 ? (
                <AdminEmptyState
                  icon={Users}
                  title={t.admin.athletes.noTeamMembers}
                  description={t.admin.users.empty.description}
                />
              ) : (
                filteredTeam.map((u) => (
                  <ListItemCard
                    key={u.id}
                    icon={
                      <CachedAvatar
                        src={u.photoURL}
                        alt={u.displayName}
                        fallback={getInitials(u.displayName)}
                        className="h-9 w-9 ring-2 ring-primary"
                        fallbackClassName="text-xs font-semibold"
                        fallbackStyle={{ backgroundColor: "#e0b50718", color: "#e0b507" }}
                      />
                    }
                    iconClassName="p-0"
                    title={
                      <span>
                        {u.displayName}
                        {u.id === user?.uid && (
                          <span className="ml-1.5 text-xs text-muted-foreground font-normal">
                            ({t.admin.users.you})
                          </span>
                        )}
                      </span>
                    }
                    subtitle={u.email}
                    right={
                      <Badge
                        variant="outline"
                        className="text-xs font-normal border-transparent"
                        style={
                          u.role === "admin"
                            ? { backgroundColor: "#f59e0b22", color: "#d97706" }
                            : { backgroundColor: "#e0b50718", color: "#e0b507" }
                        }
                      >
                        {t.admin.users.roles[u.role] ?? u.role}
                      </Badge>
                    }
                    actions={menuFor(u)}
                  />
                ))
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
      <ResponsiveConfirm
        open={confirmUser !== null}
        onOpenChange={(open) => { if (!open) setConfirmUser(null); }}
        title={t.admin.users.delete.title}
        description={<>{t.admin.users.delete.description.replace("{{name}}", confirmUser?.displayName || "")}</>}
        confirmLabel={t.common.delete}
        destructive
        loading={deleting !== null}
        onConfirm={() => { if (confirmUser) handleDelete(confirmUser.id); setConfirmUser(null); }}
      />

      <ResponsiveModal
        open={isNewUserOpen}
        onOpenChange={(open) => {
          setIsNewUserOpen(open);
          if (!open) setNewUserForm({ email: "", displayName: "", role: "athlete", password: "" });
        }}
        title={t.admin.userForm.createTitle}
        className="w-[min(34rem,calc(100%-2rem))] min-w-0"
      >
        <form onSubmit={handleCreateUser} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2.5">
              <Label className="pl-4" htmlFor="new-displayName">{t.admin.userForm.displayName} *</Label>
              <Input id="new-displayName" className="h-11 rounded-full px-4" required autoFocus autoComplete="off"
                placeholder={t.admin.userForm.displayNamePlaceholder}
                value={newUserForm.displayName}
                onChange={(e) => setNewUserForm((prev) => ({ ...prev, displayName: e.target.value }))} />
            </div>
            <div className="flex flex-col gap-2.5">
              <Label className="pl-4" htmlFor="new-email">{t.common.email} *</Label>
              <Input id="new-email" type="email" className="h-11 rounded-full px-4" required autoComplete="off"
                placeholder={t.admin.userForm.emailPlaceholder}
                value={newUserForm.email}
                onChange={(e) => setNewUserForm((prev) => ({ ...prev, email: e.target.value }))} />
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            <Label className="pl-4" htmlFor="new-password">{t.admin.userForm.password} *</Label>
            <Input id="new-password" type="password" className="h-11 rounded-full px-4" required minLength={6}
              autoComplete="new-password"
              placeholder={t.admin.userForm.passwordPlaceholder}
              value={newUserForm.password}
              onChange={(e) => setNewUserForm((prev) => ({ ...prev, password: e.target.value }))} />
          </div>
          <div className="flex flex-col gap-2.5">
            <p className="pl-4 text-sm font-medium">{t.common.role}</p>
            <GlassTabs className="self-start" aria-label={t.common.role} options={roleOptions} value={newUserForm.role}
              onValueChange={(value) => setNewUserForm((prev) => ({ ...prev, role: value as UserRole }))} />
          </div>
          <Button type="submit" className="h-11 w-full rounded-full"
            disabled={creating || !newUserForm.displayName.trim() || !newUserForm.email.trim() || !newUserForm.password}>
            {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t.admin.userForm.createButton}
          </Button>
        </form>
      </ResponsiveModal>

      <ResponsiveModal
        open={editingUser !== null}
        onOpenChange={(open) => { if (!open) setEditingUser(null); }}
        title={t.admin.userForm.editTitle}
        description={t.admin.userForm.editDescription}
        className="w-[min(34rem,calc(100%-2rem))] min-w-0"
      >
        <form onSubmit={handleEditSubmit} className="space-y-5">
          <div className="flex flex-col gap-2.5">
            <Label className="pl-4" htmlFor="edit-displayName">{t.admin.userForm.displayName} *</Label>
            <Input id="edit-displayName" className="h-11 rounded-full px-4" required autoFocus disabled={saving}
              placeholder={t.admin.userForm.displayNamePlaceholder}
              value={editForm.displayName}
              onChange={(e) => setEditForm((prev) => ({ ...prev, displayName: e.target.value }))} />
          </div>
          <div className="flex flex-col gap-2.5">
            <p className="pl-4 text-sm font-medium">{t.common.role}</p>
            <GlassTabs className="self-start" aria-label={t.common.role} options={roleOptions} value={editForm.role}
              onValueChange={(value) => !saving && setEditForm((prev) => ({ ...prev, role: value as UserRole }))} />
          </div>
          <p className="rounded-2xl bg-muted p-3 text-xs text-muted-foreground">{t.admin.userForm.editNote}</p>
          <Button type="submit" className="h-11 w-full rounded-full" disabled={saving || !editForm.displayName.trim()}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            {t.admin.userForm.updateButton}
          </Button>
        </form>
      </ResponsiveModal>
    </AdminLayout>
  );
};

export default AdminUsers;
