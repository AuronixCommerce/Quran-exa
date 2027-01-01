import { modelTitle, topicTitle } from "@/lib/quranexa/chat-name";
import { complete } from "@/lib/quranexa/auronix";
import { sameOrigin, fail } from "@/lib/quranexa/server";
import { z } from "zod";
const schema = z.object({
  question: z.string().trim().min(2).max(1800),
  language: z.enum(["en", "ur", "ar"]).default("en"),
});
const titles = new Map<string, number>();
let minute = 0;
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403);
  const current = Math.floor(Date.now() / 60000);
  if (minute !== current) {
    titles.clear();
    minute = current;
  }
  const ip = req.headers.get("x-real-ip") || "local";
  if (titles.size >= 5000 || (titles.get(ip) || 0) >= 15) return fail(429);
  titles.set(ip, (titles.get(ip) || 0) + 1);
  const body = await req.text();
  if (body.length > 6000) return fail(413);
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return fail(400);
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return fail(400);
  const { question, language } = parsed.data;
  const instruction =
    language === "ur"
      ? "اس سوال کے لیے صرف ایک مختصر اردو گفتگو کا عنوان لکھیں، زیادہ سے زیادہ چھ الفاظ، کوئی اقتباس یا رموز نہیں۔"
      : language === "ar"
        ? "اكتب عنوانًا عربيًا قصيرًا لهذه المحادثة، ست كلمات كحد أقصى، دون اقتباسات أو علامات إضافية."
        : "Write only a short chat title for this question, maximum six words, no quotation marks or extra punctuation.";
  const short = topicTitle(question, language);
  try {
    const title = await complete({
      instruction,
      question,
      signal: req.signal,
      title: true,
    });
    return Response.json({
      title: modelTitle(title, question, language),
    });
  } catch {
    return Response.json({ title: short });
  }
}
