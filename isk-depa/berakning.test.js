import { test } from "node:test";
import assert from "node:assert/strict";

import { parametrar } from "./parametrar.js";
import {
  aktieandelIskSammaRisk, arForAr, berakna, dagensPengar, depaSkattVidForsaljning,
  forstaAretDepaBattre, iskSkatt, manadsranta, simulera,
} from "./berakning.js";

const narall = (a, b, tolerans = 0.01) =>
  assert.ok(Math.abs(a - b) <= tolerans, `${a} är inte nära ${b}`);

// Input without interest, fees, fund tax or tax-free amount unless a test adds
// them. The cost basis follows the start amount (new money) unless given.
const grund = (andra = {}) => {
  const indata = {
    startbelopp: 100000,
    manadssparande: 0,
    // The 2026 ISK tax, which the checked cases below were read with.
    iskSkattesats: 0.01065,
    kontoranta: 0,
    avgiftIsk: 0,
    avgiftDepa: 0,
    andelAvForlustTillbaka: 0.21,
    andelIsk: 1,
    andelDepa: 1,
    medFribelopp: false,
    fonder: false,
    ...andra,
  };
  return { omkostnad: indata.startbelopp, ...indata };
};

const ettAr = (r) => ({ namn: "test", forstaAret: r, ovrigaAr: r });


test("ISK-skatten stämmer med Handelsbankens och Rika tillsammans exempel", () => {
  // 500 000 kr capital base, 300 000 kr tax free.
  // 1.065 % is 2026 (bond rate 2.55 %), 1.227 % a bond rate of 3.09 %.
  narall(iskSkatt(500000, 0.01065, 300000), 2130);
  narall(iskSkatt(500000, 0.01227, 300000), 2454);
  narall(iskSkatt(1000000, 0.01065, 300000), 7455);
});

test("ingen ISK-skatt under fribeloppet, och parameterns värde är 2027 års skatt", () => {
  assert.equal(iskSkatt(250000, 0.01164, 300000), 0);
  assert.equal(parametrar.iskSkattesats.varde, 0.01164);
});

test("kapitalunderlaget är ISK:ns värde 1 januari, utan årets insättningar", () => {
  const rader = simulera(parametrar, grund({ startbelopp: 0, manadssparande: 1000 }), ettAr(0), 2);
  assert.equal(rader[0].kapitalunderlag, 0);
  narall(rader[1].kapitalunderlag, 12000);
});

test("ISK ett år: skatten på värdet 1 januari dras i slutet av året", () => {
  const rader = simulera(parametrar, grund(), ettAr(0.08), 1);
  narall(rader[0].iskTotalt, 108000 - 100000 * 0.01065);
});

test("Andreas kontrollark: 1 000 000 kr, fribelopp, 8 % och 0,1 % avgift", () => {
  const indata = grund({ startbelopp: 1000000, medFribelopp: true, avgiftIsk: 0.001, avgiftDepa: 0.001 });
  const rader = simulera(parametrar, indata, ettAr(0.08), 1);
  narall(rader[0].iskSkatt, 7455);
  narall(rader[0].iskTotalt, 1071545);
  narall(rader[0].depa, 1079000);
  narall(rader[0].depaTotalt, 1055300);
});

test("fondens avgift dras på värdet 1 januari från aktierna, inte från sparkontot", () => {
  const indata = grund({ iskSkattesats: 0, avgiftIsk: 0.001, avgiftDepa: 0.001, kontoranta: 0.02,
    andelIsk: 0.5, andelDepa: 0.5 });
  const rader = simulera(parametrar, indata, ettAr(0.08), 1);
  // 50 000 kr in equities grows 8 %, less 0.1 % of 50 000. Account: 2 % taxed at 30 %.
  const aktier = 50000 * 1.08 - 50;
  const konto = 50000 * (1 + 0.02 * 0.7);
  narall(rader[0].avgiftIsk, 50);
  narall(rader[0].iskTotalt, aktier + konto);
  narall(rader[0].depa, aktier);
});

test("fonden på ISK och fonden på depån kan ha olika avgift", () => {
  const indata = grund({ iskSkattesats: 0, avgiftIsk: 0, avgiftDepa: 0.01 });
  const rader = simulera(parametrar, indata, ettAr(0), 1);
  narall(rader[0].avgiftIsk, 0);
  narall(rader[0].avgiftDepa, 1000);
  narall(rader[0].iskTotalt, 100000);
  // The fee makes a 1 000 kr loss on the depå, and 21 % of it comes back.
  narall(rader[0].depaTotalt, 99000 + 1000 * 0.21);
});

