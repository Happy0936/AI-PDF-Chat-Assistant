const test = require("node:test");
const assert = require("node:assert");
const { chunkText } = require("../utils/chunkText");

test("returns an empty array for empty text", () => {
  assert.deepStrictEqual(chunkText(""), []);
  assert.deepStrictEqual(chunkText(null), []);
});

test("keeps short text as a single chunk", () => {
  assert.deepStrictEqual(chunkText("Hello world."), ["Hello world."]);
});

test("chunks respect the maximum size", () => {
  const text = "This is a sentence. ".repeat(300);
  const chunks = chunkText(text, { size: 500, overlap: 100 });
  assert.ok(chunks.length > 1);
  for (const c of chunks) assert.ok(c.length <= 500);
});

test("chunks do not cut words in half", () => {
  const text = "alpha beta gamma delta ".repeat(200);
  for (const c of chunkText(text, { size: 300, overlap: 50 })) {
    for (const word of c.split(" ")) {
      assert.ok(["alpha", "beta", "gamma", "delta"].includes(word), `broken word: ${word}`);
    }
  }
});

test("neighbouring chunks overlap", () => {
  const text = Array.from({ length: 400 }, (_, i) => `word${i}`).join(" ");
  const [first, second] = chunkText(text, { size: 400, overlap: 100 });
  const lastWordOfFirst = first.split(" ").pop();
  assert.ok(second.includes(lastWordOfFirst));
});

test("does not loop forever when overlap >= size", () => {
  const chunks = chunkText("a b c d e f g h ".repeat(50), { size: 50, overlap: 80 });
  assert.ok(chunks.length > 0);
});
