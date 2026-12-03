// Display for the ISK vs depå simulator: draws the form into the page's
// .sg-iskdepa element, reads it, calls the calculation module and renders the
// result. Holds no numbers of its own; the form's starting values, the
// scenarios and "Så har vi räknat" all come from the parameter file.

// The modules are loaded with this file's own version query, as in the ITP
// calculator, so a later WordPress upload is never mixed with cached modules.
const versionsfraga = new URL(import.meta.url).search;
const { parametrar: p } = await import(`./parametrar.js${versionsfraga}`);
const { arForAr, berakna, forstaAretDepaBattre } =
  await import(`./berakning.js${versionsfraga}`);
const { html, procent, kronor } = await import(`./delat.js${versionsfraga}`);

const rot = document.querySelector(".sg-iskdepa");

// Number text for the form's percentage fields, without the % sign.
const procenttal = (andel, decimaler = 2) =>
  (andel * 100).toLocaleString("sv-SE", { maximumFractionDigits: decimaler });

const forlust = p.andelAvForlustTillbaka;
const valForlust = forlust.alternativ
  .map((a) => `<option value="${a.varde}"${a.varde === forlust.varde ? " selected" : ""}>${html(a.text)}</option>`)
  .join("");

rot.innerHTML = `
  <form autocomplete="off">
    <fieldset>
      <legend>Sparandet</legend>
      <label>Startbelopp (kr)
        <input name="startbelopp" inputmode="numeric" value="${p.startbelopp.varde}">
      </label>
      <label class="kryss">
        <input type="checkbox" name="iDepaIdag">
        Jag har pengarna i depå idag
      </label>
      <div data-bara-depa hidden>
        <label>Köpt för (kr)
          <input name="omkostnad" inputmode="numeric" placeholder="ingen vinst">
        </label>
        <p class="hjalp">Skriv vad du köpte fonden för. Har den en vinst som inte är
          beskattad säljer ISK-alternativet fonden och betalar skatten på vinsten innan
          pengarna sätts in på ISK. Lämna tomt om fonden inte har någon vinst.</p>
      </div>
      <label>Månadssparande (kr)
        <input name="manadssparande" inputmode="numeric" value="${p.manadssparande.varde}">
      </label>
      <label class="kryss">
        <input type="checkbox" name="medFribelopp">
        Räkna med fribeloppet på ISK (${kronor(p.fribelopp.varde)})
      </label>
      <p class="hjalp">Bara om du inte har något annat på ISK eller i kapitalförsäkring.
        Utan bocken räknar vi på kronor över fribeloppet.</p>
      <label class="kryss">
        <input type="checkbox" name="fonder" checked>
        Depån innehåller fonder (fondskatt ${procent(p.fondSchablon.varde * p.skattesatsKapital.varde, 2)} per år)
      </label>
    </fieldset>
    <fieldset>
      <legend>Avkastning och aktieandelar</legend>
      <div class="rad">
        <label>Årlig avkastning (%)
          <input name="avkastning" inputmode="decimal" value="${procenttal(p.scenarier.varde[0].ovrigaAr)}">
        </label>
        <label>Tidshorisont (år)
          <input name="antalAr" inputmode="numeric" value="${Math.max(...p.horisonter.varde)}">
        </label>
      </div>
      <p class="hjalp">Nominell avkastning på aktierna per år, före fondens avgift.</p>
      <div class="rad">
        <label>Aktieandel på ISK (%)
          <input name="andelIsk" inputmode="decimal" value="${procenttal(p.aktieandel.varde)}">
        </label>
        <label>Aktieandel på depån (%)
          <input name="andelDepa" inputmode="decimal" value="${procenttal(p.aktieandel.varde)}">
        </label>
      </div>
      <p class="hjalp">Övriga pengar placeras på sparkonto. Om du kan dra av 21 % av
        förlusterna ger 100 % aktier på depå ungefär samma risk som 75 % aktier på ISK.</p>
    </fieldset>
    <fieldset>
      <legend>Skatter och avgifter</legend>
      <label>ISK-skatt (% av kapitalunderlaget)
        <input name="iskSkattesats" inputmode="decimal" value="${procenttal(p.iskSkattesats.varde, 3)}">
      </label>
      <label data-en-avgift>Avgift för fonden (% per år)
        <input name="avgift" inputmode="decimal" value="${procenttal(p.fondavgift.varde)}">
      </label>
      <div class="rad" data-bara-depa hidden>
        <label>Avgift för fonden på ISK (% per år)
          <input name="avgiftIsk" inputmode="decimal" value="${procenttal(p.fondavgift.varde)}">
        </label>
        <label>Avgift för fonden på depån (% per år)
          <input name="avgiftDepa" inputmode="decimal" value="${procenttal(p.fondavgift.varde)}">
        </label>
      </div>
      <label>Ränta på sparkonto (%)
        <input name="kontoranta" inputmode="decimal" value="${procenttal(p.kontoranta.varde)}">
      </label>
      <label>Hur stor del av en förlust på depån får du tillbaka i skatt?
        <select name="andelAvForlustTillbaka">${valForlust}</select>
      </label>
    </fieldset>
  </form>

  <div data-meddelande></div>

  <section data-resultat>
    <h2>Jämförelse, år för år</h2>
    <p class="brytar" data-brytar></p>
    <p data-text-ar></p>
    <div class="tabell rullar" data-tabell-ar></div>
    <div data-fotnot-ar></div>

    <h2>Jämförelse i olika scenarier</h2>
    <p data-text-scenarier></p>
    <div class="tabell" data-tabell-scenarier></div>
    <div data-fotnot-scenarier></div>
  </section>

  <details class="parametrar">
    <summary>Så har vi räknat</summary>
    <div data-parametrar></div>
  </details>
`;

