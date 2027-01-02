import assert from "node:assert/strict";
import test from "node:test";
import { readEvents, ground, complete } from "../lib/quranexa/auronix.ts";
import { queueQuestion, takeQuestion } from "../lib/quranexa/compose.ts";
import { validateAnswer } from "../lib/quranexa/validation.ts";

function stream(content) {
  const bytes = new TextEncoder().encode(content);
  return new ReadableStream({
    start(c) {
      for (const byte of bytes) c.enqueue(new Uint8Array([byte]));
      c.close();
    },
  });
}
const text =
  'data: {"type":"token","token":"أَ"}\r\n\ndata: {"type":"token","token":"abc"}\n\n';
const done = 'data: {"type":"message_complete"}\n\n';
test("AIO reads UTF-8 split across events and requires a complete reply", async () => {
  assert.equal(await readEvents(stream(text + done)), "أَabc");
  for (const raw of [
    text,
    "data: {\n",
    done,
    text + 'data: {"type":"error"}\n' + done,
  ]) {
    await assert.rejects(readEvents(stream(raw)));
  }
});
const sources = Array.from({ length: 12 }, (_, i) => ({
  title: "Title",
  ur: "ص".repeat(1400),
  en: "Ease",
  arabic: "ي",
  kind: "quran",
  id: "quran:94:" + (i + 1),
}));
const question = "ص".repeat(1800);
const { included, instruction } = ground(
  sources,
  "ur",
  question,
  "i".repeat(930),
);
test("Only sources included in the prompt can be cited", () => {
  assert.ok(included.length >= 2 && included.length < 10);
  const answer = (id, t = "Ease") =>
    validateAnswer(
      { claims: [{ text: t, sourceIds: [id] }], suggestions: [] },
      included,
    );
  assert.ok(answer("quran:94:1"));
  assert.equal(answer("quran:94:12"), null);
  assert.equal(answer("quran:94:1", "94:3"), null);
  assert.equal(answer("quran:94:1", "“quote”"), null);
});
test("AIO chat bounds input, avoids public history and disables web results", async (t) => {
  const key = process.env.AIO_API_KEY;
  delete process.env.AIO_API_KEY;
  t.after(() => {
    if (key !== undefined) process.env.AIO_API_KEY = key;
  });
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://www.auronixcommerce.com/api/aio/chat");
    const body = JSON.parse(init.body);
    assert.equal(body.preferences.webSearch, false);
    assert.equal(body.preferences.saveHistory, false);
    assert.ok(body.messages[0].content.length <= 6000);
    return new Response(stream(text + done), {
      headers: { "content-type": "text/event-stream" },
    });
  });
  assert.equal(
    await complete({
      instruction,
      question,
      signal: new AbortController().signal,
    }),
    "أَabc",
  );
});
test("Homepage handoff accepts a matching draft only once", () => {
  const id = queueQuestion("private question");
  assert.equal(takeQuestion(crypto.randomUUID()), "");
  assert.equal(takeQuestion(id), "private question");
  assert.equal(takeQuestion(id), "");
});

import { indexTerm, lookup } from "../lib/quranexa/lookup.ts";
test("online lookup uses only a Quran topic and keeps free text local", async (t) => {
  assert.equal(indexTerm("weather in Paris"), null);
  assert.equal(indexTerm("patience https://example.org"), null);
  assert.equal(indexTerm("صبر"), "patience");
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(
      url,
      "https://api.alquran.cloud/v1/search/patience/all/en.asad",
    );
    assert.equal(init.redirect, "error");
    return Response.json({
      data: {
        matches: [
          { surah: { number: 2 }, numberInSurah: 45, text: "ignored" },
          { surah: { number: 999 }, numberInSurah: 1 },
        ],
      },
    });
  });
  const result = await lookup(
    "Quran on patience in my private situation",
    new AbortController().signal,
  );
  assert.deepEqual(result.ids, ["quran:2:45"]);
});

