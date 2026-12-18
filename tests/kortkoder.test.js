// The plugin's simple calculators: each shortcode must point at a tool folder
// that has the files the plugin serves, and give the element class that the
// tool's visning.js looks for. A typo here only shows on the live site.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const rot = join(dirname(fileURLToPath(import.meta.url)), "..");
const php = readFileSync(join(rot, "pluginkod.php"), "utf8");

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

// The "Börja här" pages (DECISIONS.md 55): the shortcode, the files it serves
// and the classes that tie the PHP, the script and the stylesheet together.
test("kortkoderna: borja_har_flikar har filerna och klasserna", () => {
  assert.match(php, /add_shortcode\('borja_har_flikar', 'sgv_borja_har_flikar'\)/);
  for (const fil of ["visning.js", "flikar.js", "stil.css"]) {
    assert.ok(existsSync(join(rot, "borja-har", fil)), `borja-har/${fil} saknas`);
    assert.ok(php.includes(`borja-har/`) && (fil === "flikar.js" || php.includes(fil)), `pluginen laddar inte ${fil}`);
  }
  const visning = readFileSync(join(rot, "borja-har", "visning.js"), "utf8");
  // The row is a wide block unless the site asks for the text column.
  assert.match(php, /'sg-borjahar' : 'sg-borjahar alignwide'/);
  assert.match(php, /<nav class="' \. \$klass \. '"/);
  assert.ok(visning.includes(`document.querySelector(".sg-borjahar")`));
  // The classes the patterns put on the blocks must be the ones styled.
  const stil = readFileSync(join(rot, "borja-har", "stil.css"), "utf8");
  for (const klass of ["sg-kort", "sg-kortrad"]) {
    assert.ok(php.includes(`"className":"${klass}"`), `inget mönster har klassen ${klass}`);
    assert.match(stil, new RegExp(`\\.${klass}[ ,>{]`), `stil.css stylar inte .${klass}`);
  }
});

// A block the editor cannot match against its own markup shows as broken, so
// every opened block in the patterns must be closed, in order.
test("kortkoderna: mönstrens block öppnas och stängs i ordning", () => {
  const oppna = [];
  for (const [, slut, namn] of php.matchAll(/<!-- (\/?)wp:([a-z-]+)[^>]*-->/g)) {
    if (slut) assert.equal(oppna.pop(), namn, `wp:${namn} stängs utan att vara öppnat sist`);
    else oppna.push(namn);
  }
  assert.deepEqual(oppna, []);
});
