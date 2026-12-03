// Calculation module for the ISK vs depå simulator. Takes the parameters (see
// parametrar.js) and the user's input and returns numbers. Knows nothing
// about the page and holds no numbers of its own.
//
// Two portfolios are compared, each split between equities and a savings
// account: one with the equities on an ISK, one with them on a depå. The
// simulation runs month by month in nominal kronor. Taxes are settled at the
// end of each year; the depå is sold, and its gain taxed, at each horizon.
// The ISK tax and the fund fees are based on the value at the start of the
// year, which is easy to follow and to check in a spreadsheet (DECISIONS.md
// 47).
//
// The start amount may already sit in a fund on a depå with an untaxed gain
// (indata.omkostnad below the start amount). The ISK portfolio then sells it
// all and pays the tax before the money goes onto the ISK; the depå portfolio
// sells only the part that goes to the savings account.

const MANADER = 12;

// ISK tax in kronor for a year's capital base.
export function iskSkatt(kapitalunderlag, iskSkattesats, fribelopp) {
  const beskattat = Math.max(0, kapitalunderlag - fribelopp);
  return beskattat * iskSkattesats;
}

// The equity share on the ISK that gives the same risk after tax as a given
// share on the depå: the state carries part of a loss on the depå, so the
// saver carries only (1 - that part) of each krona in equities.
export function aktieandelIskSammaRisk(andelDepa, andelAvForlustTillbaka) {
  return andelDepa * (1 - andelAvForlustTillbaka);
}

// Monthly rate that compounds to the given yearly rate.
export function manadsranta(arlig) {
  return Math.pow(1 + arlig, 1 / MANADER) - 1;
}

// Tax when a holding on the depå is sold: on the gain, or a refund on a loss.
// The cost basis is never taken lower than the schablonmetoden's share of the
// sale price, since the seller picks that method whenever it gives the lower
// tax (DECISIONS.md 45).
export function depaSkattVidForsaljning(p, varde, omkostnad, andelAvForlustTillbaka) {
  const vinst = varde - Math.max(omkostnad, varde * p.schablonOmkostnad.varde);
  return vinst >= 0 ? vinst * p.skattesatsKapital.varde : vinst * andelAvForlustTillbaka;
}

// Tax when a share of the start amount is sold out of the old fund. The cost
// basis follows the same share (genomsnittsmetoden).
function skattVidStart(p, indata, andelSald) {
  if (andelSald <= 0) return 0;
  return depaSkattVidForsaljning(p, indata.startbelopp * andelSald, indata.omkostnad * andelSald,
    indata.andelAvForlustTillbaka);
}

