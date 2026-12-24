/** Vercel function api/user-account.js with the Admin SDK faked in memory. Fictional ids only. */
import { beforeEach, describe, expect, it, vi } from "vitest";

type Doc = Record<string, unknown>;
const REMOVE = vi.hoisted(() => Symbol("remove"));
let store: Record<string, Doc> = {};
let signIns: Set<string>;
let blocked: Set<string>;
let signedOut: string[];
let failOn: string | null = null;

const ref = (path: string) => ({
  path,
  get: async () => ({ exists: !!store[path], data: () => store[path] }),
  delete: async () => void delete store[path],
  update: async (data: Doc) => {
    if (failOn && path.startsWith(failOn)) throw new Error("down");
    if (!store[path]) throw new Error("no such document");
    for (const [k, v] of Object.entries(data)) if (v === REMOVE) delete store[path][k]; else store[path][k] = v;
  },
  collection: (c: string) => ({ path: `${path}/${c}` }),
});
const fakeDb = {
  collection: (c: string) => ({
    doc: (id: string) => ref(`${c}/${id}`),
    where: (field: string, op: string, value: unknown) => ({
      get: async () => ({
        docs: Object.entries(store)
          .filter(([p]) => p.startsWith(`${c}/`) && p.split("/").length === 2)
          .filter(([, d]) => (op === "array-contains" ? (d[field] as unknown[])?.includes(value) : d[field] === value))
          .map(([p]) => ({ ref: ref(p) })),
      }),
    }),
  }),
  recursiveDelete: async (r: { path: string }) => {
    if (failOn && r.path.startsWith(failOn)) throw new Error("down");
    for (const p of Object.keys(store)) if (p === r.path || p.startsWith(`${r.path}/`)) delete store[p];
  },
};

vi.mock("firebase-admin/app", () => ({ initializeApp: vi.fn(), getApps: () => [{}], cert: vi.fn() }));
vi.mock("firebase-admin/firestore", () => ({ getFirestore: () => fakeDb, FieldValue: { delete: () => REMOVE } }));
vi.mock("firebase-admin/auth", () => ({
  getAuth: () => ({
    verifyIdToken: async (t: string) => {
      if (t === "bad") throw new Error("invalid");
      return { uid: t };
    },
    updateUser: async (uid: string, { disabled }: { disabled: boolean }) => void (disabled ? blocked.add(uid) : blocked.delete(uid)),
    revokeRefreshTokens: async (uid: string) => void signedOut.push(uid),
    deleteUser: async (uid: string) => {
      if (!signIns.delete(uid)) throw Object.assign(new Error("none"), { code: "auth/user-not-found" });
    },
  }),
}));

const KEPT = ["users/coach", "users/coach2", "users/bruno", "workoutAssignments/b1", "chats/bruno_coach2", "timeline_posts/p1", "testimonials/t1"];

let handler: (req: unknown, res: unknown) => Promise<unknown>;
const call = async (action: string, idToken: string, userId: unknown) => {
  const r = { code: 0, status: (c: number) => ((r.code = c), r), json: () => r };
  await handler({ method: "POST", body: { idToken, userId, action } }, r);
  return r.code;
};
const remove = (idToken: string, userId: unknown) => call("delete", idToken, userId);

beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  failOn = null;
  blocked = new Set();
  signedOut = [];
  signIns = new Set(["coach", "coach2", "ana", "bruno", "leftover"]);
  store = {
    "users/coach": { role: "admin" },
    "users/coach2": { role: "admin" },
    "users/bruno": { role: "athlete" },
    "workoutAssignments/b1": { athleteId: "bruno" },
    "chats/bruno_coach2": { participantIds: ["bruno", "coach2"] },
    "timeline_posts/p1": { authorId: "ana" },
    "testimonials/t1": { athleteId: "ana" },
    "users/ana": { role: "athlete" },
    "users/ana/fcmTokens/x": {},
    "publicProfiles/ana": {},
    "athleteRecords/ana/painEntries/x": {},
    "workoutAssignments/a1": { athleteId: "ana" },
    "workoutChecklistInstances/a1": { userId: "ana" },
    "userChecklistTemplates/ana_running": { userId: "ana" },
    "athleteEvents/e1": { athleteId: "ana" },
    "eventChecklists/e1": { athleteId: "ana" },
    "subscriptionHistory/s1": { athleteId: "ana" },
    "chats/ana_coach": { participantIds: ["ana", "coach"] },
    "chats/ana_coach/messages/m1": {},
    "watchConnections/ana": {},
    "restTimers/ana": {},
  };
  // @ts-expect-error plain JS function
  handler = (await import("../../api/user-account.js")).default;
});

describe("api/user-account", () => {
  it("removes the sign-in and everything personal, and nobody else's", async () => {
    expect(await remove("coach", "ana")).toBe(200);
    expect(signIns.has("ana")).toBe(false);
    expect(Object.keys(store).sort()).toEqual([...KEPT].sort());
  });

  it("only for admins, never themselves, and only real ids", async () => {
    const before = Object.keys(store).length;
    expect(await remove("bad", "ana")).toBe(401);
    expect(await remove("bruno", "ana")).toBe(403);
    expect(await remove("leftover", "ana")).toBe(403);
    expect(await remove("coach", "coach")).toBe(400);
    expect(await remove("coach", "a/b")).toBe(400);
    expect(await remove("coach", undefined)).toBe(400);
    expect(Object.keys(store)).toHaveLength(before);
    expect(signIns.size).toBe(5);
  });

  it("can be repeated when it stopped halfway: the person stays in the list until the end", async () => {
    failOn = "chats/";
    expect(await remove("coach", "ana")).toBe(500);
    expect(store["users/ana"]).toBeDefined();
    failOn = null;
    expect(await remove("coach", "ana")).toBe(200);
    expect(Object.keys(store).sort()).toEqual([...KEPT].sort());
  });

  it("keeps the athletes' chats when a coach is deleted", async () => {
    expect(await remove("coach", "coach2")).toBe(200);
    expect(store["users/coach2"]).toBeUndefined();
    expect(store["chats/bruno_coach2"]).toBeDefined();
  });

  it("removes a sign-in that has no user any more", async () => {
    expect(await remove("coach", "leftover")).toBe(200);
    expect(signIns.has("leftover")).toBe(false);
  });

  it("disables without losing anything but the push tokens, and enables again", async () => {
    const before = structuredClone(store);
    expect(await call("disable", "coach", "ana")).toBe(200);
    expect(blocked.has("ana")).toBe(true);
    expect(signedOut).toEqual(["ana"]);
    expect(store["users/ana"].disabled).toBe(true);
    expect(store["publicProfiles/ana"].disabled).toBe(true);

    expect(await call("enable", "coach", "ana")).toBe(200);
    expect(blocked.has("ana")).toBe(false);
    delete before["users/ana/fcmTokens/x"];
    expect(store).toEqual(before);
  });

  it("disables somebody without a public profile", async () => {
    expect(await call("disable", "coach", "bruno")).toBe(200);
    expect(store["users/bruno"].disabled).toBe(true);
    expect(store["publicProfiles/bruno"]).toBeUndefined();
  });

  it("disabling is for admins too, never themselves, and a disabled admin can do nothing", async () => {
    expect(await call("disable", "bruno", "ana")).toBe(403);
    expect(await call("disable", "coach", "coach")).toBe(400);
    expect(await call("disable", "coach", "leftover")).toBe(404);
    expect(await call("promote", "coach", "ana")).toBe(400);
    expect(blocked.size).toBe(0);
    await call("disable", "coach", "coach2");
    expect(await call("delete", "coach2", "ana")).toBe(403);
    expect(store["users/ana"]).toBeDefined();
  });
});
