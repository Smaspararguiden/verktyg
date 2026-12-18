// Starts a WordPress on this computer with the plugin from this folder, for
// trying a change before it is uploaded anywhere (DECISIONS.md 57, 58):
//
//   node testmiljo/starta.js              the saved test site: pages and pictures stay between starts
//   node testmiljo/starta.js --borja-om   throws the saved site away and starts a new one
//   node testmiljo/starta.js --tom        a site that is not saved, gone when this is stopped
//   node testmiljo/starta.js --port=9401  another port than 9400
//
// The site is WordPress Playground: it runs in Node and needs no PHP or
// database installed. It is stopped with Ctrl+C. The plugin's files are read
// straight from the repo, so an edit shows on the next page load.
// blueprint.json logs in, activates the plugin, switches to the live site's
// theme and creates a test page.
//
// Playground keeps the saved site outside the repo, in
// ~/.wordpress-playground/sites/, one site per folder this is started from.
//
// The first start installs Playground into testmiljo/node_modules.

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// The folder name WordPress knows the plugin by on the site.
const PLUGINMAPP = "/wordpress/wp-content/plugins/smaspararguiden-verktyg";

// What the arguments ask for. An argument that is not known stops the start,
// so a misspelt --borja-om never opens the saved site instead.
export function tolkaArgument(argument) {
  const val = { tom: false, borjaOm: false, port: "9400" };
  for (const a of argument) {
    const port = /^--port=(\d{2,5})$/.exec(a);
    if (a === "--tom") val.tom = true;
    else if (a === "--borja-om") val.borjaOm = true;
    else if (port) val.port = port[1];
    else throw new Error(`Okänt argument: ${a}. Giltiga är --tom, --borja-om och --port=9401.`);
  }
  if (val.tom && val.borjaOm) throw new Error("--tom och --borja-om går inte ihop: en tom sajt sparas inte.");
  return val;
}

// Playground's arguments. `rot` is the repo's folder and `har` this one.
// The saved site uses Playground's start command, which keeps the site
// between runs; the unsaved one uses server, which keeps nothing. Both are run
// from the repo's folder, so the plugin can be mounted as ".": start only
// takes mounts as host:path, and a Windows path has a colon of its own.
export function playgroundArgument(val, rot, har) {
  const gemensamt = [
    "--port", val.port,
    "--blueprint", join(har, "blueprint.json"),
    // PHP notices and warnings are shown, so a mistake is seen here and not on the site.
    "--define-bool", "WP_DEBUG", "true",
  ];
  if (val.tom) return ["server", "--mount-dir", rot, PLUGINMAPP, ...gemensamt];
  return [
    "start", "--path", rot, "--no-auto-mount", "--skip-browser",
    "--mount", `.:${PLUGINMAPP}`,
    ...(val.borjaOm ? ["--reset"] : []),
    ...gemensamt,
  ];
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const har = fileURLToPath(new URL(".", import.meta.url));
  const rot = join(har, "..");
  let val;
  try {
    val = tolkaArgument(process.argv.slice(2));
  } catch (fel) {
    console.error(fel.message);
    process.exit(1);
  }

  const cli = join(har, "node_modules", "@wp-playground", "cli", "wp-playground.js");
  if (!existsSync(cli)) {
    console.log("Installerar WordPress Playground i testmiljo/node_modules. Det tar en stund första gången.");
    const svar = spawnSync("npm", ["install", "--no-fund", "--no-audit"], { cwd: har, stdio: "inherit", shell: true });
    if (svar.status !== 0 || !existsSync(cli)) {
      console.error("Installationen misslyckades. Se felet ovan.");
      process.exit(1);
    }
  }

  console.log(val.tom
    ? "Startar en tom testsajt som inte sparas."
    : val.borjaOm
      ? "Kastar den sparade testsajten och startar en ny."
      : "Startar den sparade testsajten.");
  console.log(`När det står "Ready!" finns testsidan på http://127.0.0.1:${val.port}/borja-har-test/`);
  const server = spawn(process.execPath, [cli, ...playgroundArgument(val, rot, har)], { cwd: rot, stdio: "inherit" });
  server.on("exit", (kod) => process.exit(kod ?? 0));
}
