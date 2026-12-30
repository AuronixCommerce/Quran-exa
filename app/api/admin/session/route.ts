import { NextResponse } from "next/server";
import { z } from "zod";
import { sameOrigin } from "@/lib/quranexa/server";
import {
  adminCookie,
  pendingCookie,
  ticket,
  seal,
  configured,
  cookieOptions,
  checkAdmin,
  commerce,
  firebaseLogin,
} from "@/lib/quranexa/admin";
const input = z.union([
  z
    .object({
      email: z.string().trim().email().max(254),
      password: z.string().min(1).max(256),
    })
    .strict(),
  z.object({ code: z.string().regex(/^\d{6}$/) }).strict(),
]);
const attempts = new Map<string, number>();
let slot = 0;
const reply = (status: number, body: object = {}) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private,no-store" },
  });
export async function POST(req: Request) {
  if (
    !req.headers.get("origin") ||
    !sameOrigin(req) ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply(403);
  if (!configured()) return reply(503);
  const ts = Math.floor(Date.now() / 300000);
  if (slot !== ts) {
    slot = ts;
    attempts.clear();
  }
  const ip = req.headers.get("x-real-ip") || "local";
  if ((attempts.get(ip) || 0) >= 10 || attempts.size > 10000) return reply(429);
  attempts.set(ip, (attempts.get(ip) || 0) + 1);
  try {
    const raw = await req.text();
    if (raw.length > 2048) return reply(413);
    const p = input.safeParse(JSON.parse(raw));
    if (!p.success) return reply(400);
    const data = p.data;
    let token: string, uid: string;
    if ("code" in data) {
      const pending = await ticket(pendingCookie);
      if (!pending) return reply(401);
      token = pending.token;
      uid = pending.uid;
    } else {
      const auth = await firebaseLogin("signInWithPassword", {
        ...data,
        returnSecureToken: true,
      });
      token = auth.idToken;
      uid = auth.localId;
    }
    if (!uid || !token || !(await checkAdmin(token, uid))) return reply(403);
    if ("code" in data) {
      await commerce("mfa/verify", token, data.code);
    } else {
      const check = await commerce("session/status", token);
      if (typeof check.configured !== "boolean") return reply(403);
      if (check.configured) {
        const result = await commerce("mfa/request", token);
        if (result.required !== true) return reply(403);
        const r = reply(200, { verify: true });
        r.cookies.set(
          pendingCookie,
          seal(pendingCookie, { token, uid, expires: Date.now() + 300000 }),
          { ...cookieOptions, maxAge: 300 },
        );
        return r;
      }
    }
    const r = reply(200, { ok: true });
    r.cookies.set(
      adminCookie,
      seal(adminCookie, { token, uid, expires: Date.now() + 2700000 }),
      { ...cookieOptions, maxAge: 2700 },
    );
    r.cookies.set(pendingCookie, "", { ...cookieOptions, maxAge: 0 });
    return r;
  } catch {
    return reply(401);
  }
}
export function DELETE(req: Request) {
  if (!sameOrigin(req) || !req.headers.get("origin")) return reply(403);
  const r = reply(200, { ok: true });
  for (const name of [pendingCookie, adminCookie])
    r.cookies.set(name, "", { ...cookieOptions, maxAge: 0 });
  return r;
}
