/**
 * Firestore security rules tests, run against the emulator with the rules
 * file in the repo (`npm run test:rules`).
 *
 * Two groups:
 * - "keeps working": flows the app needs today. They pass now and must keep
 *   passing after the rules are hardened.
 * - "security holes": the CORRECT behaviour for the risks in
 *   OpenBot/Shared/ez-project/plan.md, section 2. They FAIL against the
 *   current rules on purpose and turn green when the rules are fixed.
 *
 * All data is fictional.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

const PROJECT_ID = "demo-ez-rules";
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8081").split(":");

const COACH = "coach";
const ANA = "ana";
const BRUNO = "bruno";
const OUTSIDER = "outsider"; // logged in, no chats
const CHAT = `${ANA}_${COACH}`;

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host,
      port: Number(port),
      rules: readFileSync(resolve(__dirname, "../../firestore.rules"), "utf8"),
    },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const user = (role: string, name: string) => ({
      email: `${name}@ez.test`,
      displayName: name,
      role,
      subscriptionStatus: "active",
      subscriptionPlan: "monthly",
    });
    await setDoc(doc(db, "users", COACH), user("admin", "coach"));
    await setDoc(doc(db, "users", ANA), user("athlete", "ana"));
    await setDoc(doc(db, "users", BRUNO), user("athlete", "bruno"));
    await setDoc(doc(db, "users", OUTSIDER), user("athlete", "outsider"));

    await setDoc(doc(db, "chats", `${ANA}_${COACH}`), {
      participantIds: [COACH, ANA],
      athleteId: ANA,
    });
    await setDoc(doc(db, "chats", CHAT, "messages", "m1"), {
      text: "Bom treino",
      senderId: COACH,
      read: false,
    });

    await setDoc(doc(db, "timeline_posts", "p1"), {
      authorId: BRUNO,
      authorName: "bruno",
      authorRole: "athlete",
      caption: "Original caption",
      likedBy: [],
      commentsCount: 1,
    });
    await setDoc(doc(db, "timeline_posts", "p1", "comments", "c1"), {
      authorId: BRUNO,
      authorName: "bruno",
      authorRole: "athlete",
      text: "Original comment",
      likedBy: [],
    });
    await setDoc(doc(db, "users", BRUNO, "timelineNotifications", "n1"), {
      postId: "p1",
      authorName: "coach",
      actorId: COACH,
      type: "like",
      read: false,
    });

    await setDoc(doc(db, "workoutAssignments", "a1"), {
      workoutId: "w1",
      athleteId: ANA,
      assignedBy: COACH,
      completedAt: null,
    });
  });
});

const as = (uid: string) => env.authenticatedContext(uid).firestore();
const visitor = () => env.unauthenticatedContext().firestore();

describe("keeps working (passes today, must stay green)", () => {
  it("a user reads their own users doc", async () => {
    await assertSucceeds(getDoc(doc(as(ANA), "users", ANA)));
  });

  it("the coach (admin) reads an athlete's users doc", async () => {
    await assertSucceeds(getDoc(doc(as(COACH), "users", ANA)));
  });

  it("a logged-in user likes someone else's post (only likedBy changes)", async () => {
    await assertSucceeds(updateDoc(doc(as(ANA), "timeline_posts", "p1"), { likedBy: arrayUnion(ANA) }));
  });

  it("a logged-in user likes someone else's comment (only likedBy changes)", async () => {
    await assertSucceeds(
      updateDoc(doc(as(ANA), "timeline_posts", "p1", "comments", "c1"), { likedBy: arrayUnion(ANA) }),
    );
  });

  it("a participant marks another participant's message as read", async () => {
    await assertSucceeds(updateDoc(doc(as(ANA), "chats", CHAT, "messages", "m1"), { read: true }));
  });

  it("a participant reacts to a message, changes and removes the reaction", async () => {
    const m1 = doc(as(ANA), "chats", CHAT, "messages", "m1");
    await assertSucceeds(updateDoc(m1, { [`reactions.${ANA}`]: "👍" }));
    await assertSucceeds(updateDoc(m1, { [`reactions.${ANA}`]: "❤️" }));
    await assertSucceeds(updateDoc(m1, { [`reactions.${ANA}`]: deleteField() }));
  });

  it("a participant cannot react as someone else, nor write a text as a reaction", async () => {
    const m1 = doc(as(ANA), "chats", CHAT, "messages", "m1");
    await assertFails(updateDoc(m1, { [`reactions.${COACH}`]: "👍" }));
    await assertFails(updateDoc(m1, { [`reactions.${ANA}`]: "a text that is not an emoji" }));
    await assertFails(updateDoc(m1, { [`reactions.${ANA}`]: "👍", text: "hacked" }));
    await assertFails(updateDoc(doc(as(BRUNO), "chats", CHAT, "messages", "m1"), { [`reactions.${BRUNO}`]: "👍" }));
  });

  it("an athlete records completion on their own assignment", async () => {
    await assertSucceeds(
      updateDoc(doc(as(ANA), "workoutAssignments", "a1"), {
        completedAt: serverTimestamp(),
        completionPercentage: 100,
        rpe: 7,
        athleteNotes: "ok",
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it("an athlete reads their own chat; an outsider cannot", async () => {
    await assertSucceeds(getDoc(doc(as(ANA), "chats", CHAT)));
    await assertFails(getDoc(doc(as(OUTSIDER), "chats", CHAT)));
  });

  it("an athlete checks and starts a new chat with a coach", async () => {
    const chat = doc(as(BRUNO), "chats", `${BRUNO}_${COACH}`);
    await assertSucceeds(getDoc(chat));
    await assertSucceeds(setDoc(chat, { participantIds: [COACH, BRUNO], athleteId: BRUNO, unreadCount: {} }));
  });

  it("nobody but the coach creates accounts, and the removed teams collections are closed", async () => {
    await assertFails(setDoc(doc(as("newbie"), "users", "newbie"), { email: "newbie@ez.test", displayName: "newbie", role: "athlete" }));
    await assertSucceeds(setDoc(doc(as(COACH), "users", "newbie"), { email: "newbie@ez.test", displayName: "newbie", role: "athlete" }));
    await assertFails(getDocs(collection(visitor(), "teams")));
    await assertFails(getDoc(doc(as(COACH), "teamInvites", "x")));
  });

  it("another user cannot write my fcmTokens", async () => {
    await assertFails(setDoc(doc(as(BRUNO), "users", ANA, "fcmTokens", "tok"), { token: "tok" }));
  });

  // useEventChatReminders: the athlete's app posts race reminders as the coach
  const reminder = (extra: Record<string, unknown> = {}) => ({
    text: "📍 3 days until City Triathlon.",
    senderId: COACH,
    senderName: "coach",
    read: false,
    kind: "event_reminder",
    eventId: "ev-ana",
    createdAt: serverTimestamp(),
    ...extra,
  });
  const seedEvents = () =>
    env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "athleteEvents", "ev-ana"), { athleteId: ANA, title: "City Triathlon" });
      await setDoc(doc(ctx.firestore(), "athleteEvents", "ev-bruno"), { athleteId: BRUNO, title: "Other race" });
    });
  const dm = () => collection(as(ANA), "chats", `${ANA}_${COACH}`, "messages");

  it("an athlete posts a race reminder as the coach in their own 1:1 chat", async () => {
    await seedEvents();
    await assertSucceeds(setDoc(doc(dm(), "r1"), reminder()));
    await assertSucceeds(setDoc(doc(dm(), "r1b"), reminder({ text: "🏁 Today's the day! City Triathlon — good luck!" })));
  });

  it("an athlete cannot post as the coach without the reminder marker", async () => {
    await seedEvents();
    await assertFails(
      setDoc(doc(dm(), "r2"), { text: "fake", senderId: COACH, read: false, createdAt: serverTimestamp() }),
    );
  });

  it("a coach-signed reminder must keep the reminder format and point at the athlete's own event", async () => {
    await seedEvents();
    await assertFails(setDoc(doc(dm(), "r4"), reminder({ text: "Pay your plan at example.test" })));
    await assertFails(setDoc(doc(dm(), "r5"), reminder({ eventId: "ev-bruno" })));
    await assertFails(setDoc(doc(dm(), "r6"), reminder({ eventId: "missing" })));
    await assertFails(setDoc(doc(dm(), "r7"), reminder({ text: "📍 " + "x".repeat(260) })));
    await assertFails(setDoc(doc(dm(), "r8"), reminder({ link: "https://example.test" })));
    const { eventId: _omit, ...withoutEvent } = reminder();
    await assertFails(setDoc(doc(dm(), "r9"), withoutEvent));
  });
});

describe("security holes (FAIL today on purpose; green once firestore.rules is fixed)", () => {
  // Risk 1 — CRITICAL: privilege escalation
  it("[risk 1] a user cannot create their own users doc with role admin", async () => {
    await assertFails(
      setDoc(doc(as("attacker"), "users", "attacker"), {
        email: "attacker@ez.test",
        displayName: "attacker",
        role: "admin",
      }),
    );
  });

  it("[risk 1] a user cannot create their own users doc with role editor", async () => {
    await assertFails(
      setDoc(doc(as("attacker"), "users", "attacker"), {
        email: "attacker@ez.test",
        displayName: "attacker",
        role: "editor",
      }),
    );
  });

  // Risk 2 — HIGH: data leaks
  // PENDING (skip) until the user approves the data-model proposal
  // (OpenBot/Shared/ez-project/notes/backend-data-model-proposal.md):
  // - users: feed/chat/mentions read other users' docs; needs a public profile split (b).
  it.skip("[risk 2] an athlete cannot read another athlete's users doc", async () => {
    await assertFails(getDoc(doc(as(ANA), "users", BRUNO)));
  });

  it.skip("[risk 2] an athlete cannot list all users", async () => {
    await assertFails(getDocs(collection(as(ANA), "users")));
  });

  it("[risk 2] an outsider cannot add themselves to a chat, nor a participant add others", async () => {
    await assertFails(
      updateDoc(doc(as(OUTSIDER), "chats", CHAT), { participantIds: arrayUnion(OUTSIDER) }),
    );
    await assertFails(updateDoc(doc(as(ANA), "chats", CHAT), { participantIds: arrayUnion(OUTSIDER) }));
  });

  // Risk 3 — HIGH: writes without ownership
  it("[risk 3] a user cannot edit the caption of someone else's post", async () => {
    await assertFails(updateDoc(doc(as(ANA), "timeline_posts", "p1"), { caption: "hacked" }));
  });

  it("[risk 3] a user cannot add someone else's uid to likedBy", async () => {
    await assertFails(updateDoc(doc(as(ANA), "timeline_posts", "p1"), { likedBy: arrayUnion(COACH) }));
  });

  it("[risk 3] a user cannot edit the text of someone else's comment", async () => {
    await assertFails(
      updateDoc(doc(as(ANA), "timeline_posts", "p1", "comments", "c1"), { text: "hacked" }),
    );
  });

  it("[risk 3] a user cannot create a notification for another user posing as someone else", async () => {
    await assertFails(
      setDoc(doc(as(ANA), "users", BRUNO, "timelineNotifications", "fake"), {
        postId: "p1",
        authorName: "coach",
        actorId: COACH, // not the caller
        type: "comment",
        read: false,
      }),
    );
  });

  it("[risk 3] a user cannot delete another user's notification", async () => {
    await assertFails(deleteDoc(doc(as(ANA), "users", BRUNO, "timelineNotifications", "n1")));
  });

  it("[risk 3] a chat participant cannot edit another participant's message", async () => {
    await assertFails(
      updateDoc(doc(as(ANA), "chats", CHAT, "messages", "m1"), { text: "hacked" }),
    );
  });

  it("[risk 3] a chat participant cannot delete another participant's message", async () => {
    await assertFails(deleteDoc(doc(as(ANA), "chats", CHAT, "messages", "m1")));
  });

  it("[risk 3] an athlete cannot change athleteId on their own assignment", async () => {
    await assertFails(updateDoc(doc(as(ANA), "workoutAssignments", "a1"), { athleteId: BRUNO }));
  });

  // Risk 6 — push: token registration is denied today
  it("[risk 6] a user can save their own FCM token in users/{uid}/fcmTokens", async () => {
    await assertSucceeds(
      setDoc(doc(as(ANA), "users", ANA, "fcmTokens", "tok-ana"), {
        token: "tok-ana",
        updatedAt: new Date(),
        platform: "test",
      }),
    );
  });
});

describe("athlete records (private notes, shared pain history)", () => {
  const record = (uid: string) => doc(env.authenticatedContext(uid).firestore(), "athleteRecords", ANA);
  const note = (uid: string) => doc(record(uid), "notes", "n1");
  const pain = (uid: string, id = "p1") => doc(record(uid), "painEntries", id);
  const entry = (createdBy: string) => ({
    date: new Date(), location: "knee", intensity: 3, details: "", createdBy, createdAt: serverTimestamp(),
  });

  it("lets the coach write and read notes and pain entries", async () => {
    await assertSucceeds(setDoc(record(COACH), { notes: "x" }));
    await assertSucceeds(getDoc(record(COACH)));
    await assertSucceeds(setDoc(note(COACH), { text: "x" }));
    await assertSucceeds(getDoc(note(COACH)));
    await assertSucceeds(setDoc(pain(COACH), entry(COACH)));
    await assertSucceeds(getDoc(pain(COACH)));
    await assertSucceeds(deleteDoc(pain(COACH)));
  });

  it("hides the notes from the athlete and other users", async () => {
    for (const uid of [ANA, BRUNO]) {
      await assertFails(getDoc(record(uid)));
      await assertFails(setDoc(record(uid), { notes: "x" }));
      await assertFails(getDoc(note(uid)));
      await assertFails(setDoc(note(uid), { text: "x" }));
      await assertFails(getDocs(collection(record(uid), "notes")));
    }
  });

  it("lets the coach write the zones and only that athlete read them", async () => {
    const zones = (uid: string) => doc(record(uid), "zones", "main");
    await assertSucceeds(setDoc(zones(COACH), { hr: { base: 190 } }));
    await assertSucceeds(getDoc(zones(ANA)));
    await assertFails(setDoc(zones(ANA), { hr: { base: 200 } }));
    await assertFails(deleteDoc(zones(ANA)));
    await assertFails(getDoc(zones(BRUNO)));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "athleteRecords", ANA, "zones", "main")));
    await assertSucceeds(deleteDoc(zones(COACH)));
  });

  it("lets the athlete read the pain history, add to it and delete only their own entries", async () => {
    await assertSucceeds(setDoc(pain(COACH, "byCoach"), entry(COACH)));
    await assertSucceeds(setDoc(pain(ANA, "byAna"), entry(ANA)));
    await assertSucceeds(getDocs(collection(record(ANA), "painEntries")));
    await assertFails(updateDoc(pain(ANA, "byCoach"), { intensity: 0 }));
    await assertFails(deleteDoc(pain(ANA, "byCoach")));
    await assertSucceeds(deleteDoc(pain(ANA, "byAna")));
  });

  it("rejects entries posing as the coach or out of bounds", async () => {
    await assertFails(setDoc(pain(ANA), entry(COACH)));
    await assertFails(setDoc(pain(ANA), { ...entry(ANA), intensity: 11 }));
    await assertFails(setDoc(pain(ANA), { ...entry(ANA), location: "" }));
    await assertFails(setDoc(pain(ANA), { ...entry(ANA), extra: true }));
  });

  it("hides the pain history from other athletes", async () => {
    await assertSucceeds(setDoc(pain(COACH), entry(COACH)));
    await assertFails(getDoc(pain(BRUNO)));
    await assertFails(setDoc(pain(BRUNO, "p2"), entry(BRUNO)));
    await assertFails(deleteDoc(pain(BRUNO)));
  });
});
