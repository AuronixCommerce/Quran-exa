import { z } from "zod";
import { adminIdentity, configured } from "@/lib/quranexa/admin";
import { listReaders } from "@/lib/quranexa/firebase-admin";

import { sameOrigin } from "@/lib/quranexa/server";
import {
  readerDirectory,
  records,
  addRecord,
  decide,
  events,
  audit,
} from "@/lib/quranexa/review";
import { library } from "@/lib/quranexa/corpus";
import { catalog, tafsirEditions } from "@/lib/quranexa/corpus-core";
const reply = (value: object, status = 200) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "private,no-store", "X-Robots-Tag": "noindex" },
  });
const down = () => reply({ error: "Service unavailable" }, 503);
const key = z.string().regex(/^[-_a-zA-Z0-9]{20}$/);
export async function GET(req: Request) {
  if (!configured()) return reply({ setup: true }, 503);
  const actor = await adminIdentity();
  if (!actor) return reply({}, 401);
  const params = new URL(req.url).searchParams,
    section = params.get("section") || "overview",
    cursor = params.get("cursor") || undefined;
  try {
    if (section === "feedback" || section === "corrections") {
      if (cursor && !key.safeParse(cursor).success) return reply({}, 400);
      return reply({ actor, ...(await records(section, cursor)) });
    }
    if (section === "activity")
      return reply({ actor, items: (await events()).items });
    if (section === "readers") {
      if (cursor && !/^[-\w]{1,128}$/.test(cursor)) return reply({}, 400);
      return reply({ actor, ...(await readerDirectory(cursor)) });
    }
    if (section === "users") {
      if (cursor && cursor.length > 2048) return reply({}, 400);
      const result = await listReaders(30, cursor);
      return reply({
        actor,
        cursor: result.pageToken || null,
        items: result.users.map((u) => ({
          id: u.localId,
          name: u.displayName,
          email: u.email,
          verified: u.emailVerified,
          disabled: u.disabled,
          created: Number(u.createdAt || 0),
          last: Number(u.lastLoginAt || 0),
        })),
      });
    }
    if (section === "library")
      return reply({
        actor,
        collections: catalog.map((c: { id: string; books: unknown[] }) => ({
          name: c.id,
          books: c.books.length,
        })),
        editions: Object.keys(tafsirEditions).length,
      });
    if (section !== "overview") return reply({}, 400);
    const [reports, changes, logs, readers] = await Promise.all([
      records("feedback").catch(() => null),
      records("corrections").catch(() => null),
      events().catch(() => null),
      listReaders(1).catch(() => null),
    ]);
    return reply({
      actor,
      auth: !!readers,
      firestore: !!logs?.mirror,
      rtdb: !!reports && !!changes,
      reports:
        reports?.items.filter(
          (x) => x.status !== "resolved" && x.data.type === "report",
        ).length ?? null,
      pending:
        changes?.items.filter((x) => x.status === "pending").length ?? null,
      items: logs?.items.slice(0, 6) ?? [],
    });
  } catch {
    return down();
  }
}
const proposal = z
  .object({
    sourceId: z
      .string()
      .trim()
      .regex(/^[\w:.-]{1,150}$/),
    correction: z.string().trim().min(5).max(6000),
    evidence: z.string().url().startsWith("https://").max(1000),
  })
  .strict();
const decision = z
  .object({
    kind: z.enum(["feedback", "corrections"]),
    id: key,
    status: z.enum([
      "reviewed",
      "rejected",
      "new",
      "investigating",
      "resolved",
    ]),
    note: z.string().trim().max(1000),
  })
  .strict();
async function write(req: Request) {
  if (
    !req.headers.get("origin") ||
    !sameOrigin(req) ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply({}, 403);
  const uid = await adminIdentity();
  if (!uid) return reply({}, 401);
  const raw = await req.text();
  if (raw.length > 10000) return reply({}, 413);
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return reply({}, 400);
  }
  try {
    if (req.method === "POST") {
      const p = proposal.safeParse(json);
      if (!p.success || !(await library.source(p.data.sourceId)))
        return reply({}, 400);
      const id = await addRecord("corrections", uid, p.data);
      return reply({
        ok: true,
        audited: await audit(uid, "Proposed correction", id),
      });
    }
    const parsed = decision.safeParse(json);
    if (!parsed.success) return reply({}, 400);
    const { kind, id, status, note } = parsed.data;
    if (!(await decide(kind, id, uid, status, note))) return reply({}, 409);
    return reply({
      ok: true,
      audited: await audit(uid, kind + " · " + status, id),
    });
  } catch {
    return down();
  }
}
export { write as POST, write as PATCH };