const form = rot.querySelector("form");
const falt = (namn) => form.elements[namn];

// Reads a number typed the Swedish way: spaces, decimal comma.
function talFran(text) {
  const rensad = String(text).replace(/\s/g, "").replace(",", ".");
  if (rensad === "") return NaN;
  return Number(rensad);
}

function lasIndata() {
  const fel = [];
  const kr = (namn, etikett) => {
    const v = talFran(falt(namn).value);
    if (!Number.isFinite(v) || v < 0) fel.push(etikett);
    return v;
  };
  const pr = (namn, etikett, min, max) => {
    const v = talFran(falt(namn).value) / 100;
    if (!Number.isFinite(v) || v < min || v > max) fel.push(etikett);
    return v;
  };
  const startbelopp = kr("startbelopp", "startbelopp");
  // The cost basis and a separate depå fee apply only to money already on a
  // depå. Otherwise it is new money, bought for the start amount, and both
  // accounts get the same fund at the same fee.
  const iDepaIdag = falt("iDepaIdag").checked;
  const omkostnad = !iDepaIdag || falt("omkostnad").value.trim() === ""
    ? startbelopp
    : kr("omkostnad", "vad du köpte för");
  const avgift = iDepaIdag ? null : pr("avgift", "avgiften för fonden", 0, 0.05);
  const indata = {
    startbelopp,
    omkostnad,
    manadssparande: kr("manadssparande", "månadssparande"),
    iskSkattesats: pr("iskSkattesats", "ISK-skatten", 0, 0.1),
    kontoranta: pr("kontoranta", "räntan på sparkonto", -0.05, 0.2),
    avgiftIsk: iDepaIdag ? pr("avgiftIsk", "avgiften för fonden på ISK", 0, 0.05) : avgift,
    avgiftDepa: iDepaIdag ? pr("avgiftDepa", "avgiften för fonden på depån", 0, 0.05) : avgift,
    andelIsk: pr("andelIsk", "aktieandelen på ISK", 0, 1),
    andelDepa: pr("andelDepa", "aktieandelen på depån", 0, 1),
    andelAvForlustTillbaka: Number(falt("andelAvForlustTillbaka").value),
    medFribelopp: falt("medFribelopp").checked,
    fonder: falt("fonder").checked,
  };
  if (!fel.length && indata.startbelopp + indata.manadssparande <= 0) {
    fel.push("startbelopp eller månadssparande");
  }
  const avkastning = pr("avkastning", "den årliga avkastningen", -1, 1);
  const antalAr = talFran(falt("antalAr").value);
  if (!Number.isInteger(antalAr) || antalAr < 1 || antalAr > 60) fel.push("tidshorisonten (1–60 år)");
  return { indata, avkastning, antalAr, fel };
}

// The chosen share of a loss that comes back, with its footnote text.
const valtAvdrag = (indata) => forlust.alternativ.find((a) => a.varde === indata.andelAvForlustTillbaka);

// An amount, with an asterisk when it counts on getting part of a loss back.
const belopp = (x, medAvdrag) => `${kronor(x)}${medAvdrag ? "*" : ""}`;

// The footnote under a table: the conditions for the chosen deduction, shown
// only when some amount in the table carries an asterisk.
function fotnot(medStjarna, avdrag) {
  if (!medStjarna || !avdrag.villkor) return "";
  return `<p class="hjalp">* ${html(avdrag.villkor)}</p>`;
}

