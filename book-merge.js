(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.BookMerge = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function mergeBooks(base, local, remote) {
    const conflicts = [];
    function choose(b, l, r, label) {
      if (equal(l, b)) return r;
      if (equal(r, b) || equal(l, r)) return l;
      conflicts.push(label);
      return l;
    }
    const ids = (book) => book.stages.map((s) => s.id);
    const baseIds = ids(base), localIds = ids(local), remoteIds = ids(remote);
    if (!equal(baseIds, localIds) || !equal(baseIds, remoteIds)) {
      if (equal(local, base)) return { book: remote, conflicts };
      if (equal(remote, base) || equal(local, remote)) return { book: local, conflicts };
      return { book: local, conflicts: ["ลำดับหรือจำนวนหน้า"] };
    }
    const book = {
      bookTitle: choose(base.bookTitle, local.bookTitle, remote.bookTitle, "ชื่อหนังสือ"),
      bookSubtitle: choose(base.bookSubtitle, local.bookSubtitle, remote.bookSubtitle, "คำโปรย"),
      stages: base.stages.map((stage, i) => choose(stage, local.stages[i], remote.stages[i], `หน้า ${i + 1}`))
    };
    return { book, conflicts };
  }
  function mergeImages(base, local, remote) {
    const result = {}, conflicts = [], changes = {};
    for (const id of new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)])) {
      const b = base[id] || "", l = local[id] || "", r = remote[id] || "";
      if (l !== b && r !== b && l !== r) conflicts.push(id);
      const value = l === b ? r : l;
      if (value) result[id] = value;
      if (value !== r) changes[id] = { expected: r, value };
    }
    return { images: result, conflicts, changes };
  }
  return { equal, mergeBooks, mergeImages };
});