test("depå ett år: 30 % på vinsten, och fondskatten på värdet 1 januari", () => {
  const utanFond = simulera(parametrar, grund(), ettAr(0.1), 1);
  narall(utanFond[0].depaTotalt, 107000);
  const medFond = simulera(parametrar, grund({ fonder: true }), ettAr(0), 1);
  narall(medFond[0].fondskatt, 120);
  // The fund tax lowers the value below cost, so the sale gives a small refund.
  narall(medFond[0].depaTotalt, 100000 - 120 + 120 * 0.21);
});

test("schablonmetoden: vinsten beskattas med högst 80 % av försäljningspriset", () => {
  // Bought for 100 000, sold for 1 000 000: 900 000 gain, but at most 800 000 taxed.
  narall(depaSkattVidForsaljning(parametrar, 1000000, 100000, 0.21), 240000);
  // Bought for 300 000: the real cost basis is higher, so it is used.
  narall(depaSkattVidForsaljning(parametrar, 1000000, 300000, 0.21), 210000);
  // Exactly at the line both methods give the same tax.
  narall(depaSkattVidForsaljning(parametrar, 1000000, 200000, 0.21), 240000);
});

test("förlust på depån: den valda andelen kommer tillbaka", () => {
  narall(depaSkattVidForsaljning(parametrar, 50000, 100000, 0.21), -10500);
  narall(depaSkattVidForsaljning(parametrar, 50000, 100000, 0.147), -7350);
  assert.ok(Object.is(depaSkattVidForsaljning(parametrar, 50000, 100000, 0), -0));
  const rader = simulera(parametrar, grund(), ettAr(-0.5), 1);
  narall(rader[0].depaTotalt, 60500);
  assert.equal(rader[0].depaMedAvdrag, true);
  assert.equal(rader[0].iskMedAvdrag, false);
});

test("utan förlustavdrag markeras inget belopp", () => {
  const rader = simulera(parametrar, grund({ andelAvForlustTillbaka: 0 }), ettAr(-0.5), 1);
  narall(rader[0].depaTotalt, 50000);
  assert.equal(rader[0].depaMedAvdrag, false);
});

test("förlustalternativen: 30, 21, 14,7 och 0 %, med villkor utom för 0 %", () => {
  const alt = parametrar.andelAvForlustTillbaka.alternativ;
  assert.deepEqual(alt.map((a) => a.varde), [0.3, 0.21, 0.147, 0]);
  // 14.7 % is 70 % deductible at the 21 % reduction above 100 000 kr.
  narall(0.7 * 0.21, 0.147, 1e-12);
  for (const a of alt) assert.equal(Boolean(a.villkor), a.varde > 0, a.text);
  assert.ok(alt.some((a) => a.varde === parametrar.andelAvForlustTillbaka.varde));
});

test("upparbetad vinst: ISK-alternativet säljer och betalar skatten först", () => {
  // 1 000 000 kr bought for 600 000: 120 000 kr in tax to move it to the ISK.
  const indata = grund({ startbelopp: 1000000, omkostnad: 600000, iskSkattesats: 0 });
  const stilla = simulera(parametrar, indata, ettAr(0), 1);
  narall(stilla[0].iskTotalt, 880000);
  narall(stilla[0].depaTotalt, 880000);
  // With 10 %: the ISK grows 880 000, the depå 1 000 000 and pays its tax later.
  const upp = simulera(parametrar, indata, ettAr(0.1), 1);
  narall(upp[0].iskTotalt, 968000);
  narall(upp[0].depaTotalt, 1100000 - 0.3 * 500000);
});

test("upparbetad vinst: depån säljer bara det som går till sparkontot", () => {
  const indata = grund({ startbelopp: 1000000, omkostnad: 600000, iskSkattesats: 0, andelDepa: 0.5 });
  const rader = simulera(parametrar, indata, ettAr(0), 1);
  // Half is sold: 200 000 gain, 60 000 tax. Half stays, bought for 300 000.
  narall(rader[0].kontoDepa, 440000);
  narall(rader[0].omkostnad, 300000);
  narall(rader[0].depaTotalt, 880000);
});

test("förlust på den gamla fonden: ISK-alternativet får tillbaka sin andel", () => {
  const indata = grund({ startbelopp: 1000000, omkostnad: 1200000, iskSkattesats: 0 });
  const rader = simulera(parametrar, indata, ettAr(0), 1);
  narall(rader[0].iskTotalt, 1000000 + 200000 * 0.21);
  assert.equal(rader[0].iskMedAvdrag, true);
});