// The year-by-year table, with both totals also in today's money. The row of
// brytar (the first year the depå leaves more) is in bold. The headers wrap,
// so the numbers decide each column's width.
function arTabell(rader, brytar) {
  const tecken = (x) => (x >= 0 ? "+" : "−");
  const tabellrader = rader.map((r) => {
    const depaVinner = r.depaTotalt > r.iskTotalt;
    const iskMinusDepa = r.iskTotalt - r.depaTotalt;
    const andel = iskMinusDepa / r.depaTotalt;
    const procentdel = Number.isFinite(andel) ? ` (${tecken(andel)}${procent(Math.abs(andel), 1)})` : "";
    return `<tr${r.ar === brytar ? ' class="brytar"' : ""}>
      <td>${r.ar}</td>
      <td class="${depaVinner ? "" : "vinner"}">${belopp(r.iskTotalt, r.iskMedAvdrag)}</td>
      <td class="${depaVinner ? "vinner" : ""}">${belopp(r.depaTotalt, r.depaMedAvdrag)}</td>
      <td>${tecken(iskMinusDepa)}${kronor(Math.abs(iskMinusDepa))}${procentdel}</td>
      <td>${belopp(r.iskIDagensPengar, r.iskMedAvdrag)}</td>
      <td>${belopp(r.depaIDagensPengar, r.depaMedAvdrag)}</td>
      <td>${kronor(r.iskSkatt)}</td>
      <td>${kronor(r.fondskatt)}</td>
      <td>${belopp(r.skattForsaljning, r.skattForsaljning < 0)}</td>
    </tr>`;
  }).join("");
  const real = `i dagens penningvärde givet ${procent(p.inflation.varde, 1)} inflation`;
  const rubriker = [
    "År",
    "ISK + sparkonto",
    "Depå + sparkonto efter försäljning",
    "Skillnad (ISK + sparkonto − depå + sparkonto)",
    `ISK + sparkonto ${real}`,
    `Depå + sparkonto ${real}`,
    "ISK-skatt",
    "Fondskatt",
    "Skatt vid försäljning (negativt belopp betyder skatteavdrag)",
  ].map((text) => `<th><div class="rubrik">${html(text)}</div></th>`).join("");
  return `<table class="egen">
    <thead><tr>${rubriker}</tr></thead><tbody>${tabellrader}</tbody></table>`;
}

// What a scenario's return is, in words.
function avkastningstext(s) {
  return s.forstaAret === s.ovrigaAr
    ? `${procent(s.ovrigaAr, 1)} per år`
    : `${procent(s.forstaAret, 1)} första året, sedan ${procent(s.ovrigaAr, 1)} per år`;
}

// The scenario table: scenarios down, horizons across, both portfolios in
// each cell. Each scenario says its return, and the share of a loss that
// comes back when some amount in it counts on that.
function scenarioTabell(scenarier, avdrag) {
  const huvud = p.horisonter.varde.map((h) => `<th>${h} år</th>`).join("");
  const rader = scenarier.map((s) => {
    const celler = s.horisonter.map((h) => {
      const depaVinner = h.depa > h.isk;
      const skillnad = (h.depa - h.isk) / h.isk;
      return `<td>
        <span class="${depaVinner ? "" : "vinner"}">ISK ${belopp(h.isk, h.iskMedAvdrag)}</span><br>
        <span class="${depaVinner ? "vinner" : ""}">Depå ${belopp(h.depa, h.depaMedAvdrag)}</span><br>
        <span class="skillnad">Depå ${skillnad >= 0 ? "+" : "−"}${procent(Math.abs(skillnad), 1)}</span>
      </td>`;
    }).join("");
    const medAvdrag = s.horisonter.some((h) => h.iskMedAvdrag || h.depaMedAvdrag);
    const forklaring = avkastningstext(s.scenario) +
      (medAvdrag ? `, ${procent(avdrag.varde, 1)} av en förlust tillbaka` : "");
    return `<tr><th>${html(s.namn)}<br><span class="skillnad">${html(forklaring)}</span></th>${celler}</tr>`;
  }).join("");
  return `<table><thead><tr><th>Scenario</th>${huvud}</tr></thead><tbody>${rader}</tbody></table>`;
}

