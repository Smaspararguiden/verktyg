// Parameters for the ISK vs depå simulator. First draft. Anything marked
// VERIFIERA must be checked against a source before the tool is published.
// The calculation module reads everything from here and holds no numbers of
// its own. The "Så har vi räknat" view renders this file, which is why every
// value carries a description and a source.
//
// All amounts are nominal kronor. Shares are decimals: 0.0255 = 2.55 %.

export const parametrar = {
  // --- ISK -----------------------------------------------------------------
  iskSkattesats: {
    // The tax itself, not the government bond rate it is derived from
    // (DECISIONS.md 44). Changes every year; the page lets the user type
    // another. Taken on the value at 1 January (DECISIONS.md 47).
    varde: 0.01164,
    enhet: "av kapitalunderlaget per år",
    beskrivning: "ISK-skatten: schablonräntan (statslåneräntan plus 1 procentenhet, lägst 1,25 %) gånger 30 %",
    kalla: "ISK-skatten för 2027: statslåneräntan 30 november 2026 är 2,88 %, enligt Avanza, ”Klart: Rekordhög skatt på ISK och KF 2027” (26 november 2026), https://blogg.avanza.se/klart-sa-hog-blir-skatten-pa-isk-2027/",
  },
  fribelopp: {
    // Per person, shared by all of the person's ISK and kapitalförsäkringar.
    // The page counts it only when the user ticks the box.
    varde: 300000,
    enhet: "kr",
    beskrivning: "Så stor del av kapitalunderlaget är skattefri, per person och för alla ISK och kapitalförsäkringar tillsammans",
    kalla: "Skatteverket, skatt på investeringssparkonto (2026)",
  },

  // --- Depå and savings account --------------------------------------------
  skattesatsKapital: {
    varde: 0.30,
    enhet: "andel",
    beskrivning: "Skatt på kapitalinkomster: vinster, räntor och ISK:s schablonintäkt",
    kalla: "Skatteverket, skatt på kapitalinkomster",
  },
  schablonOmkostnad: {
    // Applied whenever it gives the lower tax: the gain taxed is then at
    // most 80 % of the sale price, so the tax at most 24 % of it.
    varde: 0.2,
    enhet: "av försäljningspriset",
    beskrivning: "Schablonmetoden: omkostnadsbeloppet får sättas till 20 % av försäljningspriset. Vi använder den när den ger lägre skatt",
    kalla: "Skatteverket, schablonmetoden vid försäljning av marknadsnoterade aktier och fondandelar",
  },
  fondSchablon: {
    // Taxed at skattesatsKapital, so 0.4 % × 30 % = 0.12 % of the value at
    // the start of the year.
    varde: 0.004,
    enhet: "av värdet 1 januari",
    beskrivning: "Schablonintäkt på fondandelar på depån. Med 30 % skatt blir det 0,12 % av värdet vid årets början",
    kalla: "Skatteverket, schablonintäkt på fondandelar",
  },
  andelAvForlustTillbaka: {
    // The simulator models the whole depå, so a loss on it has no gains in
    // the depå to be set off against. 70 % of the loss is then deductible as
    // a deficit in capital income, which gives a tax reduction of 30 % up to
    // 100 000 kr of deficit and 21 % above: 21 % or 14.7 % of the loss.
    // 30 % needs gains elsewhere, 0 % is for someone without tax to reduce.
    // `villkor` is the footnote under the tables (DECISIONS.md 47).
    varde: 0.21,
    alternativ: [
      {
        varde: 0.30,
        text: "30 % – du har vinster på aktier eller fonder att kvitta mot",
        villkor: "Räknat med att du får tillbaka 30 % av förlusten. Det kräver att du samma år har lika stora vinster på marknadsnoterade aktier eller fonder att kvitta förlusten mot.",
      },
      {
        varde: 0.21,
        text: "21 % – avdrag mot skatten på lön eller pension, så länge underskottet är under 100 000 kr",
        villkor: "Räknat med att du får tillbaka 21 % av förlusten. 70 % av förlusten är avdragsgill och ger 30 % skattereduktion. Det kräver att du betalar tillräckligt med skatt på lön eller pension, och att ditt underskott av kapital, räntor på bolån inräknade, är högst 100 000 kr samma år. En större förlust kan du ofta dela upp över ett årsskifte.",
      },
      {
        varde: 0.147,
        text: "14,7 % – underskottet är redan över 100 000 kr, till exempel med ett stort bolån",
        villkor: "Räknat med att du får tillbaka 14,7 % av förlusten. Det gäller när ditt underskott av kapital redan är över 100 000 kr samma år, till exempel på grund av räntor på ett stort bolån. 70 % av förlusten är avdragsgill, och över den gränsen ger underskottet 21 % skattereduktion i stället för 30 %. Det kräver också att du betalar tillräckligt med skatt på lön eller pension.",
      },
      {
        varde: 0,
        text: "0 % – du betalar ingen skatt att dra av mot",
        villkor: null,
      },
    ],
    enhet: "av förlusten",
    beskrivning: "Så stor del av en förlust på depån som du får tillbaka i lägre skatt när du säljer",
    kalla: "Skatteverket, förlust vid försäljning av marknadsnoterade aktier och fonder: full kvittning mot vinster på sådana, annars är 70 % avdragsgill. Skattereduktion för underskott av kapital: 30 % upp till 100 000 kr, 21 % därutöver",
  },
  kontoranta: {
    varde: 0.02,
    enhet: "per år",
    beskrivning: "Ränta på sparkontot där den del som inte ligger i aktier står. Räntan beskattas med 30 % varje år",
    kalla: "Antagande (Småspararguiden), samma som i artiklarna",
  },

  fondavgift: {
    // Taken from the equities on the value at 1 January. The page has one
    // fee for both accounts; for money already on a depå it lets the user
    // type a different one for each, for example an old, dearer fund.
    varde: 0.001,
    enhet: "per år",
    beskrivning: "Fondens totala årliga avgift, dras från aktierna. Har du redan pengarna i en fond på depån kan den ha en annan avgift än fonden på ISK",
    kalla: "Antagande (Småspararguiden): i nivå med en billig global indexfond",
  },

  // --- The comparison --------------------------------------------------------
  aktieandel: {
    varde: 1.0,
    enhet: "andel",
    beskrivning: "Aktieandel på både ISK och depå när sidan öppnas. Resten står på sparkonto",
    kalla: "Antagande (Småspararguiden): så sparar de flesta av våra läsare",
  },
  scenarier: {
    // forstaAret is the return in year 1, ovrigaAr the return every year
    // after. Returns are nominal and before the fund's fee (fondavgift). The
    // crash is the one in the articles: 30 % down, and the money is needed.
    varde: [
      { namn: "Normalläge", forstaAret: 0.08, ovrigaAr: 0.08 },
      { namn: "Goda tider", forstaAret: 0.12, ovrigaAr: 0.12 },
      { namn: "Halvdåligt", forstaAret: 0.05, ovrigaAr: 0.05 },
      { namn: "Nominellt noll", forstaAret: 0, ovrigaAr: 0 },
      { namn: "Krasch år 1", forstaAret: -0.3, ovrigaAr: 0.08 },
    ],
    enhet: "avkastning per år",
    beskrivning: "Avkastning på aktierna, nominellt och före fondens avgift. Normalläget är 6 % real avkastning och 2 % inflation",
    kalla: "Antaganden (Småspararguiden)",
  },
  inflation: {
    // Only used to show values in today's money; the simulation itself is
    // nominal. Matches the 2 % inflation inside the Normalläge scenario.
    varde: 0.02,
    enhet: "per år",
    beskrivning: "Inflation när värdena räknas om till dagens penningvärde",
    kalla: "Riksbankens inflationsmål: 2 % per år mätt med KPIF",
  },
  horisonter: {
    varde: [1, 5, 10, 20, 30],
    enhet: "år",
    beskrivning: "Hur länge pengarna står innan allt säljs",
    kalla: "Antagande (Småspararguiden)",
  },
  startbelopp: {
    varde: 100000,
    enhet: "kr",
    beskrivning: "Exempel på belopp som sätts in från början. Det står på kontot redan 1 januari första året",
    kalla: "Exempel",
  },
  manadssparande: {
    varde: 0,
    enhet: "kr/mån",
    beskrivning: "Exempel på månadssparande, insatt i början av varje månad",
    kalla: "Exempel",
  },
};
