import { createUserWithEmailAndPassword, getAuth } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { auth, db, secondaryAuth } from "../lib/firebase";
import type {
  PublicProfile,
  User,
  UserDocument,
  UserFormData,
  UserRole,
  SubscriptionStatus,
  SubscriptionPlan,
} from "../types/user";

const USERS_COLLECTION = "users";
// Minimal profile other users may read (name, photo, role). Mirrors users/{uid};
// firestore.rules only accepts an exact mirror when a user writes their own.
const PUBLIC_PROFILES_COLLECTION = "publicProfiles";

/** Public mirror of a users doc. Missing fields become null so they match the rule. */
const publicMirror = (data: { displayName?: string | null; photoURL?: string | null; role?: UserRole | null }) => ({
  displayName: data.displayName ?? null,
  photoURL: data.photoURL ?? null,
  role: data.role ?? null,
  updatedAt: serverTimestamp(),
});

const toPublicProfile = (
  id: string,
  data: { displayName?: string | null; photoURL?: string | null; role?: UserRole | null; disabled?: boolean }
): PublicProfile => ({
  id,
  displayName: data.displayName || "",
  photoURL: data.photoURL || undefined,
  role: (data.role || "athlete") as UserRole,
  disabled: data.disabled,
});

// ─── Public profiles (read by the feed, chat) ─────────────────────────
// Read publicProfiles first. Until the backfill has run, fall back to users
// (still readable then); once users is locked down the fallback just returns nothing.

/** Public profile of one user, or null. */
export const getPublicProfile = async (id: string): Promise<PublicProfile | null> => {
  const snap = await getDoc(doc(db, PUBLIC_PROFILES_COLLECTION, id));
  if (snap.exists()) return toPublicProfile(snap.id, snap.data());
  try {
    const legacy = await getDoc(doc(db, USERS_COLLECTION, id));
    return legacy.exists() ? toPublicProfile(legacy.id, legacy.data()) : null;
  } catch {
    return null;
  }
};

const mergeProfiles = (primary: PublicProfile[], legacy: PublicProfile[]): PublicProfile[] => {
  const byId = new Map<string, PublicProfile>();
  legacy.forEach((p) => byId.set(p.id, p));
  primary.forEach((p) => byId.set(p.id, { ...p, disabled: p.disabled || byId.get(p.id)?.disabled }));
  return Array.from(byId.values()).filter((p) => !p.disabled).sort((a, b) => a.displayName.localeCompare(b.displayName));
};

const legacyProfiles = async (roles?: UserRole[]): Promise<PublicProfile[]> => {
  try {
    const q = roles
      ? query(collection(db, USERS_COLLECTION), where("role", "in", roles))
      : collection(db, USERS_COLLECTION);
    const snap = await getDocs(q);
    return snap.docs.map((d) => toPublicProfile(d.id, d.data()));
  } catch {
    return [];
  }
};

/** All active public profiles, sorted by name (mention pickers). */
export const getPublicProfiles = async (): Promise<PublicProfile[]> => {
  const [snap, legacy] = await Promise.all([
    getDocs(collection(db, PUBLIC_PROFILES_COLLECTION)),
    legacyProfiles(),
  ]);
  return mergeProfiles(snap.docs.map((d) => toPublicProfile(d.id, d.data())), legacy);
};

/** Active public profiles with one of the given roles, sorted by name. */
export const getPublicProfilesByRole = async (roles: UserRole[]): Promise<PublicProfile[]> => {
  const [snap, legacy] = await Promise.all([
    getDocs(query(collection(db, PUBLIC_PROFILES_COLLECTION), where("role", "in", roles))),
    legacyProfiles(roles),
  ]);
  return mergeProfiles(snap.docs.map((d) => toPublicProfile(d.id, d.data())), legacy);
};

/** First public profile with this exact display name (legacy notifications without actorId). */
export const findPublicProfileByName = async (name: string): Promise<PublicProfile | null> => {
  const snap = await getDocs(
    query(collection(db, PUBLIC_PROFILES_COLLECTION), where("displayName", "==", name))
  );
  if (!snap.empty) return toPublicProfile(snap.docs[0].id, snap.docs[0].data());
  try {
    const legacy = await getDocs(query(collection(db, USERS_COLLECTION), where("displayName", "==", name)));
    return legacy.empty ? null : toPublicProfile(legacy.docs[0].id, legacy.docs[0].data());
  } catch {
    return null;
  }
};

/** The signed-in user changes their own photo (users + public profile in one batch). */
export const updateOwnPhoto = async (uid: string, photoURL: string | null): Promise<void> => {
  const snap = await getDoc(doc(db, USERS_COLLECTION, uid));
  if (!snap.exists()) throw new Error("User not found");
  const data = snap.data() as UserDocument;
  const batch = writeBatch(db);
  batch.update(doc(db, USERS_COLLECTION, uid), { photoURL });
  batch.set(doc(db, PUBLIC_PROFILES_COLLECTION, uid), publicMirror({ ...data, photoURL }));
  await batch.commit();
};

// Helper to convert Firestore document to User
const docToUser = async (id: string, data: UserDocument): Promise<User> => {
  let email = data.email;

  // If email is not in Firestore, try to get it from Firebase Auth
  if (!email) {
    try {
      const authInstance = getAuth();
      const authUser = authInstance.currentUser;
      if (authUser && authUser.uid === id) {
        email = authUser.email || "";
      }
    } catch (error) {
      console.error("Error fetching email from Auth:", error);
    }
  }

  return {
    id,
    email: email || "",
    displayName: data.displayName,
    role: data.role,
    photoURL: data.photoURL,
    subscriptionStatus: data.subscriptionStatus || (data.role === "athlete" ? "inactive" : "active"),
    subscriptionPlan: data.subscriptionPlan || (data.role === "athlete" ? "none" : "yearly"),
    subscriptionStartDate: data.subscriptionStartDate?.toDate(),
    subscriptionEndDate: data.subscriptionEndDate?.toDate(),
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
    disabled: data.disabled === true,
  };
};