import { groundedReply } from "../lib/quranexa/auronix.ts";
test("one bounded retry, no retry on an evidence refusal, quota or cancellation", async (t) => {
  const key = process.env.AIO_API_KEY;
  delete process.env.AIO_API_KEY;
  t.after(() => {
    if (key !== undefined) process.env.AIO_API_KEY = key;
  });
  const good = {
    claims: [{ text: "Ease", sourceIds: ["quran:94:1"] }],
    suggestions: [],
  };
  let replies = [];
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    const next = replies.shift();
    if (typeof next === "number") return new Response("", { status: next });
    const token = typeof next === "string" ? next : JSON.stringify(next);
    return new Response(
      stream(
        "data: " + JSON.stringify({ type: "token", token }) + "\n\n" + done,
      ),
      {
        headers: { "content-type": "text/event-stream" },
      },
    );
  });
  const run = (signal = new AbortController().signal) =>
    groundedReply(
      sources,
      "en",
      "Explain ease",
      "Cite the evidence",
      signal,
      validateAnswer,
    );
  for (const fault of [
    503,
    "malformed",
    { claims: [{ text: "Ease", sourceIds: ["unknown"] }], suggestions: [] },
  ]) {
    calls = 0;
    replies = [fault, good];
    assert.deepEqual((await run()).answer, good);
    assert.equal(calls, 2);
  }
  calls = 0;
  replies = [{ claims: [], suggestions: [] }, 429, 401, 503, 503, good];
  assert.equal((await run()).insufficient, true);
  assert.equal(await run(), null);
  assert.equal(await run(), null);
  assert.equal(await run(), null);
  assert.equal(await run(AbortSignal.abort()), null);
  assert.equal(calls, 5);
});

test("a slow first answer does not hold back a quick second one", async (t) => {
  const key = process.env.AIO_API_KEY;
  delete process.env.AIO_API_KEY;
  t.after(() => {
    if (key !== undefined) process.env.AIO_API_KEY = key;
  });
  const good = { claims: [{ text: "Ease", sourceIds: ["quran:94:1"] }], suggestions: [] };
  let calls = 0,
    cancelled = false;
  t.mock.method(globalThis, "fetch", async (_url, { signal }) => {
    if (++calls === 1)
      return new Promise((_, fail) =>
        signal.addEventListener("abort", () => {
          cancelled = true;
          fail(signal.reason);
        }),
      );
    return new Response(
      stream("data: " + JSON.stringify({ type: "token", token: "Here: " + JSON.stringify(good) }) + "\n\n" + done),
      { headers: { "content-type": "text/event-stream" } },
    );
  });
  const result = await groundedReply(
    sources, "en", "Explain ease", "Cite the evidence",
    new AbortController().signal, validateAnswer, 30,
  );
  assert.deepEqual(result.answer, good);
  assert.equal(calls, 2);
  assert.ok(cancelled);
});

test("each claim is read again against its passage before it is shown", async () => {
  const { reviewClaims } = await import("../lib/quranexa/auronix.ts");
  const passage = [{ id: "quran:94:5", title: "Ash-Sharh 94:5", en: "For indeed, with hardship [will be] ease", arabic: "", kind: "quran", url: "" }];
  const answer = {
    claims: [
      { text: "Ease comes with hardship", sourceIds: ["quran:94:5"] },
      { text: "Night prayer adds a hundred years", sourceIds: ["quran:94:5"] },
    ],
  };
  const signal = new AbortController().signal;
  const review = (reply) =>
    reviewClaims(answer, passage, "hardship", signal, async ({ instruction }) => {
      assert.ok(instruction.includes("with hardship") && instruction.length < 5400);
      if (reply instanceof Error) throw reply;
      return reply;
    });
  assert.deepEqual(await review('{"keep":[1]}'), [answer.claims[0]]);
  assert.deepEqual(await review('{"keep":[]}'), []);
  assert.equal(await review("I think both are fine"), null);
  assert.equal(await review(new Error("offline")), null);
});
