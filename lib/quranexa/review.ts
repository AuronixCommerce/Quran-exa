import "server-only";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { auditApp, chatAdminDatabase } from "./firebase-admin";
import { open, seal } from "./admin";

const stage =
  process.env.VERCEL_ENV === "production" ? "production" : "development";
const root = "exaReview/" + stage;
export type Queue = "feedback" | "corrections";
type Row = {
  id: string;
  created: number;
  status: string;
  owner: string;
  data: Record<string, unknown>;
  reviewedBy?: string;
  reviewedAt?: number;
  note?: string;
};
function ref(kind: Queue) {
  return chatAdminDatabase().ref(root + "/" + kind);
}
const purpose = (kind: Queue, id: string) => root + "/" + kind + "/" + id;
export async function addRecord(
  kind: Queue,
  owner: string,
  data: Record<string, unknown>,
) {
  const doc = ref(kind).push();
  const id = doc.key!;
  const row: Row = {
    id,
    owner,
    created: Date.now(),
    status: kind === "feedback" ? "new" : "pending",
    data,
  };
  await doc.set(seal(purpose(kind, id), row));
  return id;
}
export async function records(kind: Queue, before?: string) {
  const query = ref(kind).orderByKey();
  const snap = await (before ? query.endBefore(before) : query)
    .limitToLast(31)
    .get();
  const list: Row[] = [];
  snap.forEach((item) => {
    list.push(open<Row>(purpose(kind, item.key!), item.val()));
  });
  list.reverse();
  return {
    items: list.slice(0, 30),
    cursor: list.length > 30 ? list[29].id : null,
  };
}
export async function decide(
  kind: Queue,
  id: string,
  uid: string,
  status: string,
  note: string,
) {
  const doc = ref(kind).child(id);
  if (!(await doc.get()).exists()) return false;
  let updated = false;
  const result = await doc.transaction((value) => {
    updated = false;
    if (value === null) return null;
    const row = open<Row>(purpose(kind, id), value);
    if (
      kind === "corrections" &&
      (row.owner === uid ||
        row.status !== "pending" ||
        !["reviewed", "rejected"].includes(status))
    )
      return;
    if (
      kind === "feedback" &&
      (!["new", "investigating", "resolved"].includes(status) ||
        row.status === status)
    )
      return;
    updated = true;
    return seal(purpose(kind, id), {
      ...row,
      reviewedBy: uid,
      reviewedAt: Date.now(),
      status,
      note,
    });
  });
  return result.committed && updated;
}
function log() {
  return getFirestore(auditApp()).collection("exaAudit_" + stage);
}
type EventRecord = { actor: string; action: string; item: string; at: number };
export async function audit(actor: string, action: string, item: string) {
  const event = { actor, action, item, at: Date.now() };
  const doc = chatAdminDatabase()
    .ref(root + "/events")
    .push();
  const id = doc.key!;
  const primary = doc.set(seal(root + "/events/" + id, event)).then(
    () => true,
    () => false,
  );
  const mirror = process.env.FIREBASE_AUDIT_CLIENT_EMAIL
    ? Promise.resolve()
        .then(() =>
          log()
            .doc(id)
            .set({ ...event, at: FieldValue.serverTimestamp() }),
        )
        .then(
          () => true,
          () => false,
        )
    : Promise.resolve(false);
  const [saved, copied] = await Promise.all([primary, mirror]);
  return saved || copied;
}
async function directory<T>(collection: "events" | "readers", cursor?: string) {
  const path = root + "/" + collection;
  const query = chatAdminDatabase().ref(path).orderByKey();
  const snap = await (cursor ? query.endBefore(cursor) : query)
    .limitToLast(31)
    .get();
  const rows: (T & { id: string })[] = [];
  snap.forEach((child) => {
    const id = child.key!;
    rows.push({ ...open<T>(path + "/" + id, child.val()), id });
  });
  rows.reverse();
  return {
    items: rows.slice(0, 30),
    cursor: rows.length > 30 ? rows[29].id : null,
  };
}
export async function events() {
  const live = await directory<EventRecord>("events").catch(() => null);
  const snapshot = !process.env.FIREBASE_AUDIT_CLIENT_EMAIL
    ? null
    : await Promise.resolve()
        .then(() => log().orderBy("at", "desc").limit(30).get())
        .catch(() => null);
  if (!live && !snapshot) throw Error("No activity store available");
  const map = new Map<string, EventRecord & { id: string }>();
  for (const doc of snapshot?.docs || []) {
    const d = doc.data();
    map.set(doc.id, {
      id: doc.id,
      actor: d.actor,
      item: d.item,
      action: d.action,
      at: d.at?.toMillis() || 0,
    });
  }
  for (const event of live?.items || []) map.set(event.id, event);
  return {
    items: Array.from(map.values())
      .sort((a, b) => b.at - a.at)
      .slice(0, 30),
    mirror: !!snapshot,
  };
}
type Reader = {
  id: string;
  name: string;
  email: string;
  verified: boolean;
  created: number | null;
  last: number | null;
};
export async function rememberReader(reader: Reader) {
  const path = root + "/readers/" + reader.id;
  const doc = chatAdminDatabase().ref(path);
  const previous = (await doc.get()).val();
  if (
    previous &&
    JSON.stringify(open<Reader>(path, previous)) === JSON.stringify(reader)
  )
    return;
  await doc.set(seal(path, reader));
}
export function readerDirectory(cursor?: string) {
  return directory<Reader>("readers", cursor);
}