test("sparkontot: räntan beskattas med 30 % varje år", () => {
  const rader = simulera(parametrar, grund({ kontoranta: 0.02, andelIsk: 0, andelDepa: 0 }), ettAr(0), 2);
  narall(rader[0].kontoIsk, 101400);
  narall(rader[1].kontoDepa, 101400 * 1.014);
});

test("aktieandel på ISK för samma risk som en given andel på depån", () => {
  narall(aktieandelIskSammaRisk(1, 0.21), 0.79, 1e-12);
  narall(aktieandelIskSammaRisk(1, 0.3), 0.7, 1e-12);
  narall(aktieandelIskSammaRisk(1, 0), 1, 1e-12);
});

test("samma risk: efter kraschen förlorar 70 % på ISK lika mycket som 100 % på depån", () => {
  // Without ISK tax, interest and fund tax, and 30 % of a loss back, the depå
  // with 100 % equities must end exactly where the ISK with 70 % does.
  const indata = grund({ iskSkattesats: 0, andelAvForlustTillbaka: 0.3, andelIsk: 0.7, andelDepa: 1 });
  const krasch = berakna(parametrar, indata).find((s) => s.namn === "Krasch år 1");
  const ettArSenare = krasch.horisonter.find((h) => h.ar === 1);
  narall(ettArSenare.isk, 70000 * 0.7 + 30000);
  narall(ettArSenare.depa, 70000 * 0.7 + 30000);
  assert.equal(ettArSenare.depaMedAvdrag, true);
});

test("kraschen är artiklarnas: 30 % ner första året, sedan 8 %", () => {
  const krasch = parametrar.scenarier.varde.find((s) => s.namn === "Krasch år 1");
  assert.deepEqual([krasch.forstaAret, krasch.ovrigaAr], [-0.3, 0.08]);
});

test("utan skatter på ISK och utan avkastning blir allt lika", () => {
  const scenarier = berakna(parametrar, grund({ iskSkattesats: 0, manadssparande: 500 }));
  const noll = scenarier.find((s) => s.namn === "Nominellt noll");
  for (const h of noll.horisonter) {
    narall(h.isk, h.depa);
    narall(h.isk, 100000 + 500 * 12 * h.ar);
  }
});

test("berakna ger varje horisont för varje scenario, med scenariots avkastning", () => {
  const scenarier = berakna(parametrar, grund());
  assert.equal(scenarier.length, parametrar.scenarier.varde.length);
  for (const [i, s] of scenarier.entries()) {
    assert.deepEqual(s.horisonter.map((h) => h.ar), parametrar.horisonter.varde);
    assert.equal(s.scenario, parametrar.scenarier.varde[i]);
  }
});

test("artiklarnas tabell: 1 miljon, 100 % på båda, efter tio år", () => {
  // 2027 ISK tax, 0.1 % fee on both, fund tax on the depå, 21 % of a loss back.
  const indata = grund({ startbelopp: 1000000, iskSkattesats: 0.01164, avgiftIsk: 0.001,
    avgiftDepa: 0.001, fonder: true });
  const tio = (namn) => berakna(parametrar, indata).find((s) => s.namn === namn).horisonter
    .find((h) => h.ar === 10);
  narall(tio("Normalläge").isk, 1919151, 1);
  narall(tio("Normalläge").depa, 1780743, 1);
  narall(tio("Nominellt noll").isk, 880553, 1);
  narall(tio("Nominellt noll").depa, 982791, 1);
  const krasch = berakna(parametrar, indata).find((s) => s.namn === "Krasch år 1").horisonter
    .find((h) => h.ar === 1);
  narall(krasch.isk, 687360, 1);
  narall(krasch.depa, 761262, 1);
});

test("månadsräntan blir årsräntan efter tolv månader", () => {
  narall(Math.pow(1 + manadsranta(0.08), 12), 1.08, 1e-12);
  narall(Math.pow(1 + manadsranta(-0.5), 12), 0.5, 1e-12);
});

// Cases read from Rika tillsammans' ISK/KF/AF calculator on 2026-11-25
// (rikatillsammans.se/verktyg/isk-kf-af-jamfor/), with its defaults:
// government bond rate 2.55 %, tax-free amount, 7 % return, 30 % on gains.
// Rika compounds 7 %/12 each month, which is about 7.23 % a year in our terms.
const rikasAvkastning = Math.pow(1 + 0.07 / 12, 12) - 1;
const rika = (andra) => grund({ andelAvForlustTillbaka: 0.3, medFribelopp: true, ...andra });

