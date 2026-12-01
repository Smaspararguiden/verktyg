// Calculation module for the fund vs ETF comparison. Takes the parameter file
// and the user's input and returns numbers; knows nothing about the page.
//
// Both holdings start from the same amount and grow by the same return each
// year (DECISIONS.md 46). The fund's annual fee is taken each year on its value
// at the start of the year, and it costs nothing to buy or sell. The ETF pays
// courtage, half the spread and currency exchange (unless it trades in kronor)
// when it is bought, then its annual fee each year in the same way, and the
// same kinds of costs again, on the value at that time, when it is sold.

// Courtage for one trade: a share of the amount, but at least the minimum.
// klass is { procent, minimum }.
export function courtage(klass, belopp) {
  return Math.max(klass.procent * belopp, klass.minimum);
}

// The ETF's costs for one trade of `belopp` kronor: courtage, half the spread
// and currency exchange.
// indata: { courtage: { procent, minimum }, spread, valutavaxling, handlasISek }.
export function affarskostnader(indata, belopp) {
  const delar = {
    courtage: courtage(indata.courtage, belopp),
    spread: (indata.spread / 2) * belopp,
    vaxling: indata.handlasISek ? 0 : indata.valutavaxling * belopp,
  };
  return { ...delar, totalt: delar.courtage + delar.spread + delar.vaxling };
}

// How much lower the yearly return has been, on average, because of costs:
// the yearly rate that turns what the holding would have been worth without
// costs into what it is worth. With zero return this is the costs divided by
// the amount and the years, as in a fund's fact sheet.
export function arligKostnad(varde, belopp, avkastning, ar) {
  const utanKostnader = belopp * (1 + avkastning) ** ar;
  return 1 - (varde / utanKostnader) ** (1 / ar);
}

// indata: { belopp, avkastning, fondAvgift, etfAvgift, courtage: { procent,
// minimum }, spread, valutavaxling, handlasISek }.
//
// Returns the ETF's purchase costs (`kop`), one row per year and the
// break-even year. Each row holds, at the end of that year:
//   fond          the fund's value
//   etfBehall     the ETF's value if it is kept
//   salj          the costs of selling the ETF then
//   etfSald       the ETF's value after those costs
//   skillnad      etfSald minus fond: what choosing the ETF has gained, or if
//                 negative lost, when both are sold that year
//   avgifterFond  the fund's fees paid so far
//   avgifterEtf   the ETF's purchase costs, fees so far and selling costs
//   fondKostnad, etfKostnad  the average yearly cost (arligKostnad), the ETF
//                 counted as sold that year
// brytpunkt is the first year when the sold ETF is worth at least as much as
// the fund, or null if that does not happen within the parameter file's years.
export function berakna(parametrar, indata) {
  const { belopp, avkastning } = indata;
  const kop = affarskostnader(indata, belopp);
  let fond = belopp;
  let etf = belopp - kop.totalt;
  let avgifterFond = 0;
  let arsavgifterEtf = 0;
  const ar = [];
  for (let t = 1; t <= parametrar.antalAr.varde; t++) {
    const avgiftFond = fond * indata.fondAvgift;
    const avgiftEtf = etf * indata.etfAvgift;
    avgifterFond += avgiftFond;
    arsavgifterEtf += avgiftEtf;
    fond = fond * (1 + avkastning) - avgiftFond;
    etf = etf * (1 + avkastning) - avgiftEtf;
    const salj = affarskostnader(indata, etf);
    const etfSald = etf - salj.totalt;
    ar.push({
      ar: t,
      fond,
      etfBehall: etf,
      salj,
      etfSald,
      skillnad: etfSald - fond,
      avgifterFond,
      avgifterEtf: kop.totalt + arsavgifterEtf + salj.totalt,
      fondKostnad: arligKostnad(fond, belopp, avkastning, t),
      etfKostnad: arligKostnad(etfSald, belopp, avkastning, t),
    });
  }
  // The small margin keeps a break-even that lands exactly on a year, but is
  // computed a hair below zero, on that year.
  const forsta = ar.find((r) => r.skillnad >= -1e-6 * belopp);
  return { kop, ar, brytpunkt: forsta ? forsta.ar : null };
}
