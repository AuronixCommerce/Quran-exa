import { test } from "node:test";
import assert from "node:assert/strict";
import {
  conversationCue,
  welcome,
  searchPlan,
} from "../lib/quranexa/intent.ts";
test("Only standalone social turns open a welcome", () => {
  for (const q of [
    "HY",
    "hi!",
    "hey bro",
    "Assalam o alaikum",
    "السلام علیکم",
    "السلام عليكم",
    "hello how are you?",
    "ہائے",
  ])
    assert.ok(conversationCue(q), q);
  for (const q of [
    "hy what is Islam?",
    "سلام کا کیا مطلب ہے؟",
    "hi explain 2:255",
    "What does the Quran say about greetings?",
    "!!!",
  ])
    assert.equal(conversationCue(q), null);
  assert.doesNotMatch(welcome("hello", "ur").text, /[a-z]/i);
});
test("Retrieve explicit references before topic hints", () => {
  for (const q of [
    "Explain Surah 2 ayah 255",
    "سورۃ ۲ آیت ۲۵۵",
    "2:255 about prayer",
    "٢:٢٥٥",
  ])
    assert.deepEqual(searchPlan(q).refs, ["2:255"]);
});
test("Common, Roman Urdu, Urdu and mixed study questions", () => {
  for (const q of [
    "What should I do when I am feeling anxious?",
    "sukoon kaise milta hai",
    "دل کو سکون کیسے ملتا ہے؟",
  ])
    assert.ok(searchPlan(q).refs.includes("13:28"), q);
  assert.ok(searchPlan("namaz kyu parhni chahiye").refs.includes("20:14"));
  assert.ok(searchPlan("حدیث نیت کے بارے میں").intention);
  assert.equal(
    searchPlan("Which Hadith discusses intentions?").terms,
    "intentions",
  );
  assert.equal(
    searchPlan("Hi, what does the Quran say about orphans?").terms,
    "orphans",
  );
});

import { isFollowUp } from "../lib/quranexa/intent.ts";
import { validateAnswer } from "../lib/quranexa/validation.ts";
test("Independent questions do not carry a previous citation", () => {
  assert.equal(isFollowUp("Which Hadith discusses intentions?"), false);
  assert.equal(isFollowUp("Explain that in simple words"), true);
  assert.equal(isFollowUp("اس کی مزید وضاحت کریں"), true);
});
test("A numbered hadith is allowed only if both collection and number match the retrieved citation", () => {
  const id = "hadith:bukhari:1";
  const check = (text) =>
    validateAnswer({ claims: [{ text, sourceIds: [id] }], suggestions: [] }, [
      { id },
    ]);
  assert.ok(check("Sahih al-Bukhari 1"));
  assert.ok(check("صحیح بخاری حدیث نمبر ۱"));
  assert.equal(check("Sahih Muslim 1"), null);
  assert.equal(check("Bukhari 8"), null);
  assert.equal(check("صحیح بخاری حدیث نمبر ۲"), null);
});
