import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
const source = readFileSync(new URL("../components/quranexa/login.tsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX,
    esModuleInterop: true,
  },
}).outputText;

function harness(locale = "en") {
  const state = [];
  const pushed = [];
  const errors = [];
  const pending = Promise.withResolvers();
  let cursor = 0;
  let popupCalls = 0;
  const exports = {};
  const mocks = {
    react: {
      useState(initial) {
        const index = cursor++;
        if (!(index in state)) state[index] = initial;
        return [state[index], (value) => { state[index] = value; }];
      },
    },
    "react/jsx-runtime": require("react/jsx-runtime"),
    "react-dom": { createPortal: (node) => node },
    "next/link": { __esModule: true, default: "a" },
    "next/navigation": { useRouter: () => ({ push: (url) => pushed.push(url) }) },
    "firebase/auth": {
      signInWithPopup() {
        popupCalls++;
        return pending.promise;
      },
    },
    "lucide-react": new Proxy({}, { get: () => "svg" }),
    sonner: { toast: { error: (error) => errors.push(error) } },
    "@/lib/quranexa/firebase": { auth: {}, firebaseReady: true, googleProvider: {} },
    "./context": { useQ: () => ({ locale, d: { brand: "Quran -EXA" }, signedIn: false }) },
  };
  new Function("require", "exports", "document", compiled)(
    (name) => mocks[name], exports, { body: {} },
  );
  function render() {
    cursor = 0;
    return exports.Login();
  }
  return {
    render, pending, pushed, errors, exports,
    get popupCalls() { return popupCalls; },
  };
}
function find(node, predicate) {
  if (Array.isArray(node)) {
    for (const child of node) {
      const result = find(child, predicate);
      if (result) return result;
    }
  } else if (node && typeof node === "object") {
    if (predicate(node)) return node;
    return find(node.props?.children, predicate);
  }
}
const googleButton = (node) => find(node, (item) => item.props?.className === "google-auth");

test("Google popup starts synchronously, status is shown only when pending, and success redirects", async () => {
  const h = harness();
  assert.equal(find(h.render(), (node) => node.type === h.exports.GoogleSignInStatus), undefined);
  const operation = googleButton(h.render()).props.onClick();
  assert.equal(h.popupCalls, 1);
  const pending = h.render();
  assert.ok(find(pending, (node) => node.type === h.exports.GoogleSignInStatus));
  assert.equal(googleButton(pending).props.disabled, true);
  h.pending.resolve({});
  await operation;
  assert.deepEqual(h.pushed, ["/en/ask"]);
  assert.equal(find(h.render(), (node) => node.type === h.exports.GoogleSignInStatus), undefined);
});

test("Google popup cancellation and errors dismiss branded status without navigation", async () => {
  for (const code of ["auth/popup-closed-by-user", "auth/network-request-failed"]) {
    const h = harness();
    const operation = googleButton(h.render()).props.onClick();
    h.pending.reject({ code });
    await operation;
    assert.equal(googleButton(h.render()).props.disabled, false);
    assert.equal(find(h.render(), (node) => node.type === h.exports.GoogleSignInStatus), undefined);
    assert.equal(h.errors.length, 1);
    assert.deepEqual(h.pushed, []);
  }
});

test("status is branded, accessible, localized, and has no fake sign-in form", () => {
  for (const locale of ["en", "ur", "ar"]) {
    const { exports } = harness(locale);
    const markup = renderToStaticMarkup(createElement(exports.GoogleSignInStatus, { locale }));
    assert.match(markup, /Quran -EXA/);
    assert.match(markup, /role="status"/);
    assert.match(markup, /aria-live="polite"/);
    assert.match(markup, new RegExp('lang="' + locale + '" dir="' + (locale === "en" ? "ltr" : "rtl") + '"'));
    assert.match(markup, locale === "en" ? /Redirecting to Google Sign-In/ : locale === "ur" ? /گوگل سائن اِن/ : /تسجيل الدخول باستخدام Google/);
    assert.doesNotMatch(markup, /<form|<input|aria-valuenow|% complete/);
  }
  const css = readFileSync(new URL("../components/quranexa/google-signin-status.css", import.meta.url), "utf8");
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.google-signin-track > span/);
});
