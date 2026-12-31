// Firebase's same-origin sign-in helper. Forward only helper traffic, never
// site cookies, admin headers, or a caller-supplied upstream host.
const files = new Set([
  "handler",
  "handler.js",
  "iframe",
  "iframe.js",
  "experiments.js",
  "links",
]);
type RouteContext = { params: Promise<{ file: string }> };
async function proxy(req: Request, ctx: RouteContext) {
  const { file } = await ctx.params;
  if (!files.has(file) || (req.method === "POST" && file !== "handler"))
    return new Response(null, { status: 404 });
  const project =
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "quranexaauthpfp";
  if (
    (project !== "quranexaauthpfp" && project !== "quran-exa-auronix") ||
    (process.env.FIREBASE_AUTH_PROJECT_ID &&
      process.env.FIREBASE_AUTH_PROJECT_ID !== project)
  )
    return new Response(null, { status: 503 });
  const upstream = new URL(
    "https://" + project + ".firebaseapp.com/__/auth/" + file,
  );
  upstream.search = new URL(req.url).search;
  const type = req.headers.get("content-type") || "";
  if (
    req.method === "POST" &&
    (!type.startsWith("application/x-www-form-urlencoded") ||
      Number(req.headers.get("content-length") || 0) > 65536)
  )
    return new Response(null, { status: 400 });
  const response = await fetch(upstream, {
    method: req.method,
    body: req.method === "POST" ? await req.text() : undefined,
    headers: type ? { "content-type": type } : {},
    cache: "no-store",
    redirect: "manual",
    signal: AbortSignal.timeout(10000),
  });
  const headers = new Headers({
    "cache-control": "private,no-store",
    "x-robots-tag": "noindex, nofollow",
    "referrer-policy": "strict-origin-when-cross-origin",
  });
  for (const name of [
    "content-type",
    "content-security-policy",
    "x-content-type-options",
    "location",
  ]) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(response.body, { status: response.status, headers });
}
export { proxy as GET, proxy as POST };
