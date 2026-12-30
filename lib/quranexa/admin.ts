import "server-only";
import { cookies } from "next/headers";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { get } from "node:https";

export const adminCookie = "exa_staff",
  pendingCookie = "exa_pending";
export const cookieOptions = {
  path: "/api/admin",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
};
type Ticket = { token: string; uid: string; expires: number };
export function configured() {
  return (
    !!process.env.COMMERCE_WEB_KEY &&
    /^[a-f0-9]{64}$/i.test(process.env.EXA_SESSION_KEY || "")
  );
}
function key() {
  const h = process.env.EXA_SESSION_KEY || "";
  if (!/^[a-f0-9]{64}$/i.test(h)) throw Error("Unavailable");
  return Buffer.from(h, "hex");
}
export function seal(purpose: string, value: unknown) {
  const nonce = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key(), nonce);
  cipher.setAAD(Buffer.from(purpose));
  return Buffer.concat([
    nonce,
    cipher.update(JSON.stringify(value)),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString("base64url");
}
export function open<T>(purpose: string, encoded: string): T {
  const buf = Buffer.from(encoded, "base64url");
  const d = createDecipheriv("aes-256-gcm", key(), buf.subarray(0, 12));
  d.setAAD(Buffer.from(purpose));
  d.setAuthTag(buf.subarray(-16));
  return JSON.parse(
    Buffer.concat([d.update(buf.subarray(12, -16)), d.final()]).toString(),
  );
}
export async function ticket(name: string) {
  try {
    const value = (await cookies()).get(name)?.value;
    if (!value || !configured()) return null;
    const data = open<Ticket>(name, value);
    return Number.isFinite(data.expires) &&
      data.expires > Date.now() &&
      data.token
      ? data
      : null;
  } catch {
    return null;
  }
}
export async function firebaseLogin(
  path: "signInWithPassword" | "lookup",
  data: object,
) {
  if (!configured()) throw Error("Unavailable");
  const r = await fetch(
    "https://identitytoolkit.googleapis.com/v1/accounts:" +
      path +
      "?key=" +
      encodeURIComponent(process.env.COMMERCE_WEB_KEY!),
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8500),
    },
  );
  if (!r.ok) throw Error("Unauthorized");
  return r.json();
}
function profile(uid: string, field: string, token: string) {
  // Read only the role and account state using the signed-in user's permissions.
  return new Promise<unknown>((resolve, reject) => {
    const url = new URL(
      "https://erprise-app-default-rtdb.firebaseio.com/users/" +
        uid +
        "/" +
        field +
        ".json",
    );
    url.searchParams.set("auth", token);
    const r = get(url, { signal: AbortSignal.timeout(7500) }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        reject(Error("Denied"));
        return;
      }
      let s = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        s += chunk;
        if (s.length > 1024) res.destroy(Error("Invalid"));
      });
      res.on("error", reject);
      res.on("end", () => {
        try {
          resolve(JSON.parse(s));
        } catch {
          reject(Error("Invalid"));
        }
      });
    });
    r.on("error", reject);
  });
}
export async function checkAdmin(token: string, uid: string) {
  if (!/^[\w-]{1,128}$/.test(uid)) return false;
  const user = (await firebaseLogin("lookup", { idToken: token })).users?.[0];
  if (!user || user.disabled || user.localId !== uid) return false;
  const [role, status, banned, until, deleted] = await Promise.all(
    ["role", "status", "banned", "bannedUntil", "deletedAt"].map((name) =>
      profile(uid, name, token),
    ),
  );
  return (
    role === "admin" &&
    !deleted &&
    (!banned || (Number(until) > 0 && Number(until) <= Date.now())) &&
    (status === null ||
      ["active", "approved", "enabled"].includes(String(status)))
  );
}
export async function adminIdentity() {
  try {
    const t = await ticket(adminCookie);
    if (t && (await checkAdmin(t.token, t.uid))) return t.uid;
  } catch {}
  return null;
}
export async function commerce(
  op: "session/status" | "mfa/request" | "mfa/verify",
  token: string,
  code?: string,
) {
  const status = op === "session/status";
  const res = await fetch("https://www.auronixcommerce.com/api/admin/" + op, {
    method: status ? "GET" : "POST",
    cache: "no-store",
    redirect: "error",
    headers: {
      authorization: "Bearer " + token,
      "content-type": "application/json",
    },
    body: status ? undefined : JSON.stringify({ device: "Quran -EXA", code }),
    signal: AbortSignal.timeout(13000),
  });
  if (!res.ok) throw Error("Unauthorized");
  const value = await res.json();
  if (value.success !== true) throw Error("Unauthorized");
  return value;
}
