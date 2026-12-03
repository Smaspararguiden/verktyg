import { test } from "node:test";
import assert from "node:assert/strict";

import { parametrar } from "./parametrar.js";
import { affarskostnader, arligKostnad, berakna, billigasteKlass, courtage } from "./berakning.js";

const narall = (a, b, tolerans = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tolerans, `${a} är inte nära ${b}`);

const klass = (id) => parametrar.courtageklasser.varde.find((k) => k.id === id);

// 100 000 kr in Avanza Mini, traded in a foreign currency, with zero return.
const grund = (andra = {}) => ({
  belopp: 100000,
  avkastning: 0,
  fondAvgift: 0.002,
  etfAvgift: 0.0007,
  courtage: klass("avanza-mini"),
  spread: 0.002,
  valutavaxling: 0.0025,
  handlasISek: false,
  ...andra,
});

test("courtage: procent av beloppet, men minst minimiavgiften", () => {
  narall(courtage(klass("avanza-small"), 100000), 150);
  assert.equal(courtage(klass("avanza-small"), 10000), 39);
  // A flat fee is procent 0 with the fee as minimum.
  assert.equal(courtage(klass("nordnet-fast"), 1000000), 99);
  // The purchase that confirmed Nordnet Fast: 6 426 Lysa ETF at 101,80 kr.
  assert.equal(courtage(klass("nordnet-fast"), 654166.8), 99);
  narall(courtage(klass("avanza-fast"), 1000000), 450);
});

test("affärskostnader: courtage, halva spreaden och växling", () => {
  const k = affarskostnader(grund(), 100000);
  narall(k.courtage, 250);
  narall(k.spread, 100);
  narall(k.vaxling, 250);
  narall(k.totalt, 600);
  const sek = affarskostnader(grund({ handlasISek: true }), 100000);
  assert.equal(sek.vaxling, 0);
  narall(sek.totalt, 350);
});

test("utan avkastning: avgifterna dras på värdet i början av året", () => {
  const { kop, ar } = berakna(parametrar, grund());
  assert.equal(ar.length, parametrar.antalAr.varde);
  narall(kop.totalt, 600);
  narall(ar[0].fond, 100000 * (1 - 0.002));
  narall(ar[9].fond, 100000 * (1 - 0.002) ** 10);
  const etf = 99400 * (1 - 0.0007);
  narall(ar[0].etfBehall, etf);
  // Selling costs are taken on the value at the time of the sale.
  narall(ar[0].salj.courtage, 0.0025 * etf);
  narall(ar[0].etfSald, etf * (1 - 0.0025 - 0.001 - 0.0025));
  narall(ar[0].skillnad, ar[0].etfSald - ar[0].fond);
  narall(ar[0].avgifterFond, 200);
  narall(ar[0].avgifterEtf, 600 + 99400 * 0.0007 + ar[0].salj.totalt);
  // With zero return the yearly cost is the share lost per year.
  narall(ar[0].fondKostnad, 0.002);
  narall(ar[0].etfKostnad, 1 - ar[0].etfSald / 100000);
});

test("med avkastning: båda växer lika mycket före avgifterna", () => {
  const { ar } = berakna(parametrar, grund({ avkastning: 0.05 }));
  narall(ar[0].fond, 100000 * 1.05 - 200);
  narall(ar[1].fond, ar[0].fond * 1.05 - ar[0].fond * 0.002);
  narall(ar[0].etfBehall, 99400 * 1.05 - 99400 * 0.0007);
  narall(arligKostnad(100000 * 1.05 ** 3, 100000, 0.05, 3), 0);
});

test("brytpunkt: första året då den sålda ETF:en är värd minst lika mycket som fonden", () => {
  const { ar, brytpunkt } = berakna(parametrar, grund());
  assert.ok(brytpunkt > 1);
  assert.ok(ar[brytpunkt - 2].skillnad < 0);
  assert.ok(ar[brytpunkt - 1].skillnad >= 0);
});

test("brytpunkt: aldrig om ETF:en har samma eller högre avgift", () => {
  assert.equal(berakna(parametrar, grund({ etfAvgift: 0.003 })).brytpunkt, null);
  assert.equal(berakna(parametrar, grund({ etfAvgift: 0.002 })).brytpunkt, null);
});

