import { FieldError } from "@/components/ui/field-error";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { ActionMenu } from "@/components/ui/action-menu";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { GlassTabs } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { useToast } from "@/hooks/use-toast";
import { isEmail } from "@/lib/email";
import { createUser, deleteUser, disableUser, enableUser, getAllUsers, updateUser } from "@/services/usersService";
import { getAllAssignmentsWithDetails } from "@/services/workoutAssignmentsService";
import type { User, UserFormData, UserRole } from "@/types/user";
import type { AssignmentWithDetails } from "@/types/workoutAssignment";
import type { WorkoutType } from "@/types/workout";
import { actualDurationSec, estimateWorkoutDurationSec } from "@/utils/workoutDuration";
import AthleteOverviewCard, { type AthleteAggregate } from "@/components/admin/AthleteOverviewCard";
import { isThisWeek } from "date-fns";
import { Ellipsis, Loader2, Pencil, Plus, Save, Search, Trash2, UserCheck, UserX, Users } from "lucide-react";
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

/** What can be done with one person */
function UserMenu({ name, label, busy, disabled, onEdit, onToggle, onDelete }: {
  name: string;
  label: string;
  busy?: boolean;
  disabled?: boolean;
  onEdit: () => void;
  /** Missing for the coach's own account */
  onToggle?: () => void;
  onDelete?: () => void;
}) {
  const { t } = useLanguage();
  const labels = t.admin.users.disable;
  return (
    <ActionMenu
      title={name}
      items={[
        { icon: Pencil, label: t.admin.userForm.editTitle, onClick: onEdit, hidden: disabled },
        {
          icon: disabled ? UserCheck : UserX,
          label: disabled ? labels.enable : labels.action,
          onClick: () => onToggle?.(),
          hidden: !onToggle,
        },
        { icon: Trash2, label: t.common.delete, onClick: () => onDelete?.(), destructive: true, hidden: !onDelete },
      ]}
    >
      <Button type="button" variant="outline" size="icon" className="shrink-0" aria-label={label}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ellipsis className="h-4 w-4" />}
      </Button>
    </ActionMenu>
  );
}

const AdminUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [assignments, setAssignments] = useState<AssignmentWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  // Whose account the server is changing right now
  const [changing, setChanging] = useState<string | null>(null);
  const [disablingUser, setDisablingUser] = useState<User | null>(null);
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
  const labels = t.admin.users.disable;

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const [allUsers, allAssignments] = await Promise.all([
        getAllUsers({ includeDisabled: true }),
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

  const [newUserErrors, setNewUserErrors] = useState<{ email?: string; password?: string }>({});

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.displayName.trim() || !newUserForm.email.trim()) return;
    const invalid = {
      email: isEmail(newUserForm.email) ? undefined : t.auth.emailInvalid,
      password: newUserForm.password.length < 6 ? t.admin.userForm.toast.passwordTooShort : undefined,
    };
    setNewUserErrors(invalid);
    if (invalid.email || invalid.password) {
      document.getElementById(invalid.email ? "new-email" : "new-password")?.focus();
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

    setChanging(id);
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
      setChanging(null);
    }
  };

  const setDisabled = async ({ id }: User, disabled: boolean) => {
    setChanging(id);
    try {
      await (disabled ? disableUser(id) : enableUser(id));
      setUsers((all) => all.map((u) => (u.id === id ? { ...u, disabled } : u)));
      toast({ title: disabled ? labels.done : labels.enabled });
      // Back from disabled: their workouts of this week count again
      if (!disabled) loadUsers();
    } catch (error) {
      console.error("Error changing the account:", error);
      toast({ title: t.common.error, description: labels.error, variant: "destructive" });
    } finally {
      setChanging(null);
    }
  };

  const query = search.toLowerCase();
  const matchesQuery = (u: User) =>
    !query || u.displayName.toLowerCase().includes(query) || u.email.toLowerCase().includes(query);

  const athletes = useMemo(() => users.filter((u) => u.role === "athlete" && !u.disabled), [users]);
  const disabledUsers = useMemo(() => users.filter((u) => u.disabled), [users]);
  // The last one was reactivated: that tab is gone
  const shownTab = tab === "disabled" && disabledUsers.length === 0 ? "athletes" : tab;
  const admins = useMemo(
    () => users.filter((u) => u.role !== "athlete" && !u.disabled),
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
  const filteredAdmins = admins.filter(matchesQuery);
  const filteredDisabled = disabledUsers.filter(matchesQuery);
  const roleOptions = (["admin", "athlete"] as const).map((value) => ({ value, label: t.admin.users.roles[value] }));
  const menuFor = (u: User) => (
    <UserMenu
      name={u.displayName}
      label={`${t.admin.userForm.editTitle}: ${u.displayName}`}
      busy={changing === u.id}
      disabled={u.disabled}
      onEdit={() => handleOpenEdit(u)}
      onToggle={u.id === user?.uid ? undefined : () => (u.disabled ? setDisabled(u, false) : setDisablingUser(u))}
      onDelete={u.id === user?.uid ? undefined : () => setConfirmUser(u)}
    />
  );
  const personRow = (u: User) => (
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
        // The tab already says it, except where both kinds are together
        shownTab === "disabled" && <span className="text-sm text-muted-foreground">{t.admin.users.roles[u.role] ?? u.role}</span>
      }
      actions={menuFor(u)}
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
                value={shownTab}
                onValueChange={setTab}
                options={[
                  { value: "athletes", label: `${t.admin.athletes.tabAthletes} (${athletes.length})` },
                  { value: "admins", label: `${t.admin.athletes.tabAdmins} (${admins.length})` },
                  ...(disabledUsers.length ? [{ value: "disabled", label: `${labels.tab} (${disabledUsers.length})` }] : []),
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
          <Tabs value={shownTab} onValueChange={setTab} className="w-full">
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

            <TabsContent value="admins" className="space-y-2 mt-0">
              {filteredAdmins.length === 0 ? (
                <AdminEmptyState
                  icon={Users}
                  title={t.admin.athletes.noAdmins}
                  description={t.admin.users.empty.description}
                />
              ) : (
                filteredAdmins.map(personRow)
              )}
            </TabsContent>

            <TabsContent value="disabled" className="space-y-2 mt-0">
              {filteredDisabled.length === 0 ? (
                <AdminEmptyState icon={Users} title={labels.empty} />
              ) : (
                filteredDisabled.map(personRow)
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
        loading={changing !== null}
        onConfirm={() => { if (confirmUser) handleDelete(confirmUser.id); setConfirmUser(null); }}
      />
      <ResponsiveConfirm
        open={disablingUser !== null}
        onOpenChange={(open) => { if (!open) setDisablingUser(null); }}
        title={labels.title}
        description={labels.description.replace("{{name}}", disablingUser?.displayName || "")}
        confirmLabel={labels.action}
        loading={changing !== null}
        onConfirm={() => { if (disablingUser) setDisabled(disablingUser, true); setDisablingUser(null); }}
      />

      <ResponsiveModal
        open={isNewUserOpen}
        onOpenChange={(open) => {
          setIsNewUserOpen(open);
          if (!open) {
            setNewUserForm({ email: "", displayName: "", role: "athlete", password: "" });
            setNewUserErrors({});
          }
        }}
        title={t.admin.userForm.createTitle}
        >
        <form noValidate onSubmit={handleCreateUser} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2.5">
              <Label className="pl-4" htmlFor="new-displayName">{t.admin.userForm.displayName} *</Label>
              <Input id="new-displayName" className="h-11 rounded-full px-4" aria-required autoFocus autoComplete="off"
                placeholder={t.admin.userForm.displayNamePlaceholder}
                value={newUserForm.displayName}
                onChange={(e) => setNewUserForm((prev) => ({ ...prev, displayName: e.target.value }))} />
            </div>
            <div className="flex flex-col gap-2.5">
              <Label className="pl-4" htmlFor="new-email">{t.common.email} *</Label>
              <Input id="new-email" type="email" className="h-11 rounded-full px-4" aria-required autoComplete="off"
                aria-invalid={!!newUserErrors.email} aria-describedby={newUserErrors.email ? "new-email-error" : undefined}
                placeholder={t.admin.userForm.emailPlaceholder}
                value={newUserForm.email}
                onChange={(e) => {
                  setNewUserForm((prev) => ({ ...prev, email: e.target.value }));
                  setNewUserErrors((prev) => ({ ...prev, email: undefined }));
                }} />
              <FieldError id="new-email-error">{newUserErrors.email}</FieldError>
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            <Label className="pl-4" htmlFor="new-password">{t.admin.userForm.password} *</Label>
            <Input id="new-password" type="password" className="h-11 rounded-full px-4" aria-required
              aria-invalid={!!newUserErrors.password} aria-describedby={newUserErrors.password ? "new-password-error" : undefined}
              autoComplete="new-password"
              placeholder={t.admin.userForm.passwordPlaceholder}
              value={newUserForm.password}
              onChange={(e) => {
                setNewUserForm((prev) => ({ ...prev, password: e.target.value }));
                setNewUserErrors((prev) => ({ ...prev, password: undefined }));
              }} />
            <FieldError id="new-password-error">{newUserErrors.password}</FieldError>
          </div>
          <div className="flex flex-col gap-2.5">
            <p className="pl-4 text-sm font-medium">{t.common.role}</p>
            <GlassTabs className="self-start" aria-label={t.common.role} options={roleOptions} value={newUserForm.role}
              onValueChange={(value) => setNewUserForm((prev) => ({ ...prev, role: value as UserRole }))} />
          </div>
          <Button type="submit" className="h-11 w-full"
            disabled={creating || !newUserForm.displayName.trim() || !newUserForm.email.trim() || !newUserForm.password}>
            {creating && <Loader2 className="-ml-6 h-4 w-4 animate-spin" />}
            {t.admin.userForm.createButton}
          </Button>
        </form>
      </ResponsiveModal>

      <ResponsiveModal
        open={editingUser !== null}
        onOpenChange={(open) => { if (!open) setEditingUser(null); }}
        title={t.admin.userForm.editTitle}
        description={t.admin.userForm.editDescription}
        >
        <form noValidate onSubmit={handleEditSubmit} className="space-y-5">
          <div className="flex flex-col gap-2.5">
            <Label className="pl-4" htmlFor="edit-displayName">{t.admin.userForm.displayName} *</Label>
            <Input id="edit-displayName" className="h-11 rounded-full px-4" aria-required autoFocus disabled={saving}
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
          <Button type="submit" className="h-11 w-full" disabled={saving || !editForm.displayName.trim()}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            {t.admin.userForm.updateButton}
          </Button>
        </form>
      </ResponsiveModal>
    </AdminLayout>
  );
};

export default AdminUsers;
