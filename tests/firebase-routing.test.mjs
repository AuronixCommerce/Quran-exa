import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";

function load(path, env, fetch, extra = {}, window) {
  const source = readFileSync(new URL("../" + path, import.meta.url), "utf8");
  const result = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const mocks = {
    "server-only": {},
    "firebase-admin/app": {
      getApps: () => [],
      cert: ({ projectId }) => ({ projectId }),
      initializeApp: ({ projectId }) => ({ projectId }),
    },
    "firebase-admin/database": {},
    ...extra,
  };
  const exports = {};
  new Function("require", "exports", "process", "fetch", "window", result.outputText)(
    (name) => mocks[name],
    exports,
    { env },
    fetch,
    window,
  );
  return exports;
}

test("Audit project is isolated and incomplete credentials fail closed", () => {
  const env = {
    FIREBASE_AUTH_PROJECT_ID: "quranexaauthpfp",
    FIREBASE_AUTH_CLIENT_EMAIL: "reader",
    FIREBASE_AUTH_PRIVATE_KEY: "test",
  };
  const { auditApp, authApp } = load("lib/quranexa/firebase-admin.ts", env);
  assert.equal(auditApp().projectId, "quranexaauthpfp");
  env.FIREBASE_AUDIT_PRIVATE_KEY = "test";
  assert.throws(auditApp);
  env.FIREBASE_AUDIT_CLIENT_EMAIL = "audit@wrong.iam.gserviceaccount.com";
  assert.throws(auditApp);
  env.FIREBASE_AUDIT_CLIENT_EMAIL =
    "audit@quran-exa-auronix.iam.gserviceaccount.com";
  assert.equal(auditApp().projectId, "quran-exa-auronix");
  assert.equal(authApp().projectId, "quranexaauthpfp");
});
test("Firebase redirect proxy is confined to matching projects and strips cookies", async () => {
  const env = {};
  const sent = [];
  const { GET } = load(
    "app/%255F%255F/auth/[file]/route.ts",
    env,
    async (url, init) => {
      sent.push(url.hostname);
      const headers = new Headers(init.headers);
      assert.equal(headers.has("cookie"), false);
      assert.equal(headers.has("authorization"), false);
      return new Response("ok");
    },
  );
  const request = (file = "handler", host = "example.org") =>
    GET(
      new Request("https://" + host + "/__/auth/" + file, {
        headers: { cookie: "private=test", authorization: "test" },
      }),
      { params: Promise.resolve({ file }) },
    );
  assert.equal((await request()).status, 200);
  assert.equal((await request("unexpected")).status, 404);
  env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "untrusted.example";
  assert.equal((await request()).status, 503);
  env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "quran-exa-auronix";
  env.FIREBASE_AUTH_PROJECT_ID = "quranexaauthpfp";
  assert.equal((await request()).status, 503);
  env.FIREBASE_AUTH_PROJECT_ID = "quran-exa-auronix";
  assert.equal((await request()).status, 200);
  assert.equal((await request("handler", "quran-exa.auronixcommerce.com")).status, 503);
  env.NEXT_PUBLIC_EXA_READER_KEY = "reader";
  env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "quranexaauthpfp";
  env.FIREBASE_AUTH_PROJECT_ID = "quranexaauthpfp";
  assert.equal((await request("handler", "quran-exa.auronixcommerce.com")).status, 200);
  assert.equal((await request("links.js", "quran-exa.auronixcommerce.com")).status, 200);
  assert.equal((await request()).status, 200);
  assert.deepEqual(sent, [
    "quranexaauthpfp.firebaseapp.com",
    "quran-exa-auronix.firebaseapp.com",
    "quran-exa-auronix.firebaseapp.com",
    "quran-exa-auronix.firebaseapp.com",
    "quranexaauthpfp.firebaseapp.com",
  ]);
});

test("Reader client uses the same-origin branded auth helper only on the new HTTPS host", () => {
  const cases = [
    ["quran-exa.auronixcommerce.com", "https:", "quran-exa.auronixcommerce.com"],
    ["quran-exa.vercel.app", "https:", "quran-exa-auronix.firebaseapp.com"],
    ["localhost", "http:", "quran-exa-auronix.firebaseapp.com"],
  ];
  for (const [hostname, protocol, expected] of cases) {
    const configs = [];
    load("lib/quranexa/firebase.ts", { NEXT_PUBLIC_EXA_READER_KEY: "reader" }, undefined, {
      "firebase/app": { getApps: () => [], initializeApp: (config, name) => (configs.push({config, name}), {config, name}) },
      "firebase/auth": { getAuth: (app) => app, GoogleAuthProvider: class { setCustomParameters() {} } },
      "firebase/database": { getDatabase: () => ({}) },
    }, { location: { hostname, protocol } });
    assert.equal(configs[0].config.authDomain, "quranexaauthpfp.firebaseapp.com");
    assert.equal(configs[1].name, "exa-readers");
    assert.equal(configs[1].config.authDomain, expected);
  }
});

