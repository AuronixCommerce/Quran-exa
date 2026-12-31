import "server-only";

import { App, cert, getApps, initializeApp } from "firebase-admin/app";

import { getDatabase } from "firebase-admin/database";

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
}

function privateKey(name: string) {
  return required(name).replace(/\\n/g, "\n");
}

function namedApp(
  name: string,
  projectId: string,
  clientEmail: string,
  key: string,
  databaseURL?: string,
): App {
  const existing = getApps().find((app) => app.name === name);
  if (existing) return existing;
  return initializeApp(
    {
      projectId,
      credential: cert({ projectId, clientEmail, privateKey: key }),
      ...(databaseURL ? { databaseURL } : {}),
    },
    name,
  );
}

export function authApp() {
  return namedApp(
    "quran-exa-auth-admin",
    required("FIREBASE_AUTH_PROJECT_ID"),
    required("FIREBASE_AUTH_CLIENT_EMAIL"),
    privateKey("FIREBASE_AUTH_PRIVATE_KEY"),
  );
}

function chatApp() {
  return namedApp(
    "quran-exa-chat-admin",
    required("FIREBASE_CHAT_PROJECT_ID"),
    required("FIREBASE_CHAT_CLIENT_EMAIL"),
    privateKey("FIREBASE_CHAT_PRIVATE_KEY"),
    required("FIREBASE_CHAT_DATABASE_URL"),
  );
}

// Keep the reader directory independent from the staff audit store. Never
// send a production reader credential to a newly provisioned Firebase project.
export function auditApp() {
  if (
    !process.env.FIREBASE_AUDIT_CLIENT_EMAIL?.trim() &&
    !process.env.FIREBASE_AUDIT_PRIVATE_KEY?.trim()
  )
    return authApp();
  const project = "quran-exa-auronix";
  const client = required("FIREBASE_AUDIT_CLIENT_EMAIL");
  if (!client.endsWith("@" + project + ".iam.gserviceaccount.com"))
    throw new Error("Invalid audit service account");
  return namedApp(
    "quran-exa-audit",
    project,
    client,
    privateKey("FIREBASE_AUDIT_PRIVATE_KEY"),
  );
}

export async function verifyFirebaseRequest(req: Request) {
  const header = req.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ")) throw new Error("UNAUTHORIZED");
  const token = header.slice(7).trim();
  if (!token) throw new Error("UNAUTHORIZED");
  // Google verifies the ID token before any claims are used. Check the
  // account's valid-since timestamp as well to enforce session revocation.
  const res = await fetch(
    "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" +
      encodeURIComponent(required("NEXT_PUBLIC_FIREBASE_API_KEY")),
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idToken: token }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8500),
    },
  );
  if (!res.ok) throw Error("UNAUTHORIZED");
  const u = (await res.json()).users?.[0];
  if (!u?.localId || u.disabled) throw Error("UNAUTHORIZED");
  const payload = JSON.parse(
    Buffer.from(token.split(".")[1], "base64url").toString("utf8"),
  );
  if (
    payload.sub !== u.localId ||
    payload.aud !== required("FIREBASE_AUTH_PROJECT_ID") ||
    !Number.isInteger(payload.auth_time) ||
    payload.auth_time < Number(u.validSince || 0)
  )
    throw Error("UNAUTHORIZED");
  return { uid: String(u.localId) };
}

export function chatAdminDatabase() {
  return getDatabase(chatApp());
}

type ReaderInfo = {
  localId: string;
  displayName?: string;
  email?: string;
  emailVerified?: boolean;
  disabled?: boolean;
  createdAt?: string;
  lastLoginAt?: string;
};
export async function listReaders(limit: number, cursor?: string) {
  const app = authApp();
  const token = await app.options.credential!.getAccessToken();
  const url = new URL(
    "https://identitytoolkit.googleapis.com/v1/projects/" +
      encodeURIComponent(required("FIREBASE_AUTH_PROJECT_ID")) +
      "/accounts:batchGet",
  );
  url.searchParams.set("maxResults", String(limit));
  if (cursor) url.searchParams.set("nextPageToken", cursor);
  url.searchParams.set(
    "fields",
    "nextPageToken,users(localId,displayName,email,emailVerified,disabled,createdAt,lastLoginAt)",
  );
  const response = await fetch(url, {
    cache: "no-store",
    redirect: "error",
    headers: { authorization: "Bearer " + token.access_token },
    signal: AbortSignal.timeout(8500),
  });
  if (!response.ok) throw Error("Cannot load readers");
  const result = (await response.json()) as {
    users?: ReaderInfo[];
    nextPageToken?: string;
  };
  return { users: result.users || [], pageToken: result.nextPageToken };
}
