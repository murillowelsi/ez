/**
 * Vercel function api/watch.js with the Firebase Admin SDK and Intervals.icu faked in memory.
 * Fictional ids and workouts only.
 */
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

type Doc = Record<string, unknown>;
let store: Record<string, Doc> = {};

const ref = (path: string) => ({
  path,
  get: async () => ({ exists: !!store[path], id: path.split("/").pop()!, data: () => store[path] && structuredClone(store[path]) }),
  set: async (d: Doc) => void (store[path] = { ...d }),
  update: async (d: Doc) => {
    if (!store[path]) throw new Error("missing");
    store[path] = { ...store[path], ...d };
  },
  delete: async () => void delete store[path],
  collection: (c: string) => collection(`${path}/${c}`),
});
const collection = (c: string) => ({
  doc: (id: string) => ref(`${c}/${id}`),
  where: (field: string, _op: string, value: unknown) => ({
    get: async () => ({
      docs: Object.entries(store)
        .filter(([p, d]) => p.startsWith(`${c}/`) && d[field] === value)
        .map(([p, d]) => ({ id: p.split("/").pop()!, data: () => d })),
    }),
  }),
});
type Ref = ReturnType<typeof ref>;
const fakeDb = {
  collection,
  runTransaction: async (fn: (tx: unknown) => unknown) =>
    fn({ get: (r: Ref) => r.get(), update: (r: Ref, d: Doc) => void (store[r.path] = { ...store[r.path], ...d }) }),
};

vi.mock("firebase-admin/app", () => ({ initializeApp: vi.fn(), getApps: () => [{}], cert: vi.fn() }));
vi.mock("firebase-admin/firestore", () => ({ getFirestore: () => fakeDb, FieldValue: { serverTimestamp: () => "now" } }));
vi.mock("firebase-admin/auth", () => ({
  getAuth: () => ({
    verifyIdToken: async (t: string) => {
      if (t === "bad") throw new Error("invalid");
      return { uid: t };
    },
  }),
}));

// ─── Fake Intervals.icu ─────────────────────────────────────────────────────────────────────────
let calendar: Record<string, { name: string; description: string; start_date_local: string }> = {};
let calls: string[] = [];
let answer = 200;
let duringSave: (() => Promise<unknown>) | null = null;
let granted = "CALENDAR:WRITE,SETTINGS:READ";
let limited = 0; // how many of the next calls get a 429
let saveMs = 0;
let inFlight = 0;
let mostInFlight = 0;
let times: number[] = [];

const fakeFetch = async (url: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}) => {
  const path = new URL(url).pathname;
  calls.push(`${init.method ?? "GET"} ${path}`);
  times.push(Date.now());
  if (limited > 0) {
    limited--;
    return new Response("", { status: 429, headers: { "retry-after": "0" } });
  }
  if (path === "/api/oauth/token") {
    const code = (init.body as URLSearchParams).get("code");
    return code === "good" ? Response.json({ access_token: "secret-token", scope: granted }) : new Response("", { status: 400 });
  }
  if (answer !== 200) return new Response("", { status: answer });
  expect(init.headers?.Authorization).toBe("Bearer secret-token");
  if (path.endsWith("/bulk")) {
    for (const e of JSON.parse(init.body as string)) calendar[e.external_id] = e;
    const hook = duringSave;
    duringSave = null;
    await hook?.();
    mostInFlight = Math.max(mostInFlight, ++inFlight);
    await new Promise((resolve) => setTimeout(resolve, saveMs));
    inFlight--;
  }
  if (path.endsWith("/bulk-delete")) for (const e of JSON.parse(init.body as string)) delete calendar[e.external_id];
  return Response.json(
    path === "/api/v1/athlete/0" ? { icu_garmin_upload_workouts: true, sportSettings: [{ types: ["Run"], lthr: 170 }] } : {}
  );
};

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const run = (name: string) => ({
  name,
  type: "running",
  stages: [{ id: "s", type: "run", duration: { type: "time", value: 30, unit: "min" }, intensity: { type: "heartRateZone", value: 2 } }],
});
const plan = (id: string, over: Doc = {}) => {
  store[`workoutAssignments/${id}`] = { athleteId: "ana", workoutId: "w1", scheduledDay: day(2), completedAt: null, ...over };
};

let handler: (req: unknown, res: unknown) => Promise<unknown>;
const post = async (body: Doc) => {
  const r = { code: 0, body: {} as Doc, status: (c: number) => ((r.code = c), r), json: (b: Doc) => ((r.body = b), r) };
  await handler({ method: "POST", body }, r);
  return r;
};
const connect = async (uid = "ana") => {
  const { body } = await post({ idToken: uid, action: "start" });
  return post({ idToken: uid, action: "finish", code: "good", state: new URL(body.url as string).searchParams.get("state") });
};

