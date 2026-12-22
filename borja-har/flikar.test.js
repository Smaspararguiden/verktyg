import { test } from "node:test";
import assert from "node:assert/strict";
import { aktivFlik, ankare, flikarFran, radRullning, tolkaEtiketter } from "./flikar.js";

test("tolkaEtiketter: en etikett per streck, tom text ger inga", () => {
  assert.deepEqual(tolkaEtiketter("Bolån | Köpa bostad|Bostadsrätt"), ["Bolån", "Köpa bostad", "Bostadsrätt"]);
  assert.deepEqual(tolkaEtiketter("Mål||Fond"), ["Mål", "", "Fond"]);
  assert.deepEqual(tolkaEtiketter(""), []);
  assert.deepEqual(tolkaEtiketter(undefined), []);
});

test("ankare: svenska bokstäver, skiljetecken och dubbletter", () => {
  assert.equal(ankare("Köpa och äga bostad"), "kopa-och-aga-bostad");
  assert.equal(ankare("Steg 1! Vad sparar du till?"), "steg-1-vad-sparar-du-till");
  assert.equal(ankare("Bolån"), "bolan");
  assert.equal(ankare("?!"), "avsnitt");
  const tagna = new Set(["bolan"]);
  assert.equal(ankare("Bolån", tagna), "bolan-2");
  assert.equal(ankare("Bolån", tagna), "bolan-3");
});

test("flikarFran: rubrikens text och ett id från den", () => {
  assert.deepEqual(
    flikarFran([{ text: " Bolån ", id: "" }, { text: "Läs också", id: "" }]),
    [{ text: "Bolån", id: "bolan" }, { text: "Läs också", id: "las-ocksa" }],
  );
});

test("flikarFran: sajtens etiketter går före rubrikens text, i ordning", () => {
  const flikar = flikarFran(
    [{ text: "Steg 1! Vad sparar du till?", id: "" }, { text: "Steg 2! Välj ett sparkonto", id: "" },
      { text: "Steg 3! Skaffa en fond", id: "" }],
    ["Mål", "", "Fond"],
  );
  assert.deepEqual(flikar.map((f) => f.text), ["Mål", "Steg 2! Välj ett sparkonto", "Fond"]);
  assert.deepEqual(flikar.map((f) => f.id), ["mal", "steg-2-valj-ett-sparkonto", "fond"]);
});

test("flikarFran: en rubrik behåller sitt id, och inget nytt id krockar med det", () => {
  const flikar = flikarFran([{ text: "Bolån", id: "" }, { text: "Mer om bolån", id: "bolan" }]);
  assert.deepEqual(flikar.map((f) => f.id), ["bolan-2", "bolan"]);
});

test("aktivFlik: sista avsnittet vars rubrik har passerat gränsen", () => {
  assert.equal(aktivFlik([300, 900, 1500], 100), -1);
  assert.equal(aktivFlik([100, 900, 1500], 100), 0);
  assert.equal(aktivFlik([-500, 90, 1500], 100), 1);
  assert.equal(aktivFlik([-2000, -1400, -800], 100), 2);
  assert.equal(aktivFlik([], 100), -1);
});

test("radRullning: fliken hamnar mitt i raden, men aldrig utanför radens ändar", () => {
  // Seven tabs of 150 with a gap of 6 in a row 315 wide: 1086 in all.
  assert.equal(radRullning(0, 150, 315, 1086), 0);
  assert.equal(radRullning(468, 150, 315, 1086), 385.5);
  assert.equal(radRullning(936, 150, 315, 1086), 771);
  // All tabs fit: nothing to scroll.
  assert.equal(radRullning(200, 100, 600, 400), 0);
});
