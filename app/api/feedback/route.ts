import { z } from "zod";
import { addRecord } from "@/lib/quranexa/review";
import { identity, sameOrigin, fail } from "@/lib/quranexa/server";
const schema = z
  .object({
    type: z.enum(["helpful", "report"]),
    reason: z
      .enum(["citation", "translation", "explanation", "offensive", "other"])
      .optional(),
    details: z.string().max(1500).optional(),
    answer: z.string().max(20000),
    sources: z.array(z.string().max(150)).max(20),
  })
  .strict();
const counts = new Map<string, number>();
let windowId = 0;
export async function POST(req: Request) {
  if (!sameOrigin(req) || !req.headers.get("origin")) return fail(403);
  const user = await identity(req);
  if (!user) return fail(401);
  const now = Math.floor(Date.now() / 60000);
  if (windowId !== now) {
    counts.clear();
    windowId = now;
  }
  const n = counts.get(user) || 0;
  if (n >= 10) return fail(429);
  counts.set(user, n + 1);
  const raw = await req.text();
  if (raw.length > 30000) return fail(413);
  try {
    const p = schema.safeParse(JSON.parse(raw));
    if (!p.success) return fail(400);
    await addRecord("feedback", user, p.data);
    return Response.json({ ok: true });
  } catch (e) {
    return fail(e instanceof SyntaxError ? 400 : 503);
  }
}
