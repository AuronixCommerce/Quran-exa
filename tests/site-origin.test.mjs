import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

function load(path, mocks = {}) {
  const source = readFileSync(new URL("../" + path, import.meta.url), "utf8");
  const result = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });
  const exports = {};
  new Function("require", "exports", result.outputText)(
    (name) => mocks[name],
    exports,
  );
  return exports;
}
const origin = "https://quran-exa.auronixcommerce.com";
const siteOrigin = load("lib/quranexa/site-origin.ts");
const deps = { "@/lib/quranexa/site-origin": siteOrigin };

test("robots and sitemap index refer only to the branded origin", async () => {
  assert.equal(siteOrigin.SITE_ORIGIN, origin);
  const robots = load("app/robots.ts", deps).default();
  assert.equal(robots.sitemap, origin + "/sitemap.xml");
  assert.ok(robots.rules.disallow.includes("/*/login"));
  const xml = await (await load("app/sitemap.xml/route.ts", deps).GET()).text();
  assert.equal((xml.match(/<loc>/g) || []).length, 27);
  assert.match(xml, /https:\/\/quran-exa\.auronixcommerce\.com\/sitemaps\/pages-en\.xml/);
  assert.doesNotMatch(xml, /vercel\.app/);
});

test("dataset sitemap retains paths and locale alternates on the branded origin", async () => {
  const { GET } = load("app/sitemaps/[dataset]/route.ts", {
    ...deps,
    "@/lib/quranexa/sources": { quran: [], duas: [], duaTopics: [] },
    "@/lib/quranexa/corpus-core": { catalog: [] },
  });
  const response = await GET(new Request(origin + "/sitemaps/pages-ur.xml"), {
    params: Promise.resolve({ dataset: "pages-ur.xml" }),
  });
  const xml = await response.text();
  assert.match(xml, /<loc>https:\/\/quran-exa\.auronixcommerce\.com\/ur\/privacy<\/loc>/);
  for (const locale of ["en", "ur", "ar"]) {
    assert.ok(xml.includes('hreflang="' + locale + '" href="' + origin + "/" + locale + '/privacy"'));
  }
  assert.doesNotMatch(xml, /vercel\.app/);
});

test("root metadata uses the shared origin for relative canonical links", () => {
  const { metadata } = load("app/layout.tsx", {
    ...deps,
    "next/font/google": {
      Manrope: () => ({ variable: "manrope" }),
      Noto_Sans_Arabic: () => ({ variable: "arabic" }),
    },
    "react/jsx-runtime": {},
  });
  assert.equal(metadata.metadataBase.origin, origin);
});
