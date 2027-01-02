import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { brotliDecompressSync } from "node:zlib";
import { build } from "esbuild";

const bundle = await build({
  stdin: {
    contents:
      "export * from './lib/quranexa/corpus-core';export * from './lib/quranexa/evidence';export * from './lib/quranexa/reference';",
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
const core = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].text).toString("base64")
);
const files = new Map();
const library = core.corpus(async (path) => {
  if (!files.has(path))
    files.set(
      path,
      readFile("data/corpus/" + path + ".br")
        .then((b) => JSON.parse(brotliDecompressSync(b)))
        .catch(() => null),
    );
  return files.get(path);
});
const ask = (question) => {
  const plan = core.readQuestion(question);
  return core.gather(library, {
    question,
    refs: plan.refs,
    exact: plan.exact,
    intention: plan.intention,
    kind: plan.hadith ? "hadith" : "all",
    mode: "ask",
    language: "en",
  });
};

// Runs without any model, so it measures the library search on its own.
// holdout.json was written after tuning and is not used to adjust the ranking.
for (const [file, least] of [["questions", 0.9], ["holdout", 0.75]])
test(file + ": questions in four writing styles reach a relevant passage", async () => {
  const questions = JSON.parse(
    await readFile("tests/retrieval/" + file + ".json", "utf8"),
  );
  let found = 0,
    reciprocal = 0;
  const missed = [];
  for (const [question, refs, text] of questions) {
    const top = (await ask(question)).slice(0, 6);
    const at = top.findIndex(
      (s) =>
        refs.includes(s.id.replace("quran:", "")) ||
        (text && s.kind === "hadith" && new RegExp(text, "i").test(s.en)),
    );
    if (at < 0) missed.push(question);
    else {
      found++;
      reciprocal += 1 / (at + 1);
    }
  }
  const rate = found / questions.length;
  console.log(
    `# hit@6 ${found}/${questions.length}, MRR ${(reciprocal / questions.length).toFixed(3)}; missed: ${missed.join(" | ") || "none"}`,
  );
  assert.ok(rate >= least, `only ${found} of ${questions.length}`);
});

test("Surah names in everyday spellings open the named verse", () => {
  for (const [q, surah, from] of [
    ["surah baqarah ayat 255", 2, 255],
    ["Surah Yaseen verse 9", 36, 9],
    ["al imran 103", 3, 103],
    ["سورۃ البقرہ آیت 286", 2, 286],
    ["explain surah ar-rahman", 55, undefined],
    ["tafseer of 18:10", 18, 10],
    ["surah al mulk", 67, undefined],
  ]) {
    const r = core.namedReference(q);
    assert.equal(r?.surah, surah, q);
    assert.equal(r?.from, from, q);
  }
  for (const q of [
    "What does the Quran say about light?",
    "how many cows did he have",
    "I am 25 and feel lost",
    "surah baqarah ayat 900",
    "give me 3 duas",
    "what time is fajr",
  ])
    assert.equal(core.namedReference(q), null, q);
});
