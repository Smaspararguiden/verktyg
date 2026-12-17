// Builds the zip file that is uploaded to WordPress (DECISIONS.md 51).
//
//   node publicering/zip.js 0.1.17
//
// writes dist/smaspararguiden-verktyg.zip. Everything lies in one folder named
// smaspararguiden-verktyg, the name WordPress knows the plugin by; with any
// other name WordPress installs a second copy beside the first. The version
// given is written into the plugin's header, so WordPress shows which copy is
// installed. The GitHub Action in .github/workflows/zip.yml runs this when a
// release is published, with the release's tag as the version.
//
// Uses only Node's own modules, like the rest of the repo.

import { readdirSync, readFileSync, statSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateRawSync } from "node:zlib";

export const MAPP = "smaspararguiden-verktyg";
const HUVUDFIL = "smaspararguiden-verktyg.php";
const PHP_FILER = [HUVUDFIL, "pluginkod.php"];

// The files the plugin needs, as paths relative to the repo root: the PHP
// files, and from every folder the plugin serves (a top-level folder with a
// visning.js: the tools, and borja-har) the scripts and stylesheets it loads.
// Tests, previews and fonts stay out; on the site the theme sets the font.
export function filerIPluginen(rot) {
  const verktyg = readdirSync(rot)
    .filter((namn) => statSync(join(rot, namn)).isDirectory() && existsSync(join(rot, namn, "visning.js")))
    .sort();
  const filer = [...PHP_FILER];
  for (const v of verktyg) {
    for (const fil of readdirSync(join(rot, v)).sort()) {
      if (/\.(js|css)$/.test(fil) && !fil.endsWith(".test.js")) filer.push(`${v}/${fil}`);
    }
  }
  return filer;
}

// "0.1.17" or "v0.1.17" as given by a tag; anything else is refused, so a
// mistyped tag never reaches the site.
export function versionFran(text) {
  const m = /^v?(\d+\.\d+\.\d+)$/.exec(String(text).trim());
  if (!m) throw new Error(`Ogiltigt versionsnummer: "${text}". Skriv till exempel 0.1.17 eller v0.1.17.`);
  return m[1];
}

// The plugin header with the version replaced.
export function medVersion(php, version) {
  const ny = php.replace(/^(\s*\*\s*Version:\s*).*$/m, `$1${version}`);
  if (ny === php && !php.includes(`Version: ${version}`)) throw new Error("Hittade ingen Version-rad i pluginens huvud.");
  return ny;
}

// A zip archive of { namn, data } entries, deflated. Folders are entries whose
// name ends in "/" and have no data.
export function zip(poster) {
  const lokala = [];
  const katalog = [];
  let offset = 0;
  for (const { namn, data = Buffer.alloc(0) } of poster) {
    const namnBytes = Buffer.from(namn, "utf8");
    const packad = data.length ? deflateRawSync(data) : data;
    const metod = data.length ? 8 : 0;
    const summa = crc32(data) >>> 0;
    // Time and date fields: 2026-01-01 00:00, fixed so a build is repeatable.
    const tid = 0;
    const datum = ((2026 - 1980) << 9) | (1 << 5) | 1;

    const lokal = Buffer.alloc(30);
    lokal.writeUInt32LE(0x04034b50, 0);
    lokal.writeUInt16LE(20, 4);
    lokal.writeUInt16LE(0x0800, 6); // file names are UTF-8
    lokal.writeUInt16LE(metod, 8);
    lokal.writeUInt16LE(tid, 10);
    lokal.writeUInt16LE(datum, 12);
    lokal.writeUInt32LE(summa, 14);
    lokal.writeUInt32LE(packad.length, 18);
    lokal.writeUInt32LE(data.length, 22);
    lokal.writeUInt16LE(namnBytes.length, 26);
    lokal.writeUInt16LE(0, 28);
    lokala.push(lokal, namnBytes, packad);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(metod, 10);
    central.writeUInt16LE(tid, 12);
    central.writeUInt16LE(datum, 14);
    central.writeUInt32LE(summa, 16);
    central.writeUInt32LE(packad.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(namnBytes.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(namn.endsWith("/") ? 0x10 : 0, 38);
    central.writeUInt32LE(offset, 42);
    katalog.push(central, namnBytes);

    offset += lokal.length + namnBytes.length + packad.length;
  }
  const katalogData = Buffer.concat(katalog);
  const slut = Buffer.alloc(22);
  slut.writeUInt32LE(0x06054b50, 0);
  slut.writeUInt16LE(poster.length, 8);
  slut.writeUInt16LE(poster.length, 10);
  slut.writeUInt32LE(katalogData.length, 12);
  slut.writeUInt32LE(offset, 16);
  return Buffer.concat([...lokala, katalogData, slut]);
}

// The plugin's zip, as a Buffer, with `version` in the header.
export function pluginZip(rot, version) {
  const filer = filerIPluginen(rot);
  const mappar = [...new Set(filer.filter((f) => f.includes("/")).map((f) => f.split("/")[0]))];
  const poster = [{ namn: `${MAPP}/` }, ...mappar.map((m) => ({ namn: `${MAPP}/${m}/` }))];
  for (const fil of filer) {
    let data = readFileSync(join(rot, fil));
    if (fil === HUVUDFIL) data = Buffer.from(medVersion(data.toString("utf8"), version), "utf8");
    poster.push({ namn: `${MAPP}/${fil}`, data });
  }
  return zip(poster);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const rot = fileURLToPath(new URL("..", import.meta.url));
  const version = versionFran(process.argv[2] ?? "");
  mkdirSync(join(rot, "dist"), { recursive: true });
  const ut = join(rot, "dist", `${MAPP}.zip`);
  writeFileSync(ut, pluginZip(rot, version));
  console.log(`${ut} (version ${version}):\n  ${filerIPluginen(rot).join("\n  ")}`);
}
