import {
  ActionCodeOperation,
  applyActionCode,
  checkActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
  type Auth,
} from "firebase/auth";

export type ActionLocale = "en" | "ur" | "ar";
export type ActionMode = "resetPassword" | "verifyEmail" | "recoverEmail";
export type EmailActionRequest = { mode: ActionMode; code: string };

export function actionLocale(lang: string | null, fallback: ActionLocale): ActionLocale {
  const primary = lang?.toLowerCase().split("-")[0];
  return primary === "en" || primary === "ur" || primary === "ar" ? primary : fallback;
}

export function parseEmailAction(query: string, trustedApiKey: string): EmailActionRequest | null {
  const params = new URLSearchParams(query);
  const mode = params.get("mode");
  const code = params.get("oobCode");
  // A query-string API key must never select a Firebase project.
  // Reject a supplied key from a different project; do not follow continueUrl.
  if (
    !trustedApiKey ||
    params.getAll("mode").length !== 1 ||
    params.getAll("oobCode").length !== 1 ||
    params.getAll("apiKey").length > 1 ||
    (params.has("apiKey") && params.get("apiKey") !== trustedApiKey) ||
    (mode !== "resetPassword" && mode !== "verifyEmail" && mode !== "recoverEmail") ||
    !code || code.length > 2048 || /\s/.test(code)
  ) return null;
  return { mode, code };
}

export function isDedicatedReaderAuth(auth: Auth): boolean {
  return auth.app.name === "exa-readers" && auth.app.options.projectId === "quran-exa-auronix";
}

function ensureReaderAuth(auth: Auth) {
  if (!isDedicatedReaderAuth(auth)) throw new Error("reader-auth-unavailable");
}

export async function validateEmailAction(auth: Auth, action: EmailActionRequest) {
  ensureReaderAuth(auth);
  if (action.mode === "resetPassword") {
    await verifyPasswordResetCode(auth, action.code);
  } else {
    const result = await checkActionCode(auth, action.code);
    const expected = action.mode === "verifyEmail" ? ActionCodeOperation.VERIFY_EMAIL : ActionCodeOperation.RECOVER_EMAIL;
    if (result.operation !== expected) throw new Error("invalid-action-mode");
  }
}

export async function completeEmailAction(auth: Auth, action: EmailActionRequest, password: string) {
  // Recheck the action on explicit user submission; opening a link never
  // redeems it, including automated email/security link-prefetch scanners.
  await validateEmailAction(auth, action);
  if (action.mode === "resetPassword") {
    await confirmPasswordReset(auth, action.code, password);
  } else {
    await applyActionCode(auth, action.code);
  }
}

export function actionError(error: unknown): "invalid" | "weak" | "network" {
  const code = typeof error === "object" && error !== null && "code" in error ? error.code : "";
  if (code === "auth/weak-password" || code === "auth/password-does-not-meet-requirements") return "weak";
  if (code === "auth/network-request-failed" || code === "auth/too-many-requests" || code === "auth/internal-error") return "network";
  return "invalid";
}