test("Branded Firebase init helper uses only dedicated reader project", async () => {
  const env = { NEXT_PUBLIC_EXA_READER_KEY: "reader" };
  let requests = 0;
  const { GET } = load("app/%255F%255F/firebase/init.json/route.ts", env,
    async (url, init) => {
      requests++;
      assert.equal(url, "https://quran-exa-auronix.firebaseapp.com/__/firebase/init.json");
      assert.equal(init.headers, undefined);
      assert.equal(init.redirect, "error");
      return Response.json({ projectId: "quran-exa-auronix" });
    });
  const url = "https://quran-exa.auronixcommerce.com/__/firebase/init.json";
  assert.equal((await GET(new Request(url))).status, 200);
  assert.equal((await GET(new Request("https://quran-exa.vercel.app/__/firebase/init.json"))).status, 404);
  delete env.NEXT_PUBLIC_EXA_READER_KEY;
  assert.equal((await GET(new Request(url))).status, 404);
  assert.equal(requests, 1);
});

test("Same UID in different projects cannot select the same chats", async () => {
  const env = {
    FIREBASE_AUTH_PROJECT_ID: "quranexaauthpfp",
    NEXT_PUBLIC_FIREBASE_API_KEY: "first",
    NEXT_PUBLIC_EXA_READER_KEY: "second",
  };
  const now = Math.floor(Date.now() / 1000);
  const request = (aud, overrides = {}) => {
    const body = {
      aud,
      sub: "same123",
      iss: "https://securetoken.google.com/" + aud,
      exp: now + 400,
      auth_time: now,
      ...overrides,
    };
    return new Request("https://example.org/api/chats", {
      headers: {
        authorization:
          "Bearer test." +
          Buffer.from(JSON.stringify(body)).toString("base64url") +
          ".mock",
      },
    });
  };
  const keys = [];
  let verified = { localId: "same123", validSince: now - 4 };
  const { verifiedReader } = load(
    "lib/quranexa/reader-identity.ts",
    env,
    async (endpoint) => {
      keys.push(new URL(endpoint).searchParams.get("key"));
      return Response.json({ users: [verified] });
    },
  );
  const original = await verifiedReader(request(env.FIREBASE_AUTH_PROJECT_ID));
  const next = await verifiedReader(request("quran-exa-auronix"));
  assert.equal(original.chatPath, "users/same123/chats");
  assert.equal(next.chatPath, "exaReaders/same123/chats");
  assert.notEqual(original.readerId, next.readerId);
  for (const bad of [
    request("unrelated"),
    request("quran-exa-auronix", { sub: "../../root" }),
    request("quran-exa-auronix", { exp: 0 }),
    request("quran-exa-auronix", { iss: "other" }),
  ])
    await assert.rejects(verifiedReader(bad));
  assert.deepEqual(keys, ["first", "second"]);
  for (const bad of [
    { localId: "other" },
    { localId: "same123", disabled: true },
    { localId: "same123", validSince: now + 9 },
  ]) {
    verified = bad;
    await assert.rejects(verifiedReader(request("quran-exa-auronix")));
  }
});

test("Staff history and reader directory stay separate when the optional mirror is absent", async () => {
  const rows = new Map();
  const mockDb = {
    ref: (path) => ({
      push: () => ({
        key: "abc",
        set: async (value) => rows.set(path + "/abc", value),
      }),
      set: async (value) => rows.set(path, value),
      get: async () => ({ val: () => rows.get(path) }),
      orderByKey: () => ({
        limitToLast: () => ({
          get: async () => ({
            forEach: (cb) => {
              for (const [k, v] of rows)
                if (k.startsWith(path + "/"))
                  cb({ key: k.split("/").at(-1), val: () => v });
            },
          }),
        }),
      }),
    }),
  };
  const api = load(
    "lib/quranexa/review.ts",
    { VERCEL_ENV: "production" },
    undefined,
    {
      "./firebase-admin": { chatAdminDatabase: () => mockDb },
      "firebase-admin/firestore": {},
      "./admin": {
        seal: (scope, row) => ({ scope, row }),
        open: (scope, value) => {
          assert.equal(value.scope, scope);
          return value.row;
        },
      },
    },
  );
  await api.rememberReader({ id: "reader-1", name: "Test" });
  assert.equal(await api.audit("staff", "reviewed", "report"), true);
  assert.equal((await api.readerDirectory()).items[0].id, "reader-1");
  const log = await api.events();
  assert.equal(log.mirror, false);
  assert.equal(log.items.length, 1);
  assert.equal(log.items[0].action, "reviewed");
  assert.equal(log.items[0].actor, "staff");
});