function uppdatera() {
  const { indata, avkastning, antalAr, fel } = lasIndata();
  const meddelande = rot.querySelector("[data-meddelande]");
  const resultat = rot.querySelector("[data-resultat]");
  if (fel.length) {
    meddelande.innerHTML = `<p class="meddelande varning">Kontrollera ${html(fel.join(", "))}.</p>`;
    resultat.hidden = true;
    return;
  }
  meddelande.innerHTML = "";
  resultat.hidden = false;
  const avdrag = valtAvdrag(indata);

  const rader = arForAr(p, indata, avkastning, antalAr);
  const brytar = forstaAretDepaBattre(rader);
  rot.querySelector("[data-brytar]").textContent = brytar === null
    ? `Depån ger inte mer kvar efter skatt än ISK någon gång under ${antalAr} år.`
    : brytar === 1
      ? `Depån ger mer kvar efter skatt än ISK redan första året.`
      : `Det tar ${brytar} år innan depån ger mer kvar efter skatt än ISK.`;
  const skattStart = rader[0].skattForsaljning;
  rot.querySelector("[data-text-ar]").textContent =
    `${procent(avkastning, 1)} avkastning per år. Resten av pengarna står på sparkonto. ` +
    `Depån visas som om den säljs i slutet av året. Värdena gäller 31 december varje år.` +
    (skattStart > 0
      ? ` År 0 är vad du har kvar om du säljer den gamla fonden i dag: ISK-alternativet betalar ` +
        `${kronor(skattStart)} i skatt på vinsten innan pengarna sätts in på ISK.`
      : skattStart < 0
        ? ` År 0 är vad du har kvar om du säljer den gamla fonden i dag: förlusten ger ISK-alternativet ` +
          `${kronor(-skattStart)} tillbaka i skatt.`
        : "");
  rot.querySelector("[data-tabell-ar]").innerHTML = arTabell(rader, brytar);
  rot.querySelector("[data-fotnot-ar]").innerHTML =
    fotnot(rader.some((r) => r.iskMedAvdrag || r.depaMedAvdrag), avdrag);

  const scenarier = berakna(p, indata);
  rot.querySelector("[data-text-scenarier]").textContent =
    `Samma belopp, aktieandelar, skatter, avgifter och förlustavdrag som ovan, men med avkastningen ` +
    `i varje scenario i stället för din egen. Värdet efter skatt om allt säljs efter så många år.`;
  rot.querySelector("[data-tabell-scenarier]").innerHTML = scenarioTabell(scenarier, avdrag);
  rot.querySelector("[data-fotnot-scenarier]").innerHTML = fotnot(
    scenarier.some((s) => s.horisonter.some((h) => h.iskMedAvdrag || h.depaMedAvdrag)), avdrag);
}

// "Så har vi räknat": renders the parameter file as it is.
function formateraVarde(post) {
  if (post === p.scenarier) {
    return post.varde.map((s) => `${html(s.namn)}: ${html(avkastningstext(s))}`).join("<br>");
  }
  if (post === p.horisonter) return post.varde.join(", ") + " år";
  if (post === forlust) {
    return forlust.alternativ
      .map((a) => html(procent(a.varde, 1) + (a.varde === forlust.varde ? " (förvalt)" : "")))
      .join("<br>");
  }
  if (post.enhet === "kr" || post.enhet === "kr/mån") return html(kronor(post.varde) + (post.enhet === "kr/mån" ? "/mån" : ""));
  const enhet = post.enhet === "andel" ? "" : ` ${post.enhet}`;
  return html(`${procent(post.varde, 3)}${enhet}`);
}

function visaParametrar() {
  const rader = Object.values(p).map((post) => `<tr>
    <td>${html(post.beskrivning)}<br><span class="kalla">Källa: ${html(post.kalla)}</span></td>
    <td>${formateraVarde(post)}</td>
  </tr>`).join("");
  rot.querySelector("[data-parametrar]").innerHTML = `
    <p>Allt räknas månad för månad i nominella kronor. Skatterna och fondernas
      avgifter dras i slutet av varje år från kontot de gäller, räknade på
      värdet 1 januari.</p>
    <p>Kapitalunderlaget för ISK-skatten är egentligen en fjärdedel av summan av
      värdet vid ingången av årets fyra kvartal och årets insättningar. Vi förenklar till
      värdet 1 januari. När ISK:n växer eller du sätter in pengar under året
      blir ISK-skatten därför något lägre här än i verkligheten.</p>
    <p>Depån räknas som om den säljs vid årets slut, och vinsten beskattas med
      schablonmetoden när den ger lägre skatt. Har du redan pengarna i en fond
      med vinst på en depå säljer ISK-alternativet fonden först och betalar
      skatten. Depåalternativet säljer bara det som ska till sparkontot.
      Utdelningar räknar vi inte med: fonderna antas återinvestera dem.</p>
    <table><tbody>${rader}</tbody></table>`;
}

// "Jag har pengarna i depå idag" shows the cost basis and a fee per account
// instead of one shared fee. Ticking it starts both fees at the shared one.
falt("iDepaIdag").addEventListener("change", () => {
  const iDepaIdag = falt("iDepaIdag").checked;
  for (const del of rot.querySelectorAll("[data-bara-depa]")) del.hidden = !iDepaIdag;
  rot.querySelector("[data-en-avgift]").hidden = iDepaIdag;
  if (iDepaIdag) {
    falt("avgiftIsk").value = falt("avgift").value;
    falt("avgiftDepa").value = falt("avgift").value;
  }
});

form.addEventListener("input", uppdatera);
form.addEventListener("change", uppdatera);
visaParametrar();
uppdatera();
