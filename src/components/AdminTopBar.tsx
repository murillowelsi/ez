import { GlassLogo } from "@/components/glass/GlassLogo";
import { Moon, Sun, LogOut, MessageSquare, Camera, X, Flame, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "../contexts/ThemeContext";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { auth } from "../lib/firebase";
import { signOut } from "firebase/auth";
import { updateOwnPhoto } from "../services/usersService";
import { uploadImageToCloudinary } from "../lib/cloudinary";
import LanguageChoice from "@/components/LanguageChoice";
import { GlassRow } from "@/components/glass/GlassRow";
import { useRef, useState } from "react";
import { useTopBarMenu } from "../contexts/TopBarMenuContext";
import { useTimelineActions } from "../contexts/TimelineActionsContext";
import { GlassActionBar } from "@/components/glass/GlassActionBar";
import { PushToggle } from "@/components/push/PushToggle";

interface AdminTopBarProps {
  chatUnreadCount?: number;
  pageTitle?: string;
}

const AdminTopBar = ({ chatUnreadCount = 0, pageTitle }: AdminTopBarProps) => {
  const { theme, toggleTheme } = useTheme();
  const { user, photoURL, setPhotoURL } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const { isMenuOpen, setIsMenuOpen } = useTopBarMenu();
  const { createOpen, setCreateOpen, activityOpen, setActivityOpen, activityUnreadCount } = useTimelineActions();

  const navItems = [
    { href: "/admin", label: t.admin.nav.home, exact: true },
    { href: "/admin/users", label: t.admin.nav.users },
    { href: "/admin/workouts", label: t.admin.nav.workouts },
    { href: "/admin/teams", label: t.admin.nav.teams },
    { href: "/admin/calendar", label: t.admin.nav.calendar },
    { href: "/admin/subscriptions", label: t.admin.nav.subscriptions },
    { href: "/admin/chat", label: t.admin.nav.chat },
    { href: "/admin/timeline", label: t.admin.nav.timeline },
  ];

  const currentTitle = pageTitle ?? navItems.find((item) =>
    item.exact ? location.pathname === item.href : location.pathname.startsWith(item.href)
  )?.label ?? (location.pathname.startsWith("/admin/athletes") ? t.admin.nav.users : "");

  const getInitials = (email?: string | null) => {
    if (!email) return "A";
    return email.charAt(0).toUpperCase();
  };

  const handleLogout = async () => {
    setIsMenuOpen(false);
    await signOut(auth);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setIsUploadingPhoto(true);
    try {
      const url = await uploadImageToCloudinary(file, "profile-photos");
      await updateOwnPhoto(user.uid, url);
      setPhotoURL(url);
    } catch (err) {
      console.error("Error uploading photo:", err);
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handlePhotoRemove = async () => {
    if (!user) return;
    try {
      await updateOwnPhoto(user.uid, null);
      setPhotoURL(null);
    } catch (err) {
      console.error("Error removing photo:", err);
    }
  };

  return (
    <>
    <header className="fixed w-full z-50">
      <div aria-hidden className="glass-fade absolute inset-x-0 top-0 -bottom-4 pointer-events-none" />
      <div className="relative px-4 py-4 md:pl-7 md:pr-8 flex items-center justify-between">
        <GlassLogo to="/admin" label={t.admin.nav.home} className="md:hidden" />
        <Link
          to="/admin"
          className="hidden items-center gap-2 hover:opacity-80 transition-opacity md:flex"
        >
          <span className="text-primary font-display font-extrabold text-3xl tracking-tighter">
            EZ
          </span>
        </Link>

        {currentTitle && (
          <h1 className="mr-auto min-w-0 truncate pl-3 text-lg font-semibold md:absolute md:left-1/2 md:mr-0 md:-translate-x-1/2 md:pl-0">
            {currentTitle}
          </h1>
        )}

        <GlassActionBar
          label={t.common.actions}
          value={createOpen ? "create" : activityOpen ? "activity" : location.pathname.startsWith("/admin/chat") ? "chat" : null}
          items={[
            { id: "create", label: t.timeline.newPost, icon: Plus, onSelect: () => setCreateOpen(true) },
            { id: "activity", label: t.timeline.activity.title, icon: Flame, badge: activityUnreadCount > 0, onSelect: () => setActivityOpen(true) },
            { id: "chat", label: t.admin.nav.chat, icon: MessageSquare, badge: chatUnreadCount, onSelect: () => navigate("/admin/chat") },
          ]}
        />
      </div>
    </header>

      <Drawer open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <DrawerContent>
          <DrawerTitle className="sr-only">Menu</DrawerTitle>
          <div className="px-4 pb-8 pt-2 space-y-4">
            {/* Profile info */}
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingPhoto}
                  className="relative group rounded-full focus:outline-hidden"
                >
                  <CachedAvatar
                    src={photoURL}
                    alt={t.common.profilePhoto}
                    fallback={getInitials(user?.email)}
                    className="h-14 w-14 ring-2 ring-primary"
                    fallbackClassName="bg-primary text-primary-foreground text-lg font-semibold"
                  />
                  <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="h-5 w-5 text-white" />
                  </div>
                  {isUploadingPhoto && (
                    // Uploading: the avatar pulses as a skeleton instead of a spinner
                    <div role="status" className="absolute inset-0 rounded-full bg-muted motion-safe:animate-pulse">
                      <span className="sr-only">{t.common.saving}</span>
                    </div>
                  )}
                </button>
                {photoURL && !isUploadingPhoto && (
                  <button
                    onClick={handlePhotoRemove}
                    className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive flex items-center justify-center"
                  >
                    <X className="h-3 w-3 text-white" />
                  </button>
                )}
              </div>
              <div className="min-w-0">
                <p className="font-medium truncate">{user?.email}</p>
                <p className="text-sm text-muted-foreground capitalize">{t.admin.panel}</p>
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoUpload}
            />

            <div className="border-t pt-4 space-y-2">
              {/* Language */}
              <LanguageChoice />

              {/* Push notifications */}
              <PushToggle />

              {/* Theme */}
              <GlassRow onClick={toggleTheme}>
                {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
                <span>{theme === "light" ? t.settings.darkMode : t.settings.lightMode}</span>
              </GlassRow>

              {/* Logout */}
              <GlassRow onClick={handleLogout} className="!text-destructive dark:!text-red-400">
                <LogOut size={18} />
                {t.athlete.logout}
              </GlassRow>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
};

export default AdminTopBar;
