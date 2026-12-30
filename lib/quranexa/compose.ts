// Only a same-tab, explicit submit can initiate a request. Do not put private
// questions in URLs, Next navigation logs, browser history or referrers.
let pending: { id: string; text: string; expires: number } | undefined;
export function queueQuestion(text: string) {
  const id = crypto.randomUUID();
  pending = { id, text, expires: Date.now() + 120000 };
  try {
    sessionStorage.setItem("quranexa:pending", JSON.stringify(pending));
  } catch {}
  return id;
}
export function takeQuestion(id: string | null): string {
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) return "";
  let item = pending;
  try {
    item ??= JSON.parse(sessionStorage.getItem("quranexa:pending") || "null");
    if (item?.id === id) sessionStorage.removeItem("quranexa:pending");
  } catch {}
  if (item?.id !== id) return "";
  pending = undefined;
  return item.expires > Date.now() && typeof item.text === "string"
    ? item.text.slice(0, 1800)
    : "";
}
