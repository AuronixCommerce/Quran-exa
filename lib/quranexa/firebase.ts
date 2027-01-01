"use client";

import { getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import type { User } from "firebase/auth";
import { getDatabase } from "firebase/database";

const config = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyANKvF8gbGsuYfkLXaNFhuPlkkM59kKxCc",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "quranexaauthpfp.firebaseapp.com",
  databaseURL:
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
    "https://quranexaauthpfp-default-rtdb.firebaseio.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "quranexaauthpfp",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "quranexaauthpfp.firebasestorage.app",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "928239595080",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:928239595080:web:56b44960f831518a45327d",
};

export const firebaseReady = true;
export const firebaseApp =
  getApps().find((app) => app.name === "[DEFAULT]") ?? initializeApp(config);
export const earlierAuth = getAuth(firebaseApp);
const readerKey = process.env.NEXT_PUBLIC_EXA_READER_KEY;
export const hasReaderProject = !!readerKey;
export const readerApp = readerKey
  ? (getApps().find((app) => app.name === "exa-readers") ??
    initializeApp(
      {
        apiKey: readerKey,
        projectId: "quran-exa-auronix",
        // Only the dedicated production host uses its same-origin auth proxy.
        // Keep the default Firebase helper on the older host and local previews.
        authDomain:
          typeof window !== "undefined" &&
          window.location.protocol === "https:" &&
          window.location.hostname === "quran-exa.auronixcommerce.com"
            ? "quran-exa.auronixcommerce.com"
            : "quran-exa-auronix.firebaseapp.com",
        appId: "1:883808906685:web:aa0f54de823d498406f6d4",
        databaseURL: "https://quran-exa-auronix-default-rtdb.firebaseio.com",
        storageBucket: "quran-exa-auronix.firebasestorage.app",
        messagingSenderId: "883808906685",
      },
      "exa-readers",
    ))
  : firebaseApp;
export const auth = getAuth(readerApp);
export const readerAuths = hasReaderProject ? [auth, earlierAuth] : [auth];
export function isReader(user: User) {
  return hasReaderProject && user === auth.currentUser;
}
export function databaseFor(user: User) {
  if (isReader(user)) return getDatabase(readerApp);
  if (user === earlierAuth.currentUser) return getDatabase(firebaseApp);
  throw Error("Reader session changed");
}
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
