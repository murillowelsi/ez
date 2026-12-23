import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import { ListItemCard } from "@/components/shared/ListItemCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { createTeam, deleteTeam, getTeamsByCoach, updateTeamName, updateTeamColor, updateTeamPhoto } from "@/services/teamsService";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import type { Team } from "@/types/team";
import { TEAM_COLORS, getTeamColor } from "@/lib/teamColors";
import { getUserById } from "@/services/usersService";
import type { User } from "@/types/user";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { Shield, Loader2, Trash2, Check, EllipsisVertical, Search, Camera } from "lucide-react";
import { ListSkeleton } from "@/components/feedback/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

function getInitials(name: string) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function MemberAvatarStack({ memberIds, memberMap }: { memberIds: string[]; memberMap: Map<string, User> }) {
  const preview = memberIds.slice(0, 3);
  const overflow = memberIds.length - preview.length;
  return (
    <div className="flex items-center -space-x-2">
      {preview.map((id) => {
        const u = memberMap.get(id);
        return (
          <CachedAvatar
            key={id}
            src={u?.photoURL}
            alt={u?.displayName}
            fallback={u ? getInitials(u.displayName) : "?"}
            className="h-7 w-7 ring-2 ring-primary"
            fallbackClassName="text-[10px] font-semibold bg-muted"
          />
        );
      })}
      {overflow > 0 && (
        <div className="h-7 w-7 ring-2 ring-background rounded-full bg-muted flex items-center justify-center text-[10px] font-semibold text-muted-foreground">
          +{overflow}
        </div>
      )}
    </div>
  );
}

function TeamFields({
  idPrefix,
  name,
  onNameChange,
  color,
  onColorChange,
  photoURL,
  onUpload,
  onRemove,
  uploading,
}: {
  idPrefix: string;
  name: string;
  onNameChange: (name: string) => void;
  color: string;
  onColorChange: (key: string) => void;
  photoURL: string | null;
  onUpload: (file: File) => void;
  onRemove: () => void;
  uploading: boolean;
}) {
  const { t } = useLanguage();
  const tint = getTeamColor(color).color;

  return (
    <>
      <div className="flex items-start gap-4">
        <div className="flex shrink-0 flex-col items-center gap-1">
          <label className="relative block cursor-pointer" aria-label={t.admin.teams.teamPhoto} title={t.admin.teams.teamPhotoHint}>
            <input
              type="file"
              accept="image/*"
              className="peer sr-only"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUpload(file);
                e.target.value = "";
              }}
            />
            <span
              className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
              style={{ backgroundColor: `${tint}26`, boxShadow: `inset 0 0 0 2px ${tint}` }}
            >
              {uploading ? (
                <Skeleton className="h-full w-full rounded-full" />
              ) : photoURL ? (
                <img src={photoURL} alt="" className="h-full w-full object-cover" />
              ) : (
                <Shield className="h-7 w-7" style={{ color: tint }} />
              )}
            </span>
            <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border border-foreground/10 bg-background">
              <Camera className="h-3.5 w-3.5" />
            </span>
          </label>
          {photoURL && !uploading && (
            <button type="button" onClick={onRemove} className="text-xs text-muted-foreground transition-colors hover:text-destructive">
              {t.admin.teams.removePhoto}
            </button>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <Label htmlFor={`${idPrefix}-name`} className="pl-4">{t.admin.teams.teamName}</Label>
          <Input
            id={`${idPrefix}-name`}
            className="h-11 rounded-full px-4"
            placeholder={t.admin.teams.teamNamePlaceholder}
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            required
            autoFocus
          />
        </div>
      </div>
      <div className="flex flex-col gap-2.5">
        <p className="pl-4 text-sm font-medium">{t.admin.teams.teamColor}</p>
        <ColorPicker value={color} onChange={onColorChange} />
      </div>
    </>
  );
}

