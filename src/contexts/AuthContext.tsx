import { User, onAuthStateChanged } from "firebase/auth";
import { disableNetwork, doc, enableNetwork, getDoc } from "firebase/firestore";
import { clearCachedRole, getCachedRole, setCachedRole } from "../lib/roleCache";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { auth, db } from "../lib/firebase";
import { readWithFreshToken, readWithRetry } from "../lib/userProfile";
import type { UserRole } from "../types/user";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  isAthlete: boolean;
  userRole: UserRole | null;
  displayName: string | null;
  photoURL: string | null;
  setPhotoURL: (url: string | null) => void;
  /** The profile could not be read, so the role is unknown. Null when it was read, even if there is no profile. */
  profileError: unknown;
  retryProfile: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isAdmin: false,
  isAthlete: false,
  userRole: null,
  displayName: null,
  photoURL: null,
  setPhotoURL: () => {},
  profileError: null,
  retryProfile: () => {},
});

// Firestore stays "offline" for a while after a failure and rejects reads at once:
// restart its network so the next attempt really goes out.
const restartNetwork = async () => {
  await disableNetwork(db);
  await enableNetwork(db);
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [photoURL, setPhotoURL] = useState<string | null>(null);

  const [profileError, setProfileError] = useState<unknown>(null);
  // Only the latest read may publish its result
  const latestRead = useRef(0);

  const loadProfile = useCallback(async (firebaseUser: User) => {
    const readId = ++latestRead.current;
    // Signed out, switched user or read again meanwhile: a newer call owns the state
    const isStale = () => readId !== latestRead.current || auth.currentUser?.uid !== firebaseUser.uid;

    // Same user as last time on this device: render the app now with the cached
    // role and confirm it from Firestore in the background. A changed role
    // re-renders the routes, and ProtectedRoute redirects.
    const cachedRole = getCachedRole(firebaseUser.uid);
    if (cachedRole) {
      setUserRole(cachedRole);
      setUser(firebaseUser);
      setProfileError(null);
      setLoading(false);
    } else {
      // First sign-in here: publish the user together with the role, so no
      // render sees a user without a role while the profile is loading.
      setLoading(true);
    }

    const source = {
      read: () => getDoc(doc(db, "users", firebaseUser.uid)),
      refreshToken: () => firebaseUser.getIdToken(true),
    };

    try {
      // With a cached role the app is already open: no need to insist
      const userDoc = cachedRole
        ? await readWithFreshToken(source)
        : await readWithRetry({ ...source, reconnect: restartNetwork });
      if (isStale()) return;
      if (userDoc.exists()) {
        const userData = userDoc.data();
        // Disabled by the coach while this device was still signed in
        if (userData?.disabled) {
          await auth.signOut();
          return;
        }
        const role = (userData?.role as UserRole) || null;
        setUserRole(role);
        setDisplayName(userData?.displayName || null);
        setPhotoURL(userData?.photoURL || null);
        setCachedRole(firebaseUser.uid, role);
      } else {
        setUserRole(null);
        setDisplayName(null);
        setPhotoURL(null);
        clearCachedRole();
      }
      setProfileError(null);
    } catch (error) {
      if (isStale()) return;
      console.error("Error checking user role:", error);
      // Offline with a cached role: keep it so the PWA still opens
      if (!cachedRole) {
        setUserRole(null);
        setDisplayName(null);
        setPhotoURL(null);
        // The role is unknown, not missing: Login offers to try again
        setProfileError(error);
      }
    }

    setUser(firebaseUser);
    setLoading(false);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        void loadProfile(firebaseUser);
        return;
      }
      latestRead.current++;
      clearCachedRole();
      setUserRole(null);
      setDisplayName(null);
      setPhotoURL(null);
      setProfileError(null);
      setUser(null);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [loadProfile]);

  const retryProfile = useCallback(() => {
    if (auth.currentUser) void loadProfile(auth.currentUser);
  }, [loadProfile]);

  const isAdmin = userRole === "admin";
  const isAthlete = userRole === "athlete";

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, isAthlete, userRole, displayName, photoURL, setPhotoURL, profileError, retryProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
