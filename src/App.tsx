import { useEffect } from "react";
import { AppToaster } from "@/components/glass/AppToaster";
import { GlassTabBarHost } from "@/components/glass/GlassTabBar";
import ConsentBanner from "@/components/ConsentBanner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { isAppPath } from "@/hooks/use-glass-ui";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { PullToRefresh } from "./components/PullToRefresh";
import ScrollToTop from "./components/ScrollToTop";
import { AuthProvider } from "./contexts/AuthContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { TopBarMenuProvider } from "./contexts/TopBarMenuContext";
import { TimelineActionsProvider } from "./contexts/TimelineActionsContext";
import About from "./pages/About";
import Privacy from "./pages/Privacy";
import AppEntry from "./pages/AppEntry";
import Contact from "./pages/Contact";
import Index from "./pages/Index";
import RaiseYourHands from "./pages/RaiseYourHands";
import RaiseYourHandsDiary from "./pages/RaiseYourHandsDiary";
import RaiseYourHandsAccounts from "./pages/RaiseYourHandsAccounts";
import RaiseYourHandsShop from "./pages/RaiseYourHandsShop";
import RaiseYourHandsProduct from "./pages/RaiseYourHandsProduct";
import NotFound from "./pages/NotFound";
import AdminCalendar from "./pages/admin/Calendar";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminLogin from "./pages/admin/Login";
import AdminUsers from "./pages/admin/Users";
import AdminAthleteHistory from "./pages/admin/AthleteHistory";
import AdminStrengthWorkoutEditor from "./pages/admin/StrengthWorkoutEditor";
import AdminWorkoutEditor from "./pages/admin/WorkoutEditor";
import AdminWorkouts from "./pages/admin/Workouts";
import AthleteCalendarView from "./pages/athlete/CalendarView";
import AthleteHome from "./pages/athlete/Home";
import AthleteStrengthSession from "./pages/athlete/StrengthWorkoutSession";
import AthleteWorkoutView from "./pages/athlete/WorkoutView";
import AdminChat from "./pages/admin/Chat";
import AthleteChat from "./pages/athlete/Chat";
import AdminTimeline from "./pages/admin/Timeline";
import AdminTestimonials from "./pages/admin/Testimonials";
import AthleteTimeline from "./pages/athlete/Timeline";
import AthleteProfile from "./pages/athlete/Profile";
import AthleteTestimonial from "./pages/athlete/Testimonial";
import AthleteWatch from "./pages/athlete/Watch";
import AdminActivityDetail from "./pages/admin/ActivityDetail";
import AthleteEventDetail from "./pages/athlete/EventDetail";

const isRaiseYourHandsHost = typeof window !== "undefined" && window.location.hostname.startsWith("raiseyourhands.");

const queryClient = new QueryClient();

/** Lets the stylesheet know when the signed-in app is on screen */
function GlassAppFlag() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.documentElement.toggleAttribute("data-glass-app", isAppPath(pathname));
  }, [pathname]);

  return null;
}

/** Old links to a finished workout: it now shows on the workout's own page */
const ActivityRedirect = () => {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={`/athlete/workout/${id}`} replace />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ThemeProvider>
        <AuthProvider>
          <LanguageProvider>
            <TopBarMenuProvider>
            <TimelineActionsProvider>
            <AppToaster />
            <BrowserRouter>
              <GlassAppFlag />
              <ScrollToTop />
              <PullToRefresh />
              <ConsentBanner />
              <Routes>
                {/* PWA entry point — redirects to app based on auth state */}
                <Route path="/app" element={<AppEntry />} />

                {/* Public Routes */}
                {/* raiseyourhands.edgarzanin.com shows the landing at its root (vercel.json rewrites by host) */}
                <Route path="/" element={isRaiseYourHandsHost ? <RaiseYourHands /> : <Index />} />
                <Route path="/raise-your-hands" element={<RaiseYourHands />} />
                <Route path="/raise-your-hands/diario" element={<RaiseYourHandsDiary />} />
                {isRaiseYourHandsHost && <Route path="/diario" element={<RaiseYourHandsDiary />} />}
                <Route path="/raise-your-hands/contas" element={<RaiseYourHandsAccounts />} />
                <Route path="/raise-your-hands/loja" element={<RaiseYourHandsShop />} />
                <Route path="/raise-your-hands/loja/:slug" element={<RaiseYourHandsProduct />} />
                {isRaiseYourHandsHost && <Route path="/contas" element={<RaiseYourHandsAccounts />} />}
                {isRaiseYourHandsHost && <Route path="/loja" element={<RaiseYourHandsShop />} />}
                {isRaiseYourHandsHost && <Route path="/loja/:slug" element={<RaiseYourHandsProduct />} />}
                <Route path="/about" element={<About />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/contact" element={<Contact />} />

                {/* Login Route */}
                <Route path="/login" element={<AdminLogin />} />

                {/* Admin Routes */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminUsers />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/athletes/:athleteId"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminAthleteHistory />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/athletes/:athleteId/activity/:id"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminActivityDetail />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/workouts"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminWorkouts />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/workouts/new"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminWorkoutEditor />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/workouts/:id/edit"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminWorkoutEditor />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/workouts/strength/new"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminStrengthWorkoutEditor />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/workouts/strength/:id/edit"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminStrengthWorkoutEditor />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/calendar"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminCalendar />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/chat"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminChat />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/timeline"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminTimeline />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/testimonials"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminTestimonials />
                    </ProtectedRoute>
                  }
                />

                {/* Athlete Routes */}
                <Route
                  path="/athlete"
                  element={
                    <ProtectedRoute requireAthlete>
                      <AthleteHome />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/athlete/calendar"
                  element={
                    <ProtectedRoute requireAthlete>
                      <AthleteCalendarView />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/athlete/workouts"
                  element={<Navigate to="/athlete/calendar" replace />}
                />
                <Route
                  path="/athlete/workout/:id"
                  element={
                    <ProtectedRoute requireAthlete>
                      <AthleteWorkoutView />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/athlete/workout/:id/session"
                  element={
                    <ProtectedRoute requireAthlete>
                      <AthleteStrengthSession />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/athlete/chat"
                  element={
                    <ProtectedRoute requireAthlete>
                      <AthleteChat />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/athlete/timeline"
                  element={
                    <ProtectedRoute requireAthlete>
                      <AthleteTimeline />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/athlete/profile"
                  element={
                    <ProtectedRoute requireAthlete>
                      <AthleteProfile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/athlete/testimonial"
                  element={
                    <ProtectedRoute requireAthlete>
                      <AthleteTestimonial />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/athlete/watch"
                  element={
                    <ProtectedRoute requireAthlete>
                      <AthleteWatch />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/athlete/events/:id"
                  element={
                    <ProtectedRoute requireAthlete>
                      <AthleteEventDetail />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/athlete/activity/:id"
                  element={<ActivityRedirect />}
                />

                {/* Catch-all 404 */}
                <Route path="*" element={<NotFound />} />
              </Routes>
              <GlassTabBarHost />
            </BrowserRouter>
            </TimelineActionsProvider>
            </TopBarMenuProvider>
          </LanguageProvider>
        </AuthProvider>
      </ThemeProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
