/**
 * Rules for publicProfiles/{uid}. Fictional data only.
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
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

const PROJECT_ID = "demo-ez-rules";
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8081").split(":");

const COACH = "coach";
const COACH2 = "coach2";
const ANA = "ana";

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
    await setDoc(doc(db, "users", COACH), { displayName: "Coach Demo", email: "coach@ez.test", role: "admin" });
    await setDoc(doc(db, "users", COACH2), { displayName: "Coach Two", email: "coach2@ez.test", role: "admin" });
    await setDoc(doc(db, "users", ANA), { displayName: "Ana Demo", email: "ana@ez.test", role: "athlete" });
    await setDoc(doc(db, "publicProfiles", COACH), { displayName: "Coach Demo", photoURL: null, role: "admin" });
    await setDoc(doc(db, "publicProfiles", ANA), { displayName: "Ana Demo", photoURL: null, role: "athlete" });
  });
});

const as = (uid: string) => env.authenticatedContext(uid).firestore();
const visitor = () => env.unauthenticatedContext().firestore();

describe("publicProfiles", () => {
  it("a signed-in user reads someone else's public profile", async () => {
    await assertSucceeds(getDoc(doc(as(ANA), "publicProfiles", COACH)));
  });

  it("a visitor cannot read public profiles", async () => {
    await assertFails(getDoc(doc(visitor(), "publicProfiles", ANA)));
  });

  it("a user cannot claim another role in their public profile", async () => {
    await assertFails(
      setDoc(doc(as(ANA), "publicProfiles", ANA), { displayName: "Ana Demo", photoURL: null, role: "admin" }),
    );
  });

  it("a user cannot publish a name that differs from their users doc", async () => {
    await assertFails(
      setDoc(doc(as(ANA), "publicProfiles", ANA), { displayName: "Coach Demo", photoURL: null, role: "athlete" }),
    );
  });

  it("a user cannot put private fields in the public profile", async () => {
    await assertFails(
      setDoc(doc(as(ANA), "publicProfiles", ANA), {
        displayName: "Ana Demo", photoURL: null, role: "athlete", email: "ana@ez.test",
      }),
    );
  });

  it("a user changes their photo in users and publicProfiles in one batch", async () => {
    const db = as(ANA);
    const batch = writeBatch(db);
    batch.update(doc(db, "users", ANA), { photoURL: "https://example.test/ana.jpg" });
    batch.set(doc(db, "publicProfiles", ANA), {
      displayName: "Ana Demo", photoURL: "https://example.test/ana.jpg", role: "athlete", updatedAt: serverTimestamp(),
    });
    await assertSucceeds(batch.commit());
  });

  it("a user cannot write someone else's public profile", async () => {
    await assertFails(
      setDoc(doc(as(ANA), "publicProfiles", COACH), { displayName: "Coach Demo", photoURL: null, role: "admin" }),
    );
  });

  it("the admin writes and deletes any public profile", async () => {
    await assertSucceeds(
      setDoc(doc(as(COACH), "publicProfiles", ANA), { displayName: "Ana Renamed", photoURL: null, role: "athlete" }),
    );
    await assertSucceeds(deleteDoc(doc(as(COACH), "publicProfiles", ANA)));
  });

  it("an athlete cannot delete a public profile", async () => {
    await assertFails(deleteDoc(doc(as(ANA), "publicProfiles", ANA)));
  });
});
