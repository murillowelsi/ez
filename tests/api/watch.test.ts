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
const ALL = "CALENDAR:WRITE,SETTINGS:READ,ACTIVITY:READ";
let granted = ALL;
let activities: Doc[] = [];
let events: Doc[] = [];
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
  if (path === "/api/v1/athlete/0/activities") return Response.json(activities);
  if (path === "/api/v1/athlete/0/events") return Response.json(events);
  return Response.json(
    path === "/api/v1/athlete/0" ? { id: "i1", icu_garmin_upload_workouts: true, sportSettings: [{ types: ["Run"], lthr: 170 }] } : {}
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
  granted = ALL;
  activities = [];
  events = [];
  vi.stubEnv("INTERVALS_WEBHOOK_SECRET", "hook");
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
    expect(body).toEqual({ available: true, connected: true, expired: false, devices: ["Garmin"], marksDone: true });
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
    expect(body).toEqual({ available: true, connected: false, expired: false, devices: [], marksDone: false, missing });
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
    const sync = () => post({ idToken: "coach", action: "sync", athleteIds: ["ana"] });
    expect((await sync()).body).toEqual({ synced: 1 });
    expect(calendar["ez-a2"]).toBeDefined();

    plan("a3");
    limited = 4; // the call and its 3 retries
    expect((await sync()).body).toEqual({ synced: 0 });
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

  // ─── What the athlete did comes back ──────────────────────────────────────────
  const recorded = (over: Doc = {}) => ({
    id: "act1",
    paired_event_id: 5,
    start_date: `${day(0)}T10:00:00Z`,
    start_date_local: `${day(0)}T07:00:00`,
    moving_time: 1800,
    elapsed_time: 1900,
    distance: 5000,
    average_heartrate: 150,
    device_name: "Garmin Forerunner",
    ...over,
  });
  const onWatch = async (assignment: Doc = {}) => {
    plan("a1", { scheduledDay: day(0), ...assignment });
    await connect();
    activities = [recorded()];
    events = [{ id: 5, external_id: "ez-a1" }];
  };
  const webhook = (secret = "hook", athlete = "i1") => post({ secret, events: [{ athlete_id: athlete, type: "ACTIVITY_ANALYZED" }] });

  it("ticks a workout off when the watch brings it back", async () => {
    await onWatch();
    expect((await webhook()).code).toBe(200);
    expect(store["workoutAssignments/a1"]).toMatchObject({
      completedAt: new Date(`${day(0)}T10:31:40Z`),
      skipped: false,
      activityData: { elapsedTime: 1800, distance: 5, avgPace: 360, avgHeartRate: 150, device: "Garmin Forerunner" },
    });
  });

  it("also when the athlete opens the app, but not for the coach's plan changes", async () => {
    await onWatch();
    await post({ idToken: "coach", action: "sync", athleteIds: ["ana"] });
    expect(store["workoutAssignments/a1"].completedAt).toBeNull();
    await post({ idToken: "ana", action: "sync" });
    expect(store["workoutAssignments/a1"].completedAt).toBeInstanceOf(Date);
  });

  it("does it once: a reset stays reset, and what was ticked off by hand stays as typed", async () => {
    await onWatch();
    await webhook();
    store["workoutAssignments/a1"] = { ...store["workoutAssignments/a1"], completedAt: null, activityData: null };
    await webhook();
    expect(store["workoutAssignments/a1"].completedAt).toBeNull();

    plan("a1", { scheduledDay: day(0), completedAt: "by hand", activityData: { distance: 9 } });
    activities = [recorded({ id: "act2" })];
    await webhook();
    expect(store["workoutAssignments/a1"]).toMatchObject({ completedAt: "by hand", activityData: { distance: 9 } });
  });

  it("touches nothing of somebody else, without the secret, or for an unpaired activity", async () => {
    await onWatch();
    expect((await webhook("guess")).code).toBe(401);
    await webhook("hook", "i2");
    activities = [recorded({ paired_event_id: null })];
    await webhook();
    store["workoutAssignments/b1"] = { athleteId: "bruno", workoutId: "w1", scheduledDay: day(0), completedAt: null };
    events = [{ id: 5, external_id: "ez-b1" }];
    activities = [recorded()];
    await webhook();
    expect(store["workoutAssignments/a1"].completedAt).toBeNull();
    expect(store["workoutAssignments/b1"].completedAt).toBeNull();

    vi.stubEnv("INTERVALS_WEBHOOK_SECRET", "");
    expect((await webhook("")).code).toBe(404);
  });

  const planned = () => ({ id: 5, external_id: "ez-a1", name: "Run 5 min", type: "Run", start_date_local: `${day(0)}T00:00:00` });
  const cutShort = (over: Doc = {}) => recorded({ paired_event_id: null, name: "Run 5 min", type: "Run", moving_time: 13, elapsed_time: 13, distance: 0, ...over });

  it("also takes a start cut short, which Intervals.icu does not pair", async () => {
    await onWatch();
    events = [planned()];
    for (const other of [{ name: "Morning run" }, { type: "Ride" }, { start_date_local: `${day(-1)}T07:00:00` }]) {
      activities = [cutShort(other)];
      await webhook();
    }
    expect(store["workoutAssignments/a1"].completedAt).toBeNull();

    activities = [cutShort()];
    await webhook();
    expect(store["workoutAssignments/a1"].activityData).toMatchObject({ elapsedTime: 13 });
  });

  it("lets the full run take over from a false start, unless the athlete changed it", async () => {
    await onWatch();
    events = [planned()];
    activities = [cutShort()];
    await webhook();
    activities = [cutShort(), recorded({ id: "act2" })];
    await webhook();
    expect(store["workoutAssignments/a1"].activityData).toMatchObject({ elapsedTime: 1800, distance: 5 });

    store["workoutAssignments/a1"].activityData = { elapsedTime: 1800, distance: 6 };
    activities = [recorded({ id: "act3", moving_time: 2000 })];
    await webhook();
    expect(store["workoutAssignments/a1"].activityData).toEqual({ elapsedTime: 1800, distance: 6 });
  });

  it("still sends the workouts when the athlete keeps the activities to themselves", async () => {
    granted = "CALENDAR:WRITE,SETTINGS:READ";
    plan("a1");
    expect((await connect()).body).toMatchObject({ connected: true, marksDone: false });
    expect(calendar["ez-a1"]).toBeDefined();
    await post({ idToken: "ana", action: "sync" });
    expect(calls).not.toContain("GET /api/v1/athlete/0/activities");
  });

  it("reads each sport in its own units", async () => {
    // @ts-expect-error plain JS function
    const { resultOf } = await import("../../api/_lib/watchDone.js");
    const activity = { moving_time: 1200, distance: 1000, icu_average_watts: 210 };
    expect(resultOf(activity, "swimming")).toEqual({ elapsedTime: 1200, distance: 1000, avgPace: 120 });
    expect(resultOf(activity, "cycling")).toEqual({ elapsedTime: 1200, distance: 1, avgSpeed: 3, avgPower: 210 });
    expect(resultOf(activity, "strength")).toEqual({ elapsedTime: 1200 });
  });
});