function ColorPicker({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  return (
    <div className="grid grid-cols-9">
      {TEAM_COLORS.map((c) => (
        <button
          key={c.key}
          type="button"
          onClick={() => onChange(c.key)}
          className="grid h-11 place-items-center rounded-full transition-transform hover:scale-105 active:scale-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={c.key}
          aria-pressed={value === c.key}
        >
          <span
            className={cn(
              "grid h-7 w-7 place-items-center rounded-full ring-offset-2 ring-offset-background sm:h-9 sm:w-9",
              value === c.key && "ring-2 ring-foreground"
            )}
            style={{ backgroundColor: c.color }}
          >
            {value === c.key && <Check className="h-4 w-4 text-white" strokeWidth={3} />}
          </span>
        </button>
      ))}
    </div>
  );
}

export default function AdminTeams() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const [teams, setTeams] = useState<Team[]>([]);
  const [memberMap, setMemberMap] = useState<Map<string, User>>(new Map());
  const [loading, setLoading] = useState(true);

  // Create
  const [isNewTeamOpen, setIsNewTeamOpen] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamColor, setNewTeamColor] = useState(TEAM_COLORS[0].key);
  const [newTeamPhoto, setNewTeamPhoto] = useState<string | null>(null);
  const [uploadingNewPhoto, setUploadingNewPhoto] = useState(false);
  const [creating, setCreating] = useState(false);

  // Edit
  const [editTeam, setEditTeam] = useState<Team | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState(TEAM_COLORS[0].key);
  const [editPhoto, setEditPhoto] = useState<string | null>(null);
  const [uploadingEditPhoto, setUploadingEditPhoto] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");

  // Delete
  const [confirmTeam, setConfirmTeam] = useState<Team | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    loadTeams();
  }, [user]);

  useEffect(() => {
    if ((location.state as { openCreate?: boolean })?.openCreate) {
      setIsNewTeamOpen(true);
      window.history.replaceState({}, "");
    }
  }, [location.state]);

  const loadTeams = async () => {
    if (!user) return;
    try {
      const data = await getTeamsByCoach(user.uid);
      setTeams(data);

      // Collect unique member IDs (first 4 per team) and fetch their data
      const previewIds = new Set<string>();
      data.forEach((team) => team.memberIds.slice(0, 4).forEach((id) => previewIds.add(id)));
      const users = await Promise.all(Array.from(previewIds).map((id) => getUserById(id)));
      const map = new Map<string, User>();
      users.forEach((u) => { if (u) map.set(u.id, u); });
      setMemberMap(map);
    } catch {
      toast({ title: t.common.error, description: t.admin.teams.toast.loadError, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (file: File, target: "new" | "edit") => {
    const setUploading = target === "new" ? setUploadingNewPhoto : setUploadingEditPhoto;
    const setPhoto = target === "new" ? setNewTeamPhoto : setEditPhoto;
    setUploading(true);
    try {
      const url = await uploadImageToCloudinary(file, "team-photos");
      setPhoto(url);
    } catch {
      toast({ title: t.common.error, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTeamName.trim()) return;
    setCreating(true);
    try {
      const team = await createTeam(newTeamName.trim(), user.uid, newTeamColor, newTeamPhoto ?? undefined);
      setTeams((prev) => [team, ...prev]);
      setIsNewTeamOpen(false);
      setNewTeamName("");
      setNewTeamColor(TEAM_COLORS[0].key);
      setNewTeamPhoto(null);
      toast({ title: t.admin.teams.toast.created, description: t.admin.teams.toast.createdDescription.replace("{{name}}", team.name) });
    } catch {
      toast({ title: t.common.error, description: t.admin.teams.toast.createError, variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const handleOpenEdit = (team: Team) => {
    setEditTeam(team);
    setEditName(team.name);
    setEditColor(team.color ?? TEAM_COLORS[0].key);
    setEditPhoto(team.photoURL ?? null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTeam || !editName.trim()) return;
    setSaving(true);
    try {
      const promises: Promise<void>[] = [];
      if (editName.trim() !== editTeam.name) promises.push(updateTeamName(editTeam.id, editName.trim()));
      if (editColor !== (editTeam.color ?? TEAM_COLORS[0].key)) promises.push(updateTeamColor(editTeam.id, editColor));
      if (editPhoto !== (editTeam.photoURL ?? null)) promises.push(updateTeamPhoto(editTeam.id, editPhoto));
      await Promise.all(promises);
      setTeams((prev) => prev.map((t) =>
        t.id === editTeam.id ? { ...t, name: editName.trim(), color: editColor, photoURL: editPhoto ?? undefined } : t
      ));
      setEditTeam(null);
      toast({ title: t.admin.teams.toast.updated });
    } catch {
      toast({ title: t.common.error, description: t.admin.teams.toast.updateError, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (team: Team) => {
    setDeleting(team.id);
    try {
      await deleteTeam(team.id);
      setTeams((prev) => prev.filter((t) => t.id !== team.id));
      toast({ title: t.admin.teams.toast.deleted, description: t.admin.teams.toast.deletedDescription.replace("{{name}}", team.name) });
    } catch {
      toast({ title: t.common.error, description: t.admin.teams.toast.deleteError, variant: "destructive" });
    } finally {
      setDeleting(null);
      setConfirmTeam(null);
    }
  };

  return (
    <AdminLayout>
      <div className="p-4 md:p-5">
        <AdminPageHeader
          title={t.admin.teams.title}
          action={{ label: t.admin.teams.newTeam, onClick: () => setIsNewTeamOpen(true) }}
          toolbar={
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <Input
                placeholder={t.admin.teams.searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-9 text-base md:text-sm rounded-full"
              />
            </div>
          }
        />

        {loading ? (
          <ListSkeleton />
        ) : teams.length === 0 ? (
          <AdminEmptyState
            illustration="/undraw_security.svg"
            title={t.admin.teams.noTeamsTitle}
            description={t.admin.teams.noTeamsDescription}
          />
        ) : (
          <div className="grid gap-2 md:grid-cols-2 2xl:grid-cols-3">
            {(search ? teams.filter((t) => t.name.toLowerCase().includes(search.toLowerCase())) : teams).map((team) => {
              const color = getTeamColor(team.color);
              return (
                <ListItemCard
                  key={team.id}
                  to={`/admin/teams/${team.id}`}
                  icon={team.photoURL
                    ? <img src={team.photoURL} alt={team.name} className="h-10 w-10 object-cover rounded-full" />
                    : <Shield className="h-5 w-5" style={{ color: color.color }} />}
                  iconClassName={team.photoURL ? "shrink-0 p-0!" : "shrink-0"}
                  iconStyle={team.photoURL ? undefined : { backgroundColor: `${color.color}1a` }}
                  title={team.name}
                  subtitle={`${team.memberIds.length} ${team.memberIds.length !== 1 ? t.admin.teams.members : t.admin.teams.member}`}
                  right={team.memberIds.length > 0 ? <MemberAvatarStack memberIds={team.memberIds} memberMap={memberMap} /> : undefined}
                  actions={
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 shrink-0"
                      onClick={() => handleOpenEdit(team)}
                    >
                      {deleting === team.id
                        ? <Loader2 className="h-4 w-4 animate-spin" />
                        : <EllipsisVertical className="h-4 w-4" />}
                    </Button>
                  }
                />
              );
            })}
          </div>
        )}

        {/* New Team Modal */}
        <ResponsiveModal
          open={isNewTeamOpen}
          onOpenChange={(open) => { setIsNewTeamOpen(open); if (!open) { setNewTeamName(""); setNewTeamColor(TEAM_COLORS[0].key); setNewTeamPhoto(null); } }}
          title={t.admin.teams.newTeam}
          className="w-[min(34rem,calc(100%-2rem))] min-w-0"
        >
          <form onSubmit={handleCreate} className="space-y-5 p-2">
            <TeamFields
              idPrefix="new-team"
              name={newTeamName}
              onNameChange={setNewTeamName}
              color={newTeamColor}
              onColorChange={setNewTeamColor}
              photoURL={newTeamPhoto}
              onUpload={(file) => handlePhotoUpload(file, "new")}
              onRemove={() => setNewTeamPhoto(null)}
              uploading={uploadingNewPhoto}
            />
            <Button type="submit" className="h-11 w-full rounded-full" disabled={creating || uploadingNewPhoto || !newTeamName.trim()}>
              {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t.admin.teams.createTeam}
            </Button>
          </form>
        </ResponsiveModal>

        {/* Edit Team Modal */}
        <ResponsiveModal
          open={!!editTeam}
          onOpenChange={(open) => { if (!open) setEditTeam(null); }}
          title={t.admin.teams.editTeam}
          className="w-[min(34rem,calc(100%-2rem))] min-w-0"
        >
          <form onSubmit={handleSaveEdit} className="space-y-5 p-2">
            <TeamFields
              idPrefix="edit-team"
              name={editName}
              onNameChange={setEditName}
              color={editColor}
              onColorChange={setEditColor}
              photoURL={editPhoto}
              onUpload={(file) => handlePhotoUpload(file, "edit")}
              onRemove={() => setEditPhoto(null)}
              uploading={uploadingEditPhoto}
            />
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                className="h-11 gap-2 rounded-full text-destructive-ink hover:text-destructive-ink"
                onClick={() => { setConfirmTeam(editTeam); setEditTeam(null); }}
              >
                <Trash2 className="h-4 w-4" />
                {t.common.delete}
              </Button>
              <Button type="submit" className="h-11 rounded-full px-8" disabled={saving || uploadingEditPhoto || !editName.trim()}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t.admin.teams.saveTeam}
              </Button>
            </div>
          </form>
        </ResponsiveModal>

        {/* Delete Confirm */}
        <ResponsiveConfirm
          open={!!confirmTeam}
          onOpenChange={(open) => { if (!open) setConfirmTeam(null); }}
          title={t.admin.teams.delete.title}
          description={t.admin.teams.delete.description.replace("{{name}}", confirmTeam?.name ?? "")}
          confirmLabel={t.common.delete}
          onConfirm={() => confirmTeam && handleDelete(confirmTeam)}
          destructive
        />
      </div>
    </AdminLayout>
  );
}
