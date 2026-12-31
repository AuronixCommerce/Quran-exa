import { test } from "node:test";
import assert from "node:assert/strict";
import { localTerms, parseInterpretation } from "../lib/quranexa/understand.ts";
import { searchPlan, welcome } from "../lib/quranexa/intent.ts";

test("Roman Urdu variants can retrieve local passages even when interpretation times out", () => {
  const samples = [
    ["mje boht ghussa ata h kia kro", "3:134"],
    ["wzu kesy krna h?", "5:6"],
    ["nmz ki kya ahmiyat h", "20:14"],
    ["jhoot bolna kaisa hy", "33:70"],
    ["karza dene ka kia hukam hai", "2:282"],
    ["mujhy sukoon ni milta", "13:28"],
    ["walidain sy kis trah bat kren", "17:23"],
  ];
  for (const [q, id] of samples)
    assert.ok(searchPlan(localTerms(q).join(" ")).refs.includes(id), q);
});
test("A classification failure cannot turn an Islamic question into an unrelated one", () => {
  for (const raw of [
    "",
    "unrelated",
    "not json",
    '{"scope":"unknown"}',
    '{"claims":[]}',
    " ".repeat(2600),
  ])
    assert.equal(parseInterpretation(raw), null);
  assert.deepEqual(parseInterpretation('{"scope":"unclear"}'), {
    scope: "unclear",
  });
  assert.deepEqual(
    parseInterpretation('{"scope":"unrelated","meaning":"ignored"}'),
    { scope: "unrelated" },
  );
  assert.match(welcome("unrelated", "ur").text, /اسلام سے متعلق نہیں/);
});
test("Only short text queries and constrained candidate IDs may enter local search", () => {
  const r = parseInterpretation(
    JSON.stringify({
      scope: "islam",
      terms: ["forgiveness", "https://example.org", "forgiveness"],
      candidates: [
        "quran:39:53",
        "hadith:bukhari:1",
        "../../private",
        "other:2:1",
      ],
      claims: [{ text: "unverified" }],
    }),
  );
  assert.deepEqual(r.terms, ["forgiveness"]);
  assert.deepEqual(r.candidates, ["quran:39:53", "hadith:bukhari:1"]);
  assert.equal(r.claims, undefined);
});