test("parameterfilen: standardklassen finns och varje klass är rimlig", () => {
  assert.ok(klass(parametrar.standardCourtage.varde));
  const id = new Set();
  for (const k of parametrar.courtageklasser.varde) {
    assert.ok(!id.has(k.id), `${k.id} finns två gånger`);
    id.add(k.id);
    assert.ok(k.procent >= 0 && k.procent < 0.01, k.id);
    assert.ok(k.minimum >= 0, k.id);
  }
  for (const post of Object.values(parametrar)) {
    assert.ok(post.beskrivning && post.kalla, "varje värde har beskrivning och källa");
  }
  assert.equal(typeof parametrar.handlasISek.varde, "boolean");
});

test("exemplet: Avanza Global mot Lysas ETF med Avanza Mini, 100 000 kr och 5 %", () => {
  // Mini: 250 kr courtage and half of 0.10 % spread at purchase, no exchange
  // fee. With 5 % a year the sold ETF catches up with the fund in year 16.
  const p = parametrar;
  const { kop, ar, brytpunkt } = berakna(p, {
    belopp: p.belopp.varde,
    avkastning: p.avkastning.varde,
    fondAvgift: p.fondAvgift.varde,
    etfAvgift: p.etfAvgift.varde,
    courtage: klass(p.standardCourtage.varde),
    spread: p.spread.varde,
    valutavaxling: p.handlasISek.varde ? 0 : p.valutavaxling.varde,
    handlasISek: p.handlasISek.varde,
  });
  narall(kop.totalt, 300);
  assert.equal(brytpunkt, 16);
  assert.equal(Math.round(ar[9].skillnad), -354);
  assert.ok(p.jamforelseAr.varde >= 1);
  assert.ok(p.jamforelseAr.varde <= p.antalAr.varde);
});

test("exakt brytpunkt: där kostnadslinjerna korsar varandra, mellan året före och brytpunkten", () => {
  const p = parametrar;
  const indata = (belopp, id) => ({
    belopp, avkastning: p.avkastning.varde, fondAvgift: p.fondAvgift.varde, etfAvgift: p.etfAvgift.varde,
    courtage: klass(id), spread: p.spread.varde, valutavaxling: 0, handlasISek: true,
  });
  const { ar, brytpunkt, brytpunktExakt } = berakna(p, indata(100000, "avanza-medium"));
  assert.equal(brytpunkt, 7);
  assert.ok(brytpunktExakt > 6 && brytpunktExakt < 7);
  // On the straight lines between year 6 and 7 the two costs are equal there.
  const andel = brytpunktExakt - 6;
  const linje = (nyckel) => ar[5][nyckel] + andel * (ar[6][nyckel] - ar[5][nyckel]);
  narall(linje("fondKostnad"), linje("etfKostnad"));

  // Cheaper already the first year: the line is at year 1.
  const forsta = berakna(p, { ...indata(1000000, "nordnet-fast"), fondAvgift: 0.0019 });
  assert.equal(forsta.brytpunkt, 1);
  assert.equal(forsta.brytpunktExakt, 1);

  const ingen = berakna(p, { ...indata(100000, "avanza-mini"), etfAvgift: p.fondAvgift.varde });
  assert.equal(ingen.brytpunkt, null);
  assert.equal(ingen.brytpunktExakt, null);
});

test("billigaste courtageklassen för beloppet, bland en banks klasser", () => {
  const avanza = parametrar.courtageklasser.varde.filter((k) => k.bank === "avanza");
  const nordnet = parametrar.courtageklasser.varde.filter((k) => k.bank === "nordnet" && !k.utland);
  assert.equal(billigasteKlass(avanza, 10000).id, "avanza-mini");
  assert.equal(billigasteKlass(avanza, 50000).id, "avanza-medium");
  assert.equal(billigasteKlass(avanza, 500000).id, "avanza-fast");
  assert.equal(billigasteKlass(nordnet, 10000).id, "nordnet-mini");
  assert.equal(billigasteKlass(nordnet, 100000).id, "nordnet-mellan");
  assert.equal(billigasteKlass(nordnet, 1000000).id, "nordnet-fast");
  // Every class belongs to Avanza or Nordnet, so the buttons can find it.
  for (const k of parametrar.courtageklasser.varde) {
    assert.ok(["avanza", "nordnet"].includes(k.bank));
    assert.equal(typeof k.utland, "boolean");
  }
});
