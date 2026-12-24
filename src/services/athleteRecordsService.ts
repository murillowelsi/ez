import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { syncWatch } from "./watchService";
import { ZONE_KINDS, type AthleteZones, type ZoneKind, type ZoneSetting } from "@/utils/zones";

// Kept apart from users/{uid}, which every signed-in user can read.
const RECORDS_COLLECTION = "athleteRecords";

export interface PainEntry {
  id: string;
  date: Date;
  location: string;
  intensity: number;
  details: string;
  /** uid of whoever logged it: the athlete or a coach */
  createdBy: string;
}

export type NoteColor = "plain" | "yellow" | "green" | "blue" | "pink";

export interface AthleteNote {
  id: string;
  text: string;
  color: NoteColor;
  createdAt: Date | null;
}

type NoteInput = Pick<AthleteNote, "text" | "color">;

const recordRef = (athleteId: string) => doc(db, RECORDS_COLLECTION, athleteId);
const painRef = (athleteId: string) => collection(db, RECORDS_COLLECTION, athleteId, "painEntries");
const notesRef = (athleteId: string) => collection(db, RECORDS_COLLECTION, athleteId, "notes");

// One document, readable by that athlete
const zonesRef = (athleteId: string) => doc(db, RECORDS_COLLECTION, athleteId, "zones", "main");

// The first version kept one long text on the record itself; it shows as one more note
const LEGACY_NOTE_ID = "legacy";

export const subscribeToAthleteNotes = (
  athleteId: string,
  onData: (notes: AthleteNote[]) => void,
  onError: (error: Error) => void
) => {
  let legacy: AthleteNote[] | null = null;
  let notes: AthleteNote[] | null = null;
  const emit = () => legacy && notes && onData([...notes, ...legacy]);

  const unsubRecord = onSnapshot(
    recordRef(athleteId),
    (snap) => {
      const data = snap.data();
      legacy = data?.notes
        ? [{ id: LEGACY_NOTE_ID, text: data.notes, color: data.color ?? "plain", createdAt: (data.updatedAt as Timestamp | null)?.toDate() ?? null }]
        : [];
      emit();
    },
    onError
  );
  const unsubNotes = onSnapshot(
    query(notesRef(athleteId), orderBy("createdAt", "desc")),
    (snap) => {
      notes = snap.docs.map((d) => {
        const data = d.data({ serverTimestamps: "estimate" });
        return { id: d.id, text: data.text, color: data.color ?? "plain", createdAt: (data.createdAt as Timestamp | null)?.toDate() ?? null };
      });
      emit();
    },
    onError
  );
  return () => {
    unsubRecord();
    unsubNotes();
  };
};

export const addAthleteNote = (athleteId: string, note: NoteInput, createdBy: string) =>
  addDoc(notesRef(athleteId), { ...note, createdBy, createdAt: serverTimestamp() });

export const updateAthleteNote = (athleteId: string, noteId: string, note: NoteInput, updatedBy: string) =>
  noteId === LEGACY_NOTE_ID
    ? setDoc(recordRef(athleteId), { notes: note.text, color: note.color, updatedBy, updatedAt: serverTimestamp() }, { merge: true })
    : updateDoc(doc(notesRef(athleteId), noteId), { ...note, updatedBy, updatedAt: serverTimestamp() });

export const deleteAthleteNote = (athleteId: string, noteId: string) =>
  noteId === LEGACY_NOTE_ID
    ? updateDoc(recordRef(athleteId), { notes: deleteField(), color: deleteField() })
    : deleteDoc(doc(notesRef(athleteId), noteId));

export const subscribeToPainEntries = (
  athleteId: string,
  onData: (entries: PainEntry[]) => void,
  onError: (error: Error) => void
) =>
  onSnapshot(
    query(painRef(athleteId), orderBy("date", "desc")),
    (snap) =>
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          date: (d.data().date as Timestamp).toDate(),
          location: d.data().location,
          intensity: d.data().intensity,
          details: d.data().details ?? "",
          createdBy: d.data().createdBy ?? "",
        }))
      ),
    onError
  );

export const addPainEntry = (athleteId: string, entry: Omit<PainEntry, "id" | "createdBy">, createdBy: string) =>
  addDoc(painRef(athleteId), {
    ...entry,
    date: Timestamp.fromDate(entry.date),
    createdBy,
    createdAt: serverTimestamp(),
  });

export const deletePainEntry = (athleteId: string, entryId: string) =>
  deleteDoc(doc(db, RECORDS_COLLECTION, athleteId, "painEntries", entryId));

export const subscribeToAthleteZones = (
  athleteId: string,
  onData: (zones: AthleteZones) => void,
  onError: (error: Error) => void
) =>
  onSnapshot(
    zonesRef(athleteId),
    (snap) => {
      const data = snap.data() ?? {};
      onData(Object.fromEntries(ZONE_KINDS.filter((kind) => data[kind]).map((kind) => [kind, data[kind]])));
    },
    onError
  );

/** Replaces one kind of zones and leaves the others alone */
export const saveAthleteZone = async (athleteId: string, kind: ZoneKind, setting: ZoneSetting, updatedBy: string) => {
  await setDoc(
    zonesRef(athleteId),
    { [kind]: setting, updatedBy, updatedAt: serverTimestamp() },
    { mergeFields: [kind, "updatedBy", "updatedAt"] }
  );
  // The targets on the watch are the athlete's own numbers
  syncWatch([athleteId]);
};

export const deleteAthleteRecord = async (athleteId: string): Promise<void> => {
  const [entries, notes] = await Promise.all([getDocs(painRef(athleteId)), getDocs(notesRef(athleteId))]);
  await Promise.all([...entries.docs, ...notes.docs].map((d) => deleteDoc(d.ref)));
  await deleteDoc(zonesRef(athleteId));
  await deleteDoc(recordRef(athleteId));
};
