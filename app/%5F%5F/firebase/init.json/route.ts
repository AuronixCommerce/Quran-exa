// Public Firebase web SDK initialization helper for the branded reader host.
// Do not forward caller headers, cookies, or upstream host input.
export async function GET(req: Request) {
  if (
    new URL(req.url).hostname !== "quran-exa.auronixcommerce.com" ||
    !process.env.NEXT_PUBLIC_EXA_READER_KEY
  ) return new Response(null, { status: 404 });
  const response = await fetch(
    "https://quran-exa-auronix.firebaseapp.com/__/firebase/init.json",
    { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000) },
  );
  return new Response(response.body, {
    status: response.status,
    headers: {
      "content-type": response.headers.get("content-type") || "application/json",
      "cache-control": "private,no-store",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}
