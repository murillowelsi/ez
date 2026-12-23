import runPhoto from "@/assets/login-run.webp";
import { GlassButton } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { signInWithEmailAndPassword } from "firebase/auth";
import { AlertCircle, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { auth } from "../../lib/firebase";
import { getErrorMessage } from "../../lib/errors";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Set after a successful sign-in; AuthContext then reads the role
  const [justSignedIn, setJustSignedIn] = useState(false);
  const { user, isAdmin, isAthlete, userRole, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const { toast } = useToast();

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname;

  // The role is read by AuthContext once the auth state is ready (no race with
  // the sign-in). Here we only react to the result.
  useEffect(() => {
    if (!justSignedIn || authLoading || !user) return;
    setJustSignedIn(false);
    if (userRole) {
      toast({ title: t.auth.welcomeBack, description: t.auth.loggedIn });
    } else {
      // Signed in to Firebase, but there is no profile with a role in the app
      setError(t.auth.accountNotSetUp);
      auth.signOut();
    }
  }, [justSignedIn, authLoading, user, userRole, toast, t]);

  if (!authLoading && user && userRole) {
    if (isAthlete) return <Navigate to="/athlete" replace />;
    return <Navigate to={from || "/admin"} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      setJustSignedIn(true);
    } catch (err: unknown) {
      console.error("Login error:", err);
      setError(getErrorMessage(err, t));
    } finally {
      setLoading(false);
    }
  };

  // While auth settles (or the role is read right after signing in), keep the
  // form on screen with the button busy instead of a full-screen spinner.
  const busy = loading || authLoading;

  // The browser's own fill colour would hide the glass
  const fieldText = "[&:-webkit-autofill]:[-webkit-text-fill-color:currentColor] [&:-webkit-autofill]:[transition:background-color_99999s]";

  return (
    <div className="relative flex min-h-dvh flex-col justify-end overflow-hidden bg-background md:grid md:grid-cols-[1.25fr_1fr] md:items-center">
      {/* The photo runs into the page: down on a phone, sideways on a wide screen */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-[68dvh] md:relative md:h-dvh">
        <img src={runPhoto} alt="" className="h-full w-full object-cover object-[50%_0%]" />
        <div className="absolute inset-0 bg-linear-to-t from-background from-8% via-background/55 via-40% to-transparent to-70% md:bg-linear-to-l md:from-0% md:via-background/30 md:via-25% md:to-60%" />
      </div>

      <div className="relative mx-auto w-full max-w-[26rem] px-6 pb-[max(2rem,calc(env(safe-area-inset-bottom)+1rem))] pt-[38dvh] md:px-8 md:py-10">
        <h1 className="whitespace-nowrap font-display text-[clamp(1.75rem,9vw,2.375rem)] font-extrabold leading-none tracking-tight">
          <span className="text-primary">EZ</span> Training Hub
        </h1>
        <p className="mt-3 text-base text-muted-foreground">{t.auth.signInDescription}</p>

        <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-3">
          <Label htmlFor="email" className="sr-only">{t.common.email}</Label>
          <GlassInput
            id="email"
            type="email"
            size="lg"
            start={<Mail />}
            clearable={false}
            placeholder={t.common.email}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            autoCapitalize="none"
            disabled={busy}
            aria-invalid={!!error}
            aria-describedby={error ? "login-error" : undefined}
            className="w-full"
            inputClassName={fieldText}
          />

          <Label htmlFor="password" className="sr-only">{t.admin.userForm.password}</Label>
          <GlassInput
            id="password"
            type={showPassword ? "text" : "password"}
            size="lg"
            start={<Lock />}
            end={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={busy}
                aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                aria-pressed={showPassword}
                className="pointer-events-auto -mr-2 grid h-10 w-10 place-items-center rounded-full transition-opacity hover:opacity-70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            }
            clearable={false}
            placeholder={t.admin.userForm.password}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            disabled={busy}
            aria-invalid={!!error}
            aria-describedby={error ? "login-error" : undefined}
            className="w-full"
            inputClassName={fieldText}
          />

          {/* Error stays in the form until the next attempt (design system 8.4) */}
          {error && (
            <p id="login-error" role="alert" className="flex items-start gap-2 px-2 py-1 text-sm font-medium text-destructive-ink">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}

          <GlassButton
            type="submit"
            size="lg"
            material="tinted"
            disabled={busy}
            className="mt-3 w-full bg-primary !font-semibold text-primary-foreground"
          >
            {busy ? t.auth.signingIn : t.auth.signIn}
          </GlassButton>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
