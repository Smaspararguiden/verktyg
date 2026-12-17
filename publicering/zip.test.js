import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync, crc32 } from "node:zlib";
import { MAPP, filerIPluginen, medVersion, pluginZip, versionFran, zip } from "./zip.js";

const rot = fileURLToPath(new URL("..", import.meta.url));

// Reads a zip archive back through its central directory, so the test checks
// what an unzip program would see.
function packaUpp(arkiv) {
  const slut = arkiv.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const antal = arkiv.readUInt16LE(slut + 10);
  let p = arkiv.readUInt32LE(slut + 16);
  const poster = new Map();
  for (let i = 0; i < antal; i++) {
    assert.equal(arkiv.readUInt32LE(p), 0x02014b50);
    const metod = arkiv.readUInt16LE(p + 10);
    const summa = arkiv.readUInt32LE(p + 16);
    const packadLangd = arkiv.readUInt32LE(p + 20);
    const namnLangd = arkiv.readUInt16LE(p + 28);
    const lokal = arkiv.readUInt32LE(p + 42);
    const namn = arkiv.toString("utf8", p + 46, p + 46 + namnLangd);
    const start = lokal + 30 + arkiv.readUInt16LE(lokal + 26) + arkiv.readUInt16LE(lokal + 28);
    const packad = arkiv.subarray(start, start + packadLangd);
    const data = metod === 8 ? inflateRawSync(packad) : packad;
    assert.equal(crc32(data) >>> 0, summa, `kontrollsumman för ${namn}`);
    poster.set(namn, data);
    p += 46 + namnLangd + arkiv.readUInt16LE(p + 30) + arkiv.readUInt16LE(p + 32);
  }
  return poster;
}

test("zip: det som packas går att packa upp likadant", () => {
  const poster = packaUpp(zip([{ namn: "a/" }, { namn: "a/å.txt", data: Buffer.from("hej ".repeat(100)) }]));
  assert.deepEqual([...poster.keys()], ["a/", "a/å.txt"]);
  assert.equal(poster.get("a/å.txt").toString("utf8"), "hej ".repeat(100));
});

test("zip: pluginens filer, utan tester, förhandsvisningar och typsnitt", () => {
  const filer = filerIPluginen(rot);
  for (const f of ["smaspararguiden-verktyg.php", "pluginkod.php", "itp/visning.js", "itp/matning.js",
    "itp/facket.js", "itp/stil.css", "fond-etf/visning.js", "fond-etf/parametrar.js", "isk-depa/delat.js",
    "borja-har/visning.js", "borja-har/flikar.js", "borja-har/stil.css"]) {
    assert.ok(filer.includes(f), `${f} saknas`);
  }
  assert.ok(!filer.some((f) => /\.test\.js$|index\.html$|typsnitt|apps-script|docs\/|tests\/|publicering\//.test(f)),
    filer.join(", "));
});

test("zip: allt ligger i mappen smaspararguiden-verktyg, med versionen i huvudet", () => {
  const poster = packaUpp(pluginZip(rot, "9.8.7"));
  assert.equal(MAPP, "smaspararguiden-verktyg");
  for (const namn of poster.keys()) assert.ok(namn.startsWith(`${MAPP}/`), namn);
  const huvud = poster.get(`${MAPP}/smaspararguiden-verktyg.php`).toString("utf8");
  assert.match(huvud, /^ \* Version: 9\.8\.7$/m);
  assert.match(huvud, /Plugin Name: Småspararguidens verktyg/);
  // The other files go in as they are.
  assert.deepEqual(poster.get(`${MAPP}/itp/visning.js`), readFileSync(join(rot, "itp/visning.js")));
});

test("zip: versionsnumret kommer från taggen och måste se ut som 0.1.17", () => {
  assert.equal(versionFran("v0.1.17"), "0.1.17");
  assert.equal(versionFran("0.2.0"), "0.2.0");
  for (const fel of ["", "v0.1", "0.1.17-beta", "senaste"]) assert.throws(() => versionFran(fel), /Ogiltigt/);
});

test("zip: medVersion byter bara versionsraden", () => {
  const php = "<?php\n/**\n * Plugin Name: X\n * Version: 0.1.16\n */\n";
  assert.equal(medVersion(php, "0.1.17"), php.replace("0.1.16", "0.1.17"));
  assert.throws(() => medVersion("<?php\n", "0.1.17"), /Version-rad/);
});
