import {
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  setDoc,
} from "firebase/firestore";
import { readerApp } from "./firebase";
import type { Saved } from "./types";

function shelf(uid: string) {
  return collection(getFirestore(readerApp), "readers", uid, "bookmarks");
}
export function watchBookmarks(
  uid: string,
  show: (rows: Saved[]) => void,
  fail: () => void,
) {
  return onSnapshot(
    shelf(uid),
    (snap) =>
      show(
        snap.docs
          .map((d) => d.data() as Saved)
          .filter(
            (row) =>
              row.kind === "bookmark" &&
              typeof row.value?.url === "string" &&
              row.value.url.startsWith("/") &&
              !row.value.url.startsWith("//") &&
              !row.value.url.includes(String.fromCharCode(92)) &&
              typeof row.value?.id === "string" &&
              typeof row.value?.title === "string",
          )
          .sort((a, b) => b.updatedAt - a.updatedAt),
      ),
    fail,
  );
}
export async function putBookmark(uid: string, row: Saved) {
  return setDoc(doc(shelf(uid), encodeURIComponent(row.id)), row);
}
export async function dropBookmark(uid: string, id: string) {
  return deleteDoc(doc(shelf(uid), encodeURIComponent(id)));
}
