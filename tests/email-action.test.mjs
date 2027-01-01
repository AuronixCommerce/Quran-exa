import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import ts from "typescript";
const source = readFileSync(new URL("../lib/quranexa/email-action.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function setup(operation = "VERIFY_EMAIL") {
  const calls = [], exports = {};
  const mock = {
    ActionCodeOperation: { VERIFY_EMAIL: "VERIFY_EMAIL", RECOVER_EMAIL: "RECOVER_EMAIL" },
    verifyPasswordResetCode: async () => { calls.push("verifyPasswordResetCode"); },
    confirmPasswordReset: async () => { calls.push("confirmPasswordReset"); },
    checkActionCode: async () => { calls.push("checkActionCode"); return { operation }; },
    applyActionCode: async () => { calls.push("applyActionCode"); },
  };
  new Function("require", "exports", js)((name) => name === "firebase/auth" && mock, exports);
  return { ...exports, calls, auth: { app: { name: "exa-readers", options: { projectId: "quran-exa-auronix" } } } };
}

test("email action parsing is pinned to reader project and ignores continueUrl", () => {
  const { parseEmailAction, actionLocale } = setup();
  const valid = "?mode=resetPassword&oobCode=example&apiKey=reader&continueUrl=https%3A%2F%2Fevil.example";
  assert.deepEqual(parseEmailAction(valid, "reader"), { mode: "resetPassword", code: "example" });
  assert.equal(parseEmailAction(valid, "other"), null);
  assert.equal(parseEmailAction(valid, ""), null);
  assert.equal(parseEmailAction(valid + "&mode=verifyEmail", "reader"), null);
  assert.equal(parseEmailAction(valid + "&oobCode=duplicate", "reader"), null);
  assert.equal(parseEmailAction("?mode=unknown&oobCode=code", "reader"), null);
  assert.equal(parseEmailAction("?mode=recoverEmail", "reader"), null);
  assert.equal(actionLocale("ur-PK", "en"), "ur");
  assert.equal(actionLocale("ar", "en"), "ar");
  assert.equal(actionLocale("unsupported", "ur"), "ur");
});

test("password reset is verified but not redeemed before explicit submission", async () => {
  const { calls, auth, validateEmailAction, completeEmailAction } = setup();
  const action = { mode: "resetPassword", code: "example" };
  await validateEmailAction(auth, action);
  assert.deepEqual(calls, ["verifyPasswordResetCode"]);
  await completeEmailAction(auth, action, "testPassword");
  assert.deepEqual(calls, ["verifyPasswordResetCode", "verifyPasswordResetCode", "confirmPasswordReset"]);
});

test("email verification and recovery only redeem the matching action on submission", async () => {
  for (const [mode, operation] of [["verifyEmail", "VERIFY_EMAIL"], ["recoverEmail", "RECOVER_EMAIL"]]) {
    const { calls, auth, validateEmailAction, completeEmailAction } = setup(operation);
    const action = { mode, code: "example" };
    await validateEmailAction(auth, action);
    assert.deepEqual(calls, ["checkActionCode"]);
    await completeEmailAction(auth, action, "");
    assert.deepEqual(calls, ["checkActionCode", "checkActionCode", "applyActionCode"]);
    await assert.rejects(completeEmailAction(auth, { mode: mode === "verifyEmail" ? "recoverEmail" : "verifyEmail", code: "example" }, ""));
    assert.equal(calls.filter((name) => name === "applyActionCode").length, 1);
  }
});

test("earlier reader auth is never used even if the action is otherwise valid", async () => {
  const { validateEmailAction, completeEmailAction, calls, auth } = setup();
  auth.app.options.projectId = "quranexaauthpfp";
  await assert.rejects(validateEmailAction(auth, { mode: "resetPassword", code: "example" }));
  await assert.rejects(completeEmailAction(auth, { mode: "verifyEmail", code: "example" }, ""));
  assert.deepEqual(calls, []);
});

test("errors are rendered as generic invalid, weak or network state", () => {
  const { actionError } = setup();
  assert.equal(actionError({ code: "auth/expired-action-code" }), "invalid");
  assert.equal(actionError({ code: "auth/user-not-found" }), "invalid");
  assert.equal(actionError({ code: "auth/weak-password" }), "weak");
  assert.equal(actionError({ code: "auth/network-request-failed" }), "network");
});

test("standalone route does not index and suppresses referrers", () => {
  const page = readFileSync(new URL("../app/[locale]/reset-password/page.tsx", import.meta.url), "utf8");
  assert.match(page, /index: false, follow: false/);
  assert.match(page, /referrer: "no-referrer"/);
});
