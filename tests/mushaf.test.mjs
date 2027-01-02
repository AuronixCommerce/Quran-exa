import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { mushaf, ayahMark } from "../lib/quranexa/mushaf.ts";
test("display text changes only the three open tanween marks", async () => {
  const back = { "\u08F0": "\u0657", "\u08F1": "\u065E", "\u08F2": "\u0656" };
  let changed = 0,
    verses = 0;
  for (let s = 1; s <= 114; s++)
    for (const { text } of JSON.parse(await readFile(`data/quran/en/${s}.json`)).verses) {
      const shown = mushaf(text);
      assert.equal(shown.length, text.length);
      assert.equal(shown.replace(/[\u08F0-\u08F2]/g, (c) => back[c]), text);
      changed += (shown.match(/[\u08F0-\u08F2]/g) || []).length;
      verses++;
    }
  assert.equal(verses, 6236);
  assert.ok(changed > 6000);
  assert.equal(ayahMark(255), "\u06DD٢٥٥");
});
