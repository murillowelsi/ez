import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { Camera, Globe, LogOut, MessageSquareQuote, Moon, Trash2, Watch } from "lucide-react";
import LanguageChoice from "@/components/LanguageChoice";
import { InstallGuide } from "@/components/push/InstallGuide";
import { PushToggle } from "@/components/push/PushToggle";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useTopBarMenu } from "@/contexts/TopBarMenuContext";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { auth } from "@/lib/firebase";
import { updateOwnPhoto } from "@/services/usersService";
import type { WatchStatus } from "@/services/watchService";
import { SettingsRow } from "./SettingsRow";

/** Settings of the signed-in person, the same for athlete and coach. The top bar's menu state opens it. */
export function SettingsModal({ testimonialHref, watch }: { testimonialHref?: string; watch?: WatchStatus | null }) {
  const { user, displayName, photoURL, setPhotoURL } = useAuth();
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { isMenuOpen, setIsMenuOpen } = useTopBarMenu();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  // Each takes the place of this window, which comes back after
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [guide, setGuide] = useState(false);

  const pickPhoto = () => fileInput.current?.click();

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    try {
      const url = await uploadImageToCloudinary(file, "profile-photos");
      await updateOwnPhoto(user.uid, url);
      setPhotoURL(url);
    } catch (err) {
      console.error("Error uploading photo:", err);
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const removePhoto = async () => {
    if (!user) return;
    setConfirmRemove(false);
    try {
      await updateOwnPhoto(user.uid, null);
      setPhotoURL(null);
    } catch (err) {
      console.error("Error removing photo:", err);
    }
  };

  const logout = async () => {
    setIsMenuOpen(false);
    await signOut(auth);
    navigate("/login");
  };

  const camera = (
    <Button variant="secondary" size="icon" className="!h-9 w-9 rounded-full" aria-label={t.settings.changePhoto} disabled={uploading} onClick={pickPhoto}>
      <Camera className="size-4" />
    </Button>
  );

  return (
    <>
      <ResponsiveModal open={isMenuOpen && !confirmRemove && !guide} onOpenChange={setIsMenuOpen} title={t.settings.title} size="sm">
        {/* Clipped at the window's own edge: the glass shadow of the last button made it scroll for nothing */}
        <div className="-mx-4 -mb-6 space-y-5 overflow-clip px-4 pb-6">
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <CachedAvatar
                src={photoURL}
                alt={t.common.profilePhoto}
                fallback={(displayName || user?.email || "A").charAt(0).toUpperCase()}
                className="size-24"
                fallbackClassName="bg-primary text-primary-foreground text-3xl font-semibold"
              />
              {uploading && (
                <div role="status" className="absolute inset-0 rounded-full bg-muted motion-safe:animate-pulse">
                  <span className="sr-only">{t.common.saving}</span>
                </div>
              )}
              <div className="absolute -bottom-1 -right-2">
                {photoURL && !uploading ? (
                  <ActionMenu
                    title={t.common.profilePhoto}
                    items={[
                      { icon: Camera, label: t.settings.changePhoto, onClick: pickPhoto },
                      { icon: Trash2, label: t.settings.removePhoto, destructive: true, onClick: () => setConfirmRemove(true) },
                    ]}
                  >
                    {camera}
                  </ActionMenu>
                ) : (
                  camera
                )}
              </div>
            </div>
            {displayName && <p className="mt-3 max-w-full truncate font-display text-xl font-bold">{displayName}</p>}
            <p className="max-w-full truncate text-sm text-muted-foreground">{user?.email}</p>
          </div>

          <div className="rounded-3xl bg-foreground/5 py-1">
            <PushToggle onGuide={() => setGuide(true)} />
            <SettingsRow icon={Moon} label={t.settings.darkMode} labelId="dark-mode-label" onToggle={toggleTheme}>
              <Switch aria-labelledby="dark-mode-label" checked={theme === "dark"} onCheckedChange={toggleTheme} />
            </SettingsRow>
            <SettingsRow icon={Globe} label={t.settings.language}>
              <LanguageChoice />
            </SettingsRow>
            {watch?.available && (
              <SettingsRow
                icon={Watch}
                label={t.watch.title}
                hint={
                  watch.connected && watch.devices.length > 0 ? (
                    <span className="text-success-ink">{watch.devices.join(", ")}</span>
                  ) : watch.connected || watch.expired ? (
                    <span className="text-warning-ink">{t.watch.needsAttention}</span>
                  ) : null
                }
                onClick={() => {
                  setIsMenuOpen(false);
                  navigate("/athlete/watch");
                }}
              />
            )}
            {testimonialHref && (
              <SettingsRow
                icon={MessageSquareQuote}
                label={t.athlete.testimonial.settingsCta}
                onClick={() => {
                  setIsMenuOpen(false);
                  navigate(testimonialHref);
                }}
              />
            )}
          </div>

          <Button variant="secondary" className="!h-12 w-full rounded-full !text-destructive-ink" onClick={logout}>
            <LogOut className="size-5" />
            {t.athlete.logout}
          </Button>
        </div>
      </ResponsiveModal>
      <InstallGuide open={guide} onOpenChange={setGuide} />
      <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={upload} />
      <ResponsiveConfirm
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title={t.settings.removePhoto}
        description={t.settings.removePhotoDescription}
        confirmLabel={t.common.remove}
        destructive
        onConfirm={removePhoto}
      />
    </>
  );
}
