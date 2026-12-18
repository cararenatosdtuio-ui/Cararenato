import assert from "node:assert/strict";
import {
  part,
  script,
  legacy,
  exportGrid,
  parse,
} from "../desktop/studio/project.mjs";
const a = part("Part", 4, 1, -8);
a.r[1] = 45;
a.s[0] = 6;
a.code = "spin 45\nfloat 1\nbounce 17";
assert.deepEqual(script(a.code), { spin: 45, float: 1, bounce: 17 });
for (const input of ["alert(1)", "spin Infinity", "bounce -1", "move 1 2 3"])
  assert.throws(() => script(input));
const source = [part("Spawn"), a, part("NPC")];
assert.deepEqual(
  parse(JSON.parse(JSON.stringify({ version: 1, parts: source }))),
  source,
);
assert.throws(() =>
  parse({ version: 1, parts: [{ ...a, p: [1, 2, Infinity] }] }),
);
assert.throws(() => parse({ version: 1, parts: [{ ...a, type: "<svg>" }] }));
const b = exportGrid(source);
assert.equal(b.length, 168);
assert.equal(b[18], 1);
assert.deepEqual(exportGrid(legacy(b)), b);
assert.throws(() => legacy(new Uint8Array(168)));
assert.throws(() => exportGrid([part("Baseplate")]));
console.log(
  "PASS Studio project round-trip, legacy grid, script and input validation",
);
