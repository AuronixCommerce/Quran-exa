import { z } from "zod";
import type { Source } from "./types";
export const answerSchema = z
  .object({
    claims: z
      .array(
        z.object({
          text: z.string().min(1).max(1800),
          sourceIds: z.array(z.string()).min(1).max(6),
        }),
      )
      .min(1)
      .max(12),
    suggestions: z.array(z.string().max(150)).max(3).default([]),
  })
  .strict();
type Claim = z.infer<typeof answerSchema>["claims"][number];
/** Keep the claims that pass every check and drop the rest. */
export function validateAnswer(data: unknown, sources: Source[]) {
  const loose = data as { claims?: unknown; suggestions?: unknown } | null;
  if (!loose || !Array.isArray(loose.claims)) return null;
  const allowed = new Set(sources.map((s) => s.id));
  const parsed = answerSchema.safeParse({
    claims: loose.claims
      .slice(0, 12)
      .filter((claim) => checkClaim(claim as Claim, allowed)),
    suggestions: (Array.isArray(loose.suggestions) ? loose.suggestions : [])
      .filter((s) => typeof s === "string" && s.trim() && s.length <= 150)
      .slice(0, 3),
  });
  return parsed.success ? parsed.data : null;
}
function checkClaim(claim: Claim, allowed: Set<string>) {
  if (typeof claim?.text !== "string" || !Array.isArray(claim.sourceIds))
    return false;
  {
    if (claim.sourceIds.some((id) => !allowed.has(id))) return false;
    const normalized = claim.text.replace(/[٠-٩۰-۹]/g, (c) =>
      String(c.charCodeAt(0) - (c.charCodeAt(0) >= 1776 ? 1776 : 1632)),
    );
    const refs = [...normalized.matchAll(/\b(\d{1,3}):(\d{1,3})\b/g)];
    if (
      refs.some(
        (r) =>
          !claim.sourceIds.includes(`quran:${r[1]}:${r[2]}`) &&
          !claim.sourceIds.includes(`dua:${r[1]}:${r[2]}`),
      )
    )
      return false;
    // A numbered attribution must match the same collection AND record the
    // claim cites. Reject mismatches even when a different citation is valid.
    const books: Record<string, string> = {
      bukhari: "bukhari",
      بخاري: "bukhari",
      بخاری: "bukhari",
      muslim: "muslim",
      مسلم: "muslim",
      tirmidhi: "tirmidhi",
      ترمذي: "tirmidhi",
      ترمذی: "tirmidhi",
      dawud: "abudawud",
      dawood: "abudawud",
      nasai: "nasai",
      majah: "ibnmajah",
    };
    for (const [, book, num] of normalized.matchAll(
      /(bukhari|muslim|tirmidhi|dawud|dawood|nasai|majah|بخاري|بخاری|مسلم|ترمذي|ترمذی)[\s,:،]*(?:(?:hadith|no\.?|number|#|حدیث|نمبر)\s*){0,2}(\d+(?:\.\d+)?)/gi,
    )) {
      if (
        !claim.sourceIds.includes(
          "hadith:" + books[book.toLowerCase()] + ":" + num,
        )
      )
        return false;
    }
    // Quotations are rendered exclusively from immutable sources, never model output.
    if (/["“”«»]/.test(claim.text) || /https?:\/\//i.test(claim.text))
      return false;
  }
  return true;
}
