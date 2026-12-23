import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from "firebase/firestore";
import { db } from "../lib/firebase";

// Kept apart from users/{uid}, which every signed-in user can read.
const RECORDS_COLLECTION = "athleteRecords";

export interface PainEntry {
  id: string;
  date: Date;
  location: string;
  intensity: number;
  details: string;
}

const recordRef = (athleteId: string) => doc(db, RECORDS_COLLECTION, athleteId);
const painRef = (athleteId: string) => collection(db, RECORDS_COLLECTION, athleteId, "painEntries");

export const subscribeToAthleteNotes = (
  athleteId: string,
  onData: (notes: string) => void,
  onError: (error: Error) => void
) =>
  onSnapshot(
    recordRef(athleteId),
    (snap) => onData((snap.data()?.notes as string | undefined) ?? ""),
    onError
  );

export const saveAthleteNotes = (athleteId: string, notes: string, updatedBy: string) =>
  setDoc(recordRef(athleteId), { notes, updatedBy, updatedAt: serverTimestamp() }, { merge: true });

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
        }))
      ),
    onError
  );

export const addPainEntry = (athleteId: string, entry: Omit<PainEntry, "id">, createdBy: string) =>
  addDoc(painRef(athleteId), {
    ...entry,
    date: Timestamp.fromDate(entry.date),
    createdBy,
    createdAt: serverTimestamp(),
  });

export const deletePainEntry = (athleteId: string, entryId: string) =>
  deleteDoc(doc(db, RECORDS_COLLECTION, athleteId, "painEntries", entryId));

export const deleteAthleteRecord = async (athleteId: string): Promise<void> => {
  const entries = await getDocs(painRef(athleteId));
  await Promise.all(entries.docs.map((d) => deleteDoc(d.ref)));
  await deleteDoc(recordRef(athleteId));
};
