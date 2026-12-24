import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { AppShellSkeleton } from "./feedback/AppShellSkeleton";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
  requireAthlete?: boolean;
}

export const ProtectedRoute = ({
  children,
  requireAdmin = false,
  requireAthlete = false,
}: ProtectedRouteProps) => {
  const { user, loading, isAdmin, isAthlete, profileError } = useAuth();
  const location = useLocation();

  // Auth or role still loading (first sign-in on this device): the area's shell
  // with the screen skeleton. With a cached role this is skipped (AuthContext).
  if (loading) {
    return <AppShellSkeleton />;
  }

  // Not authenticated, or the profile could not be read (login offers to try again)
  if (!user || profileError) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Requires admin but user is not admin - redirect athletes to their portal
  if (requireAdmin && !isAdmin) {
    if (isAthlete) {
      return <Navigate to="/athlete" replace />;
    }
    return <Navigate to="/" replace />;
  }

  // Requires athlete but user is not athlete - redirect admins to admin panel
  if (requireAthlete && !isAthlete) {
    if (isAdmin) {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