// Get all users; the disabled ones only when asked for
export const getAllUsers = async ({ includeDisabled = false } = {}): Promise<User[]> => {
  const q = query(
    collection(db, USERS_COLLECTION),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  const users = await Promise.all(
    snapshot.docs.map((doc) => docToUser(doc.id, doc.data() as UserDocument))
  );
  return includeDisabled ? users : users.filter((u) => !u.disabled);
};

// Get single user by ID
export const getUserById = async (id: string): Promise<User | null> => {
  const docRef = doc(db, USERS_COLLECTION, id);
  const snapshot = await getDoc(docRef);

  if (!snapshot.exists()) return null;

  return await docToUser(snapshot.id, snapshot.data() as UserDocument);
};

// Create new user (creates both Auth user and Firestore document)
// Uses secondary auth instance to avoid logging out the current admin
export const createUser = async (data: UserFormData): Promise<string> => {
  if (!data.password) {
    throw new Error("Password is required for new users");
  }

  // Create Firebase Auth user using secondary auth (doesn't affect current session)
  const userCredential = await createUserWithEmailAndPassword(
    secondaryAuth,
    data.email,
    data.password
  );

  const uid = userCredential.user.uid;

  // Sign out from secondary auth immediately
  await secondaryAuth.signOut();

  // Create Firestore user document + its public profile
  const batch = writeBatch(db);
  batch.set(doc(db, USERS_COLLECTION, uid), {
    email: data.email,
    displayName: data.displayName,
    role: data.role,
    subscriptionStatus: data.subscriptionStatus || (data.role === "athlete" ? "inactive" : "active"),
    subscriptionPlan: data.subscriptionPlan || (data.role === "athlete" ? "none" : "yearly"),
    subscriptionStartDate: data.subscriptionStartDate || null,
    subscriptionEndDate: data.subscriptionEndDate || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(
    doc(db, PUBLIC_PROFILES_COLLECTION, uid),
    publicMirror({ displayName: data.displayName, role: data.role })
  );
  await batch.commit();

  return uid;
};

// Update existing user (Firestore document only)
export const updateUser = async (
  id: string,
  data: Partial<UserFormData>
): Promise<void> => {
  const docRef = doc(db, USERS_COLLECTION, id);

  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (data.displayName !== undefined) {
    updateData.displayName = data.displayName;
  }
  if (data.role !== undefined) {
    updateData.role = data.role;
  }
  if (data.subscriptionStatus !== undefined) {
    updateData.subscriptionStatus = data.subscriptionStatus;
  }
  if (data.subscriptionPlan !== undefined) {
    updateData.subscriptionPlan = data.subscriptionPlan;
  }
  if (data.subscriptionStartDate !== undefined) {
    updateData.subscriptionStartDate = data.subscriptionStartDate;
  }
  if (data.subscriptionEndDate !== undefined) {
    updateData.subscriptionEndDate = data.subscriptionEndDate;
  }

  const batch = writeBatch(db);
  batch.update(docRef, updateData);
  if (data.displayName !== undefined || data.role !== undefined) {
    // Keep the public profile in sync (admin-only path; merge keeps the photo)
    batch.set(
      doc(db, PUBLIC_PROFILES_COLLECTION, id),
      {
        ...(data.displayName !== undefined ? { displayName: data.displayName } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
  await batch.commit();
};

/** Somebody else's sign-in can only be changed by the server: api/user-account.js */
const changeAccount = async (id: string, action: "delete" | "disable" | "enable"): Promise<void> => {
  const idToken = await auth.currentUser?.getIdToken();
  const res = await fetch("/api/user-account", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken, userId: id, action }),
  });
  // Without the functions (npm run dev) the page itself answers, with a 200
  if (!res.ok || !(await res.json()).done) throw new Error(`user-account ${action} ${res.status}`);
};

/** Removes the sign-in and the personal data for good; feed posts and testimonials stay */
export const deleteUser = (id: string) => changeAccount(id, "delete");
/** Blocks the sign-in and leaves the lists; nothing is lost */
export const disableUser = (id: string) => changeAccount(id, "disable");
export const enableUser = (id: string) => changeAccount(id, "enable");

// Get active users by role
export const getUsersByRole = async (role: string): Promise<User[]> => {
  const q = query(
    collection(db, USERS_COLLECTION),
    where("role", "==", role)
  );
  const snapshot = await getDocs(q);
  const users = await Promise.all(
    snapshot.docs.map((doc) => docToUser(doc.id, doc.data() as UserDocument))
  );
  // Sort by displayName in JavaScript to avoid needing a composite index
  return users.filter((u) => !u.disabled).sort((a, b) => a.displayName.localeCompare(b.displayName));
};

// Update subscription status for a user
export const updateSubscription = async (
  id: string,
  status: SubscriptionStatus,
  plan: SubscriptionPlan,
  startDate?: Date,
  endDate?: Date
): Promise<void> => {
  const docRef = doc(db, USERS_COLLECTION, id);

  const updateData: Record<string, unknown> = {
    subscriptionStatus: status,
    subscriptionPlan: plan,
    updatedAt: serverTimestamp(),
  };

  if (startDate !== undefined) {
    updateData.subscriptionStartDate = startDate;
  }
  if (endDate !== undefined) {
    updateData.subscriptionEndDate = endDate;
  }

  await updateDoc(docRef, updateData);
};

// Get all athletes
export const getAllAthletes = async (): Promise<User[]> => {
  return getUsersByRole("athlete");
};