beforeEach(async () => {
  vi.stubEnv("INTERVALS_CLIENT_ID", "1");
  vi.stubEnv("INTERVALS_CLIENT_SECRET", "shh");
  vi.stubEnv("INTERVALS_REDIRECT_URI", "https://ez.test/athlete/watch");
  vi.stubGlobal("fetch", fakeFetch);
  vi.spyOn(console, "error").mockImplementation(() => {});
  store = {
    "users/coach": { role: "admin" },
    "users/ana": { role: "athlete" },
    "workouts/w1": run("Easy run"),
    "athleteRecords/ana/zones/main": { hr: { base: 190 } },
  };
  calendar = {};
  calls = [];
  answer = 200;
  duringSave = null;
  granted = "CALENDAR:WRITE,SETTINGS:READ";
  limited = 0;
  saveMs = 0;
  inFlight = 0;
  mostInFlight = 0;
  times = [];
  // @ts-expect-error plain JS function
  handler = (await import("../../api/watch.js")).default;
});

describe("api/watch", () => {
  it("uses the converter as it is now (npm run bundle:watch)", async () => {
    // @ts-expect-error plain JS script
    const { bundle, target } = await import("../../scripts/intervals/bundle.mjs");
    expect(readFileSync(target, "utf8")).toBe(await bundle());
  });

  it("stays off without the Intervals.icu keys, and refuses strangers", async () => {
    vi.stubEnv("INTERVALS_CLIENT_ID", "");
    expect((await post({ idToken: "ana", action: "status" })).body).toEqual({ available: false });
    expect((await post({ idToken: "bad", action: "status" })).code).toBe(401);
    expect((await post({ idToken: "ana", action: "constructor" })).code).toBe(400);
  });

  it("connects, sends what is ahead with the athlete's own zones, and never returns the token", async () => {
    plan("a1");
    plan("past", { scheduledDay: day(-5) });
    plan("skipped", { skipped: true });
    plan("own", { selfLogged: true });
    plan("other", { athleteId: "bruno" });
    const { code, body } = await connect();
    expect(code).toBe(200);
    expect(body).toEqual({ available: true, connected: true, expired: false, devices: ["Garmin"] });
    expect(Object.keys(calendar)).toEqual(["ez-a1"]);
    // 114–133 bpm of a 170 threshold
    expect(calendar["ez-a1"]).toMatchObject({ name: "Easy run", start_date_local: `${day(2)}T00:00:00`, description: "- Run 30m 67-78% LTHR intensity=active" });
    expect(JSON.stringify(body)).not.toContain("secret-token");
  });

  it("only accepts the answer of the athlete who started, and a good code", async () => {
    const { body } = await post({ idToken: "bruno", action: "start" });
    const state = new URL(body.url as string).searchParams.get("state")!;
    expect((await post({ idToken: "ana", action: "finish", code: "good", state })).code).toBe(400);
    expect((await post({ idToken: "bruno", action: "finish", code: "good", state: `${state}x` })).code).toBe(400);
    expect((await post({ idToken: "bruno", action: "finish", code: "wrong", state })).code).toBe(400);
    expect(store["watchConnections/ana"]).toBeUndefined();
    expect(store["watchConnections/bruno"]).toBeUndefined();
  });

  it.each([
    ["SETTINGS:READ", ["CALENDAR:WRITE"]],
    ["CALENDAR:WRITE", ["SETTINGS:READ"]],
    ["CALENDAR:READ,SETTINGS:READ", ["CALENDAR:WRITE"]],
  ])("keeps nothing when the athlete only gave %s", async (scope, missing) => {
    plan("a1");
    granted = scope;
    const { code, body } = await connect();
    expect(code).toBe(200);
    expect(body).toEqual({ available: true, connected: false, expired: false, devices: [], missing });
    expect(store["watchConnections/ana"]).toBeUndefined();
    expect(calls).toEqual(["POST /api/oauth/token", "DELETE /api/v1/disconnect-app"]);
  });

  it("accepts a WRITE where it asked to READ", async () => {
    granted = "CALENDAR:WRITE,SETTINGS:WRITE";
    expect((await connect()).body).toMatchObject({ connected: true });
  });

  it("tries again after a 429, and leaves it for later when it goes on", async () => {
    plan("a1");
    limited = 1; // the token exchange
    expect((await connect()).body).toMatchObject({ connected: true });

    plan("a2");
    limited = 2;
    expect((await post({ idToken: "ana", action: "sync" })).body).toEqual({ synced: 1 });
    expect(calendar["ez-a2"]).toBeDefined();

    plan("a3");
    limited = 4; // the call and its 3 retries
    expect((await post({ idToken: "ana", action: "sync" })).body).toEqual({ synced: 0 });
    expect(store["watchConnections/ana"]).toMatchObject({ leaseUntil: 0 });
    expect(store["watchConnections/ana"].expired).toBeUndefined();
  });

  it("syncs many athletes a few at a time, under 10 calls a second", async () => {
    const athletes = Array.from({ length: 12 }, (_, i) => `athlete${i}`);
    for (const uid of athletes) {
      store[`watchConnections/${uid}`] = { token: "secret-token", lthr: {}, accountAt: Date.now(), sent: {} };
      plan(`a-${uid}`, { athleteId: uid });
    }
    saveMs = 700;
    expect((await post({ idToken: "coach", action: "sync", athleteIds: athletes })).body).toEqual({ synced: 12 });
    expect(mostInFlight).toBeLessThanOrEqual(4);
    expect(times).toHaveLength(12);
    for (let i = 10; i < times.length; i++) expect(times[i] - times[i - 10]).toBeGreaterThanOrEqual(1000);
  }, 15000);

  it("follows the coach: new, moved, edited and deleted workouts, and nothing when nothing changed", async () => {
    plan("a1");
    await connect();
    const sync = (more: Doc = { athleteIds: ["ana"] }) => post({ idToken: "coach", action: "sync", ...more });

    calls = [];
    expect((await sync()).body).toEqual({ synced: 1 });
    expect(calls).toEqual([]);

    plan("a2", { scheduledDay: day(3) });
    plan("a1", { scheduledDay: day(4) });
    await sync();
    expect(calendar["ez-a1"].start_date_local).toContain(day(4));
    expect(calendar["ez-a2"]).toBeDefined();

    store["workouts/w1"] = run("Long run");
    await sync({ workoutId: "w1" });
    expect(calendar["ez-a2"].name).toBe("Long run");

    delete store["workoutAssignments/a1"];
    await sync();
    expect(Object.keys(calendar)).toEqual(["ez-a2"]);
  });

  it("leaves a finished workout alone on the calendar", async () => {
    plan("a1", { scheduledDay: day(0) });
    await connect();
    plan("a1", { scheduledDay: day(0), completedAt: "now" });
    store["workouts/w1"] = run("Changed later");
    await post({ idToken: "ana", action: "sync" });
    expect(calendar["ez-a1"].name).toBe("Easy run");
  });

  it("goes again when something changes while it is sending", async () => {
    await connect();
    plan("a1");
    duringSave = async () => {
      delete store["workoutAssignments/a1"];
      await post({ idToken: "coach", action: "sync", athleteIds: ["ana"] });
    };
    await post({ idToken: "coach", action: "sync", athleteIds: ["ana"] });
    expect(calendar).toEqual({});
    expect(store["watchConnections/ana"]).toMatchObject({ leaseUntil: 0, again: false, sent: {} });
  });

  it("an athlete can only sync themselves", async () => {
    expect((await post({ idToken: "ana", action: "sync", athleteIds: ["bruno"] })).code).toBe(403);
    expect((await post({ idToken: "ana", action: "sync", workoutId: "w1" })).code).toBe(403);
    expect((await post({ idToken: "coach", action: "sync", athleteIds: ["../x"] })).code).toBe(400);
    expect((await post({ idToken: "ana", action: "sync" })).body).toEqual({ synced: 0 });
  });

  it("notices when the athlete took the access back, and tries again later when Intervals is down", async () => {
    await connect();
    plan("a1");
    answer = 500;
    expect((await post({ idToken: "ana", action: "sync" })).body).toEqual({ synced: 0 });
    answer = 200;
    expect((await post({ idToken: "ana", action: "sync" })).body).toEqual({ synced: 1 });
    answer = 401;
    expect((await post({ idToken: "ana", action: "status", refresh: true })).body).toMatchObject({ connected: false, expired: true });
  });

  it("disconnects: takes back what is ahead and forgets the token even if Intervals fails", async () => {
    plan("a1");
    await connect();
    await post({ idToken: "ana", action: "disconnect" });
    expect(calendar).toEqual({});
    expect(calls).toContain("DELETE /api/v1/disconnect-app");
    expect(store["watchConnections/ana"]).toBeUndefined();

    await connect();
    answer = 500;
    expect((await post({ idToken: "ana", action: "disconnect" })).code).toBe(200);
    expect(store["watchConnections/ana"]).toBeUndefined();
  });
});