// Runs one return path for `antalAr` years. Returns one row per year, with
// values at the end of the year after that year's taxes; `depaEfterForsaljning`
// is what the depå holds if it is sold then. `iskMedAvdrag` and
// `depaMedAvdrag` mark the totals that count on getting part of a loss back.
export function simulera(p, indata, scenario, antalAr) {
  const s = p.skattesatsKapital.varde;
  const { andelIsk, andelDepa } = indata;
  const fribelopp = indata.medFribelopp ? p.fribelopp.varde : 0;
  const rKonto = manadsranta(indata.kontoranta);

  // The start: the ISK portfolio sells the whole old holding, the depå
  // portfolio only the part that goes to the savings account.
  const skattStartIsk = skattVidStart(p, indata, 1);
  const skattStartDepa = skattVidStart(p, indata, 1 - andelDepa);
  const nettoIsk = indata.startbelopp - skattStartIsk;
  let isk = nettoIsk * andelIsk;
  let kontoIsk = nettoIsk * (1 - andelIsk);
  let depa = indata.startbelopp * andelDepa;
  let kontoDepa = indata.startbelopp * (1 - andelDepa) - skattStartDepa;
  let omkostnad = indata.omkostnad * andelDepa;
  let insatt = indata.startbelopp;

  const rader = [];
  for (let ar = 1; ar <= antalAr; ar++) {
    const rAktier = manadsranta(ar === 1 ? scenario.forstaAret : scenario.ovrigaAr);
    const iskForstaJanuari = isk;
    const depaForstaJanuari = depa;
    let rantaIsk = 0;
    let rantaDepa = 0;

    for (let m = 0; m < MANADER; m++) {
      const insattning = indata.manadssparande;
      insatt += insattning;
      isk += insattning * andelIsk;
      kontoIsk += insattning * (1 - andelIsk);
      depa += insattning * andelDepa;
      omkostnad += insattning * andelDepa;
      kontoDepa += insattning * (1 - andelDepa);

      isk *= 1 + rAktier;
      depa *= 1 + rAktier;
      rantaIsk += kontoIsk * rKonto;
      kontoIsk *= 1 + rKonto;
      rantaDepa += kontoDepa * rKonto;
      kontoDepa *= 1 + rKonto;
    }

    // Year-end fees and taxes, taken from the accounts themselves.
    const avgiftIsk = iskForstaJanuari * indata.avgiftIsk;
    const avgiftDepa = depaForstaJanuari * indata.avgiftDepa;
    isk -= avgiftIsk;
    depa -= avgiftDepa;
    const kapitalunderlag = iskForstaJanuari;
    const skattIsk = iskSkatt(kapitalunderlag, indata.iskSkattesats, fribelopp);
    isk -= skattIsk;
    const fondskatt = indata.fonder ? depaForstaJanuari * p.fondSchablon.varde * s : 0;
    depa -= fondskatt;
    kontoIsk -= rantaIsk * s;
    kontoDepa -= rantaDepa * s;

    const skattForsaljning = depaSkattVidForsaljning(p, depa, omkostnad, indata.andelAvForlustTillbaka);
    const depaEfterForsaljning = depa - skattForsaljning;
    rader.push({
      ar,
      insatt,
      kapitalunderlag,
      avgiftIsk,
      avgiftDepa,
      iskSkatt: skattIsk,
      isk,
      kontoIsk,
      iskTotalt: isk + kontoIsk,
      fondskatt,
      depa,
      omkostnad,
      skattForsaljning,
      depaEfterForsaljning,
      kontoDepa,
      depaTotalt: depaEfterForsaljning + kontoDepa,
      iskMedAvdrag: skattStartIsk < 0,
      depaMedAvdrag: skattForsaljning < 0 || skattStartDepa < 0,
    });
  }
  return rader;
}

// The scenarios of the parameter file with the user's own amounts, shares,
// taxes and fees: every horizon for every scenario.
// Indata: { startbelopp, omkostnad, manadssparande, iskSkattesats, kontoranta,
// avgiftIsk, avgiftDepa, andelAvForlustTillbaka, andelIsk, andelDepa,
// medFribelopp, fonder }.
export function berakna(p, indata) {
  const horisonter = p.horisonter.varde;
  const langst = Math.max(...horisonter);
  return p.scenarier.varde.map((scenario) => {
    const ar = simulera(p, indata, scenario, langst);
    return {
      namn: scenario.namn,
      scenario,
      horisonter: horisonter.map((h) => {
        const rad = ar[h - 1];
        return {
          ar: h,
          isk: rad.iskTotalt,
          depa: rad.depaTotalt,
          iskMedAvdrag: rad.iskMedAvdrag,
          depaMedAvdrag: rad.depaMedAvdrag,
        };
      }),
    };
  });
}

// An amount at the end of year `ar` in today's money, deflated by the
// parameter file's inflation.
export function dagensPengar(p, belopp, ar) {
  return belopp / Math.pow(1 + p.inflation.varde, ar);
}

// The year-by-year comparison with the user's own yearly return. Returns a
// row for year 0 (what is left if everything is sold today, before any
// return) and then simulera's rows, with each total also in today's money.
export function arForAr(p, indata, avkastning, antalAr) {
  const skattStart = skattVidStart(p, indata, 1);
  const idag = indata.startbelopp - skattStart;
  const start = {
    ar: 0,
    insatt: indata.startbelopp,
    iskSkatt: 0,
    iskTotalt: idag,
    fondskatt: 0,
    skattForsaljning: skattStart,
    depaTotalt: idag,
    iskMedAvdrag: skattStart < 0,
    depaMedAvdrag: skattStart < 0,
  };
  const rader = simulera(p, indata, { forstaAret: avkastning, ovrigaAr: avkastning }, antalAr);
  return [start, ...rader].map((rad) => ({
    ...rad,
    iskIDagensPengar: dagensPengar(p, rad.iskTotalt, rad.ar),
    depaIDagensPengar: dagensPengar(p, rad.depaTotalt, rad.ar),
  }));
}

// The first year in which the depå leaves more after tax than the ISK, from
// rows like simulera's. Null if it never does within the rows.
export function forstaAretDepaBattre(rader) {
  const rad = rader.find((r) => r.depaTotalt > r.iskTotalt);
  return rad ? rad.ar : null;
}