test("Rika tillsammans: ISK blir något högre hos oss, under 1 %", () => {
  // Rika uses Skatteverket's quarterly capital base; we tax only the value on
  // 1 January, which leaves the ISK slightly higher.
  for (const [indata, ar, rikasVarde] of [
    [rika({ manadssparande: 1000 }), 10, 374257],
    [rika({ startbelopp: 1000000 }), 30, 6226676],
  ]) {
    const isk = simulera(parametrar, indata, ettAr(rikasAvkastning), ar).at(-1).iskTotalt;
    assert.ok(isk > rikasVarde && isk < rikasVarde * 1.01, `${isk} mot Rikas ${rikasVarde}`);
  }
});

test("Rika tillsammans: depån utan fondskatt blir exakt lika", () => {
  // Rika's result with the annual AF tax set to 0.
  const rader = simulera(parametrar, rika({ manadssparande: 1000 }), ettAr(rikasAvkastning), 10);
  narall(rader.at(-1).depaTotalt, 328542, 1);
});

test("Rika tillsammans: med fondskatt blir depån något högre hos oss", () => {
  // Rika taxes the full growth at sale as if the fund tax had never been paid;
  // we tax the gain on what is left in the account. The gap stays below 1 %.
  // Rika does not use the schablonmetoden at sale, so neither does this test:
  // after 30 years the gain is over 80 % of the value.
  const utanSchablon = structuredClone(parametrar);
  utanSchablon.schablonOmkostnad.varde = 0;
  for (const [indata, ar, rikasVarde] of [
    [rika({ manadssparande: 1000, fonder: true }), 10, 325541],
    [rika({ startbelopp: 1000000, fonder: true }), 30, 5759185],
  ]) {
    const depa = simulera(utanSchablon, indata, ettAr(rikasAvkastning), ar).at(-1).depaTotalt;
    assert.ok(depa > rikasVarde && depa < rikasVarde * 1.01, `${depa} mot Rikas ${rikasVarde}`);
  }
});

test("dagens pengar: 2 % inflation per år räknas bort", () => {
  narall(dagensPengar(parametrar, 102000, 1), 100000);
  narall(dagensPengar(parametrar, 100000 * 1.02 ** 30, 30), 100000);
  assert.equal(dagensPengar(parametrar, 5000, 0), 5000);
});

test("år för år: egen avkastning, år 0 och värdet i dagens pengar", () => {
  const indata = grund({ iskSkattesats: 0, andelIsk: 0.5, andelDepa: 0.8 });
  const rader = arForAr(parametrar, indata, 0.1, 3);
  assert.equal(rader.length, 4);
  // Year 0 is the start amount in both, before return and tax.
  assert.deepEqual([rader[0].ar, rader[0].iskTotalt, rader[0].depaTotalt, rader[0].iskIDagensPengar],
    [0, 100000, 100000, 100000]);
  // Same as simulera with that return every year.
  const direkt = simulera(parametrar, indata, ettAr(0.1), 3);
  narall(rader[3].iskTotalt, direkt[2].iskTotalt);
  narall(rader[3].depaTotalt, direkt[2].depaTotalt);
  // Year 1: half the ISK money grows 10 %, the other half stays on the account.
  narall(rader[1].iskTotalt, 105000);
  narall(rader[1].iskIDagensPengar, 105000 / 1.02);
  narall(rader[3].depaIDagensPengar, rader[3].depaTotalt / 1.02 ** 3);
});

test("år för år med upparbetad vinst: år 0 är det som blir kvar om allt säljs i dag", () => {
  const indata = grund({ startbelopp: 1000000, omkostnad: 600000 });
  const rader = arForAr(parametrar, indata, 0.08, 1);
  narall(rader[0].skattForsaljning, 120000);
  narall(rader[0].iskTotalt, 880000);
  narall(rader[0].depaTotalt, 880000);
});

test("första året depån ger mer än ISK", () => {
  const rad = (ar, iskTotalt, depaTotalt) => ({ ar, iskTotalt, depaTotalt });
  assert.equal(forstaAretDepaBattre([rad(1, 100, 99), rad(2, 101, 102), rad(3, 103, 104)]), 2);
  assert.equal(forstaAretDepaBattre([rad(1, 100, 101)]), 1);
  assert.equal(forstaAretDepaBattre([rad(1, 100, 100), rad(2, 101, 100)]), null);
});
