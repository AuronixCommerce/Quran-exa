import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dictionary, languageOptions } from "../lib/quranexa/i18n.ts";

test("Urdu controls have Urdu labels and complete dictionary coverage", () => {
  const ur = dictionary("ur");
  assert.deepEqual(
    Object.keys(ur).sort(),
    Object.keys(dictionary("en")).sort(),
  );
  for (const [key, value] of Object.entries(ur)) {
    assert.ok(value.trim().length, key);
    assert.doesNotMatch(value, /[a-zA-Z]/, key);
  }
  for (const option of languageOptions("ur"))
    assert.doesNotMatch(option.label, /[a-zA-Z]/);
});
test("Public navigation does not advertise staff access", () => {
  const shell = readFileSync(
    new URL("../components/quranexa/shell.tsx", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(shell, /admin/i);
  assert.match(shell, /\/privacy/);
  assert.match(shell, /\/terms/);
});
