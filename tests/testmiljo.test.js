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

// Which site a start opens (DECISIONS.md 58). A wrong argument must never
// fall back to the saved site, or to throwing it away.
const { tolkaArgument, playgroundArgument } = await import("../testmiljo/starta.js");

test("testmiljön: utan argument startar den sparade sajten på port 9400", () => {
  assert.deepEqual(tolkaArgument([]), { tom: false, borjaOm: false, port: "9400" });
  const arg = playgroundArgument(tolkaArgument([]), "ROT", "HAR");
  assert.equal(arg[0], "start");
  assert.ok(!arg.includes("--reset"));
  // The plugin is mounted from the folder Playground is run in, under the
  // name WordPress knows it by, and Playground detects nothing by itself.
  assert.ok(arg.includes("--no-auto-mount"));
  assert.equal(arg[arg.indexOf("--mount") + 1], `.:/wordpress/wp-content/plugins/${MAPP}`);
  assert.equal(arg[arg.indexOf("--path") + 1], "ROT");
});

test("testmiljön: --borja-om kastar den sparade sajten, --tom sparar ingen", () => {
  const om = playgroundArgument(tolkaArgument(["--borja-om"]), "ROT", "HAR");
  assert.equal(om[0], "start");
  assert.ok(om.includes("--reset"));
  const tom = playgroundArgument(tolkaArgument(["--tom", "--port=9401"]), "ROT", "HAR");
  assert.equal(tom[0], "server");
  assert.ok(!tom.includes("--reset"));
  assert.equal(tom[tom.indexOf("--port") + 1], "9401");
  assert.deepEqual(tom.slice(1, 4), ["--mount-dir", "ROT", `/wordpress/wp-content/plugins/${MAPP}`]);
});

test("testmiljön: ett okänt argument stoppar starten", () => {
  for (const fel of ["--borja-om-igen", "--reset", "borja-om", "--port=abc", "--port"]) {
    assert.throws(() => tolkaArgument([fel]), /Okänt argument/, fel);
  }
  assert.throws(() => tolkaArgument(["--tom", "--borja-om"]), /går inte ihop/);
});

test("testmiljön: testsidan skapas bara en gång på en sparad sajt", () => {
  assert.match(testsida, /if \(get_option\('sgv_testsida_skapad'\)\) \{\s+return;/);
  assert.ok(testsida.indexOf("update_option('sgv_testsida_skapad'") < testsida.indexOf("wp_insert_post("));
});
