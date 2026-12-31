import { verifiedReader } from "@/lib/quranexa/reader-identity";
export function database(): any {
  throw new Error(
    "Quran -EXA persistent legacy database is not configured on this deployment.",
  );
}

export async function identity(req?: Request) {
  if (!req?.headers.has("authorization")) return null;
  try {
    return (await verifiedReader(req)).readerId;
  } catch {
    return null;
  }
}
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  return !origin || origin === new URL(req.url).origin;
}
export function fail(status = 500) {
  return Response.json(
    { error: "Quran -EXA couldn’t complete this request. Please try again." },
    { status },
  );
}
