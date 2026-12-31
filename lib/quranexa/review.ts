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
export async function audit(actor: string, action: string, item: string) {
  try {
    await log().add({ actor, action, item, at: FieldValue.serverTimestamp() });
    return true;
  } catch {
    return false;
  }
}
export async function events() {
  const snap = await log().orderBy("at", "desc").limit(30).get();
  return snap.docs.map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      action: d.action,
      item: d.item,
      actor: d.actor,
      at: d.at?.toMillis(),
    };
  });
}
