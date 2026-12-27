const assert = require("node:assert/strict");
const { mergeBooks, mergeImages } = require("../book-merge.js");
const clone = (v) => JSON.parse(JSON.stringify(v));
const base = { bookTitle: "Book", bookSubtitle: "", stages: [
  { id: "a", title: "A" }, { id: "b", title: "B" }
] };
{
  const local = clone(base), remote = clone(base);
  local.stages[0].title = "Local";
  remote.stages[1].title = "Remote";
  const result = mergeBooks(base, local, remote);
  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.book.stages.map(s => s.title), ["Local", "Remote"]);
}
{
  const local = clone(base), remote = clone(base);
  local.stages[0].title = "Local";
  remote.stages[0].title = "Remote";
  assert.deepEqual(mergeBooks(base, local, remote).conflicts, ["หน้า 1"]);
}
{
  const local = clone(base), remote = clone(base);
  local.stages.reverse();
  remote.stages[0].title = "Remote";
  assert.equal(mergeBooks(base, local, remote).conflicts.length, 1);
}
{
  const result = mergeImages({ a: "old" }, { a: "new" }, { a: "old", b: "remote" });
  assert.deepEqual(result.images, { a: "new", b: "remote" });
  assert.deepEqual(result.changes, { a: { expected: "old", value: "new" } });
  assert.deepEqual(mergeImages({ a: "old" }, {}, { a: "remote" }).conflicts, ["a"]);
}
console.log("Book merge tests passed");
