// Never trust the unverified audience to identify a reader. Use it only to
// pick one of two fixed Google verification endpoints, then verify the record.
export async function verifiedReader(req: Request) {
  const token = req.headers
    .get("authorization")
    ?.match(/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/i)?.[1];
  const reject = (): never => {
    throw Error("UNAUTHORIZED");
  };
  if (!token || token.length > 10000) return reject();
  let claims;
  try {
    claims = JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString("utf8"),
    );
  } catch {
    return reject();
  }
  const dedicated = claims?.aud === "quran-exa-auronix";
  const project = dedicated
    ? "quran-exa-auronix"
    : process.env.FIREBASE_AUTH_PROJECT_ID;
  const key = dedicated
    ? process.env.NEXT_PUBLIC_EXA_READER_KEY
    : process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (
    !project ||
    !key ||
    claims?.aud !== project ||
    claims.iss !== "https://securetoken.google.com/" + project ||
    !Number.isInteger(claims.auth_time) ||
    !Number.isInteger(claims.exp) ||
    claims.exp <= Date.now() / 1000 ||
    typeof claims.sub !== "string" ||
    !/^[-\w]{1,128}$/.test(claims.sub)
  )
    return reject();
  const res = await fetch(
    "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" +
      encodeURIComponent(key),
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idToken: token }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8500),
    },
  );
  if (!res.ok) return reject();
  const u = (await res.json()).users?.[0];
  if (
    !u ||
    u.disabled ||
    u.localId !== claims.sub ||
    claims.auth_time < Number(u.validSince || 0)
  )
    return reject();
  return {
    uid: String(u.localId),
    dedicated,
    summary: {
      id: String(u.localId),
      email: typeof u.email === "string" ? u.email.slice(0, 256) : "",
      name:
        typeof u.displayName === "string" ? u.displayName.slice(0, 150) : "",
      verified: u.emailVerified === true,
      created: Number(u.createdAt) || null,
      last: Number(u.lastLoginAt) || null,
    },
    readerId: dedicated ? "exa:" + u.localId : String(u.localId),
    chatPath: (dedicated ? "exaReaders/" : "users/") + u.localId + "/chats",
  };
}
