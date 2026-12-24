#!/usr/bin/env node
/**
 * Backfill for the data-model change "public profiles".
 * See scripts/migrations/README.md before running it against a real project.
 *
 * Steps:
 *   --profiles      publicProfiles/{uid} = { displayName, photoURL, role } mirrored from users/{uid}
 *   --blog-authors  (optional, separate) posts whose authorName is an e-mail get the
 *                   author's public name (publicProfiles, else users)
 * With no step flag: --profiles.
 *
 * DRY RUN BY DEFAULT: reads and reports what it would change. Writes only with --apply.
 * Idempotent: documents already in the desired state are left untouched.
 * Output has counts and document ids only: no e-mails, or names of athletes.
 */
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const PROJECT_ID = option("project");
const APPLY = flag("apply");
const explicitSteps = ["profiles", "blog-authors"].filter(flag);
const STEPS = explicitSteps.length ? explicitSteps : ["profiles"];
const EMULATOR = process.env.FIRESTORE_EMULATOR_HOST;

const known = new Set(["--project", PROJECT_ID, "--apply", "--profiles", "--blog-authors"]);
const unknown = args.filter((a) => !known.has(a));
if (!PROJECT_ID || unknown.length) {
  console.error(
    "Usage: node scripts/migrations/backfill-public-data.mjs --project <projectId> [--profiles] [--blog-authors] [--apply]" +
      (unknown.length ? `\nUnknown argument(s): ${unknown.join(" ")}` : "")
  );
  process.exit(2);
}

initializeApp(EMULATOR ? { projectId: PROJECT_ID } : { projectId: PROJECT_ID, credential: applicationDefault() });
const db = getFirestore();

console.log(`Target: ${EMULATOR ? `emulator ${EMULATOR}` : "REAL PROJECT"} · project ${PROJECT_ID}`);
console.log(`Mode:   ${APPLY ? "APPLY (writes)" : "dry run (no writes; add --apply to write)"}`);
console.log(`Steps:  ${STEPS.join(", ")}\n`);

const writer = APPLY ? db.bulkWriter() : null;
const write = (ref, data, merge) => {
  if (writer) writer.set(ref, data, { merge });
};
const same = (a, b) => (a ?? null) === (b ?? null);
let problems = 0;

// ─── publicProfiles ───────────────────────────────────────────────────────────
async function backfillProfiles() {
  const [users, profiles] = await Promise.all([
    db.collection("users").get(),
    db.collection("publicProfiles").get(),
  ]);
  const existing = new Map(profiles.docs.map((d) => [d.id, d.data()]));
  const c = { create: 0, update: 0, ok: 0, orphan: 0 };

  for (const u of users.docs) {
    const data = u.data();
    const desired = {
      displayName: data.displayName ?? null,
      photoURL: data.photoURL ?? null,
      role: data.role ?? null,
    };
    const current = existing.get(u.id);
    if (current && Object.keys(desired).every((k) => same(current[k], desired[k]))) {
      c.ok++;
      continue;
    }
    current ? c.update++ : c.create++;
    write(db.doc(`publicProfiles/${u.id}`), { ...desired, updatedAt: FieldValue.serverTimestamp() }, true);
  }
  const userIds = new Set(users.docs.map((d) => d.id));
  c.orphan = profiles.docs.filter((d) => !userIds.has(d.id)).length;

  console.log(`publicProfiles  users: ${users.size}`);
  console.log(`  create ${c.create} · update ${c.update} · already in sync ${c.ok}`);
  if (c.orphan) console.log(`  note: ${c.orphan} profile(s) without a users doc (left as is)`);
}

// ─── blog authors (optional) ──────────────────────────────────────────────────
async function fixBlogAuthors() {
  const posts = await db.collection("posts").get();
  const c = { fix: 0, noName: 0 };
  const nameCache = new Map();
  const publicNameOf = async (uid) => {
    if (!uid) return null;
    if (nameCache.has(uid)) return nameCache.get(uid);
    const prof = await db.doc(`publicProfiles/${uid}`).get();
    let name = prof.exists ? prof.data().displayName : null;
    if (!name) {
      const user = await db.doc(`users/${uid}`).get();
      name = user.exists ? user.data().displayName : null;
    }
    const clean = typeof name === "string" && name.trim() && !name.includes("@") ? name.trim() : null;
    nameCache.set(uid, clean);
    return clean;
  };

  const withEmail = posts.docs.filter((p) => String(p.data().authorName ?? "").includes("@"));
  for (const p of withEmail) {
    const name = await publicNameOf(p.data().authorId);
    if (!name) {
      c.noName++;
      problems++;
      console.log(`  posts/${p.id}: skip (author has no public name)`);
      continue;
    }
    c.fix++;
    // The e-mail itself is never printed
    console.log(`  posts/${p.id}: e-mail → ${name}`);
    write(p.ref, { authorName: name }, true);
  }

  console.log(`blog authors    posts: ${posts.size} · with e-mail: ${withEmail.length}`);
  console.log(`  fix ${c.fix}` + (c.noName ? ` · no public name ${c.noName}` : ""));
}

// Profiles first: the blog step reads them.
if (STEPS.includes("profiles")) await backfillProfiles();
if (STEPS.includes("blog-authors")) {
  if (APPLY && STEPS.includes("profiles")) await writer.flush();
  await fixBlogAuthors();
}

if (writer) await writer.close();
console.log(`\n${APPLY ? "Done: changes written." : "Dry run: nothing written."}` +
  (problems ? ` ${problems} item(s) need attention (see above).` : ""));
process.exit(problems ? 1 : 0);
