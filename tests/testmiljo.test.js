// The local test site (DECISIONS.md 57): its setup must point at files and
// patterns that exist, or the test site starts without the plugin or the page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { MAPP } from "../publicering/zip.js";

const rot = join(dirname(fileURLToPath(import.meta.url)), "..");
const blueprint = JSON.parse(readFileSync(join(rot, "testmiljo", "blueprint.json"), "utf8"));
const starta = readFileSync(join(rot, "testmiljo", "starta.js"), "utf8");
const testsida = readFileSync(join(rot, "testmiljo", "testsida.php"), "utf8");
const php = readFileSync(join(rot, "pluginkod.php"), "utf8");

test("testmiljön: pluginen ligger i samma mapp som på sajten och aktiveras", () => {
  assert.ok(starta.includes(`"/wordpress/wp-content/plugins/${MAPP}"`));
  const aktivera = blueprint.steps.find((s) => s.step === "activatePlugin");
  assert.equal(aktivera.pluginPath, `${MAPP}/smaspararguiden-verktyg.php`);
  assert.ok(existsSync(join(rot, "smaspararguiden-verktyg.php")));
});

test("testmiljön: testsidan körs efter att pluginen aktiverats och använder mönster som finns", () => {
  const steg = blueprint.steps.map((s) => s.step);
  assert.ok(steg.indexOf("runPHP") > steg.indexOf("activatePlugin"));
  const kod = blueprint.steps.find((s) => s.step === "runPHP").code;
  assert.ok(kod.includes(`/${MAPP}/testmiljo/testsida.php`));
  const namn = [...testsida.matchAll(/\$hamta\('([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(namn.length >= 2);
  for (const n of namn) assert.ok(php.includes(`'smaspararguiden/${n}'`), `mönstret ${n} finns inte i pluginen`);
});

test("testmiljön: Playground och det beroende den saknar är låsta till en version", () => {
  const paket = JSON.parse(readFileSync(join(rot, "testmiljo", "package.json"), "utf8"));
  for (const namn of ["@wp-playground/cli", "bottleneck"]) {
    assert.match(paket.dependencies[namn], /^\d+\.\d+\.\d+$/, namn);
  }
});
