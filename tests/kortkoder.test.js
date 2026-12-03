// The plugin's simple calculators: each shortcode must point at a tool folder
// that has the files the plugin serves, and give the element class that the
// tool's visning.js looks for. A typo here only shows on the live site.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const rot = join(dirname(fileURLToPath(import.meta.url)), "..");
const php = readFileSync(join(rot, "smaspararguiden-verktyg.php"), "utf8");

// sgv_raknesnurra('fond-etf', 'sg-fondetf') and the like.
const anrop = [...php.matchAll(/sgv_raknesnurra\('([^']+)', '([^']+)'\)/g)].map(
  ([, mapp, klass]) => ({ mapp, klass }),
);

test("kortkoderna: fond eller ETF och ISK eller depå finns", () => {
  assert.deepEqual(anrop.map((a) => a.mapp).sort(), ["fond-etf", "isk-depa"]);
  assert.match(php, /add_shortcode\('fond_etf_raknesnurra', 'sgv_fond_etf_raknesnurra'\)/);
  assert.match(php, /add_shortcode\('isk_depa_raknesnurra', 'sgv_isk_depa_raknesnurra'\)/);
});

for (const { mapp, klass } of anrop) {
  test(`kortkoderna: ${mapp} har filerna och klassen ${klass}`, () => {
    for (const fil of ["visning.js", "stil.css", "parametrar.js", "berakning.js", "delat.js"]) {
      assert.ok(existsSync(join(rot, mapp, fil)), `${mapp}/${fil} saknas`);
    }
    const visning = readFileSync(join(rot, mapp, "visning.js"), "utf8");
    assert.ok(visning.includes(`document.querySelector(".${klass}")`), `${mapp}/visning.js letar inte efter .${klass}`);
  });
}
