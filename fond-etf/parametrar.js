// Parameters for the fund vs ETF cost comparison. Anything marked VERIFIERA
// must be checked against a source before the tool is published. The
// calculation module reads everything from here and holds no numbers of its
// own. The "Så har vi räknat" view renders this file, which is why every value
// carries a description and a source.
//
// All amounts are kronor. Shares are decimals: 0.0025 = 0.25 %.

export const parametrar = {
  // --- Brokerage ------------------------------------------------------------
  courtageklasser: {
    // Courtage for one trade is max(procent × belopp, minimum). A flat fee is
    // procent 0 with the fee as minimum. Avanza's classes for foreign
    // exchanges are left out: their minimum is in euro or pound, and for now
    // the tool counts everything in kronor. bank and utland tell the button
    // "Välj bästa courtage-nivå" which classes to choose among.
    varde: [
      { id: "avanza-mini", namn: "Avanza Mini", procent: 0.0025, minimum: 1, bank: "avanza", utland: false },
      { id: "avanza-small", namn: "Avanza Small", procent: 0.0015, minimum: 39, bank: "avanza", utland: false },
      { id: "avanza-medium", namn: "Avanza Medium", procent: 0.00069, minimum: 69, bank: "avanza", utland: false },
      { id: "avanza-fast", namn: "Avanza Fast Pris", procent: 0.00045, minimum: 99, bank: "avanza", utland: false },
      { id: "nordnet-mini", namn: "Nordnet Mini, Norden", procent: 0.0025, minimum: 1, bank: "nordnet", utland: false },
      { id: "nordnet-liten", namn: "Nordnet Liten, Norden", procent: 0.0015, minimum: 39, bank: "nordnet", utland: false },
      { id: "nordnet-mellan", namn: "Nordnet Mellan, Norden", procent: 0.00069, minimum: 69, bank: "nordnet", utland: false },
      { id: "nordnet-fast", namn: "Nordnet Fast, Norden", procent: 0, minimum: 99, bank: "nordnet", utland: false },
      { id: "nordnet-mini-utland", namn: "Nordnet Mini, utanför Norden", procent: 0.0025, minimum: 9, bank: "nordnet", utland: true },
      { id: "nordnet-liten-utland", namn: "Nordnet Liten, utanför Norden", procent: 0.0015, minimum: 49, bank: "nordnet", utland: true },
      { id: "nordnet-mellan-utland", namn: "Nordnet Mellan, utanför Norden", procent: 0.00089, minimum: 69, bank: "nordnet", utland: true },
      { id: "nordnet-fast-utland", namn: "Nordnet Fast, utanför Norden", procent: 0.00079, minimum: 99, bank: "nordnet", utland: true },
    ],
    enhet: "courtageklasser",
    beskrivning: "Courtage för en affär med ETF:er: en procent av beloppet, men minst minimiavgiften. Avanzas klasser gäller ETF:er på Stockholmsbörsen. Nordnets avgifter utanför Norden gäller bland annat Xetra, London, Amsterdam och Paris",
    kalla: "Avanza, prislista handel Sverige och courtageklasser (raden Börshandlade fonder), och Nordnet, prislista, lästa 27 november 2026. Nordnet Fast kostar 99 kr per affär oavsett belopp också för ETF:er i Norden: ett köp av Lysa Global Equity UCITS ETF för 654 167 kr kostade 99 kr i courtage 2 december 2026. VERIFIERA: Nordnets prislista har ingen egen rad för ETF:er i Norden, för Mini, Liten och Mellan har vi antagit att de följer aktiernas klasser",
  },
  standardCourtage: {
    // The class the form starts with. Mini is the class most new savers have.
    varde: "avanza-mini",
    enhet: "courtageklass",
    beskrivning: "Courtageklassen som är vald när sidan öppnas",
    kalla: "Antagande (Småspararguiden): Mini är den klass de flesta nya sparare har",
  },
  valutavaxling: {
    varde: 0.0025,
    enhet: "per växling",
    beskrivning: "Avgift för att växla kronor till ETF:ens valuta vid köp, och tillbaka vid försäljning. Med valutakonto är det billigare: 0,125 % hos Avanza och 0,075 % hos Nordnet",
    kalla: "Avanza, prislista handel utland, och Nordnet, prislista, avsnittet Spread, lästa 27 november 2026: automatisk växling kostar 0,25 % hos båda",
  },

  // --- The comparison --------------------------------------------------------
  antalAr: {
    varde: 30,
    enhet: "år",
    beskrivning: "Hur länge innehavet räknas som längst",
    kalla: "Antagande (Småspararguiden)",
  },
  avkastning: {
    varde: 0.05,
    enhet: "per år",
    beskrivning: "Exempel på avkastning på aktiemarknaden per år, efter inflation och ISK-skatt men före fondernas avgifter. Samma för fonden och ETF:en",
    kalla: "Antagande (Småspararguiden)",
  },
  jamforelseAr: {
    varde: 10,
    enhet: "år",
    beskrivning: "Efter hur många år texten ovanför tabellen visar vad du tjänar eller förlorar på ETF:en, och försäljningen i tabellen sker",
    kalla: "Antagande (Småspararguiden)",
  },
  belopp: {
    varde: 100000,
    enhet: "kr",
    beskrivning: "Exempel på belopp som köps vid start och säljs vid slutet",
    kalla: "Exempel",
  },
  // The example compares Avanza Global with Lysa Global Equity UCITS ETF.
  fondAvgift: {
    varde: 0.001,
    enhet: "per år",
    beskrivning: "Exempel på fondens årliga avgift: Avanza Global",
    kalla: "Avanza Global, total avgift 0,10 % (ISK-guiden, Avanza Global 2026)",
  },
  etfAvgift: {
    varde: 0.0006,
    enhet: "per år",
    beskrivning: "Exempel på ETF:ens årliga avgift: Lysa Global Equity UCITS ETF, förvaltningsavgift 0,05 % plus uppskattade transaktionskostnader 0,01 %",
    kalla: "Lysa Fonder, faktablad för Lysa Global Equity UCITS ETF A, upprättat 30 april 2026. Avanza och Nordnet anger också 0,06 %",
  },
  spread: {
    varde: 0.001,
    enhet: "av beloppet",
    beskrivning: "Exempel på spread: skillnaden mellan köp- och säljkurs. Halva spreaden betalas vid köp och halva vid försäljning",
    kalla: "Lysa Global Equity UCITS ETF i Avanzas orderbok 27 november 2026: köp 100,45 och sälj 100,55 kr, både förmiddag och eftermiddag",
  },
  handlasISek: {
    varde: true,
    enhet: "ja/nej",
    beskrivning: "Om rutan Handlas i SEK är ikryssad när sidan öppnas",
    kalla: "Lysa Global Equity UCITS ETF är noterad på Nasdaq Stockholm i kronor",
  },
};
