// Starts a WordPress on this computer with the plugin from this folder, for
// trying a change before it is uploaded anywhere (DECISIONS.md 57):
//
//   node testmiljo/starta.js
//
// The site is WordPress Playground: it runs in Node, needs no PHP or database
// installed and is gone when this is stopped with Ctrl+C. The plugin's files
// are read straight from the repo, so an edit shows on the next page load.
// blueprint.json logs in, activates the plugin, switches to the live site's
// theme and creates a test page.
//
// The first start installs Playground into testmiljo/node_modules.

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const har = fileURLToPath(new URL(".", import.meta.url));
const rot = join(har, "..");
const PORT = "9400";
// The folder name WordPress knows the plugin by on the site.
const PLUGINMAPP = "/wordpress/wp-content/plugins/smaspararguiden-verktyg";

const cli = join(har, "node_modules", "@wp-playground", "cli", "wp-playground.js");
if (!existsSync(cli)) {
  console.log("Installerar WordPress Playground i testmiljo/node_modules. Det tar en stund första gången.");
  const svar = spawnSync("npm", ["install", "--no-fund", "--no-audit"], { cwd: har, stdio: "inherit", shell: true });
  if (svar.status !== 0 || !existsSync(cli)) {
    console.error("Installationen misslyckades. Se felet ovan.");
    process.exit(1);
  }
}

console.log(`Startar WordPress. När det står "Ready!" finns testsidan på http://127.0.0.1:${PORT}/borja-har-test/`);
const server = spawn(process.execPath, [
  cli, "server",
  "--port", PORT,
  "--mount-dir", rot, PLUGINMAPP,
  "--blueprint", join(har, "blueprint.json"),
  // PHP notices and warnings are shown, so a mistake is seen here and not on the site.
  "--define-bool", "WP_DEBUG", "true",
], { stdio: "inherit" });
server.on("exit", (kod) => process.exit(kod ?? 0));
