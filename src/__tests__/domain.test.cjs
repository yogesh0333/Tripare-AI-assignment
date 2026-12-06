const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  sizeBand,
  normalize,
  encodeCache,
  decodeCache,
  selectEvictions,
  matchesBreed,
  createReconnectMonitor,
} = require("../domain.js");
test('sync runs on first connection and reconnection, not repeated online events', () => {
  let calls = 0;
  const update = createReconnectMonitor(() => calls++);
  [false,true,true,false,false,true].forEach(update);
  assert.equal(calls, 2);
});
test('search and multi-select filters combine and handle missing values', () => {
  const breed = {attributes:{name:'Akita',other_names:['Japanese Akita'],group:'Working',male_weight:{max:35},coat:{length:'short'},hypoallergenic:false,traits:{good_with_children:4}}};
  const filters = {sizes:['Large'],coats:['short'],allergy:['No'],traits:['children']};
  assert.equal(matchesBreed(breed,'japanese',['Working'],filters),true);
  assert.equal(matchesBreed(breed,'japanese',['Hound'],filters),false);
  assert.equal(matchesBreed(breed,'japanese',[],{...filters,allergy:['Yes']}),false);
  assert.equal(matchesBreed({attributes:{name:'Akita'}},'akita',[],filters),false);
});
test("size bands handle boundaries and missing values", () => {
  assert.deepEqual([undefined, 0, 9, 10, 25, 40].map(sizeBand), [
    "Unknown",
    "Unknown",
    "Small",
    "Medium",
    "Large",
    "Giant",
  ]);
});
test("cache round trips normalized breeds and migrates legacy data", () => {
  const breed = {
    id: "a",
    attributes: { group: "Hound" },
    relationships: { group: { data: { id: "g" } } },
  };
  const encoded = encodeCache([breed], 123);
  assert.equal(encoded.groups.g, "Hound");
  assert.deepEqual(decodeCache(encoded), { data: [breed], savedAt: 123 });
  assert.deepEqual(decodeCache({ data: [breed], savedAt: 100 }), {
    data: [breed],
    savedAt: 100,
  });
  assert.throws(() => decodeCache({}));
});
test("normalization deduplicates by id without dropping later records", () => {
  assert.deepEqual(
    normalize([
      { id: "a", name: "old" },
      { id: "b", name: "other" },
      { id: "a", name: "new" },
    ]),
    { a: { id: "a", name: "new" }, b: { id: "b", name: "other" } },
  );
});
test("eviction removes oldest files and protects the current image", () => {
  const files = [
    { uri: "new", size: 7, modified: 3 },
    { uri: "old", size: 5, modified: 1 },
    { uri: "middle", size: 4, modified: 2 },
  ];
  assert.deepEqual(selectEvictions(files, 11, "new"), ["old"]);
  assert.deepEqual(selectEvictions(files, 7, "new"), ["old", "middle"]);
  assert.deepEqual(selectEvictions(files, 20, "new"), []);
});
