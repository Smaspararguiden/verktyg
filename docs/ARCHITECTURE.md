# Arkitektur

## Översikt

Varje verktyg ligger i en egen mapp och består av statiska filer som körs i
besökarens webbläsare. En WordPress-plugin skickar filerna från sajtens server
och lägger in verktyget där dess kortkod står. Det finns inget byggsteg.

```
smaspararguiden-verktyg.php   pluginens huvud och skyddet mot två kopior
pluginkod.php                 pluginen: en kortkod per verktyg
<verktyg>/
  parametrar.js   alla antaganden, med beskrivning och källa
  berakning.js    beräkningsmodulen: parametrar + indata -> siffror
  visning.js      visningen: ritar inmatning, resultat och "Så har vi räknat"
  matning.js      vad som sparas om ett resultat, och vart det skickas
  facket.js       mejlet till facket, med användarens belopp
  delat.js        hjälpfunktioner, identisk kopia i varje verktyg
  stil.css        stilar för verktygets egna komponenter
  index.html      förhandsvisning utanför WordPress
  typsnitt/       Lato för förhandsvisningen, identisk kopia i varje verktyg
borja-har/        flikrad och kort för Börja här-sidorna, inget verktyg
apps-script/      skript som tar emot resultat och sparar dem i ett Google-ark
tests/            tester som gäller flera verktyg eller pluginen
publicering/      bygger zip-filen till WordPress
testmiljo/        startar en WordPress på den egna datorn med pluginen
.github/workflows/zip.yml   bygger zipen när en release publiceras
```

Beräkningsmodulen importerar inget från visningen. Visningen anropar
beräkningsmodulen och läser parameterfilen för "Så har vi räknat".

Inget verktyg laddar filer från ett annat verktygs mapp (DECISIONS.md 40).
Det verktygen delar, `delat.js` och `typsnitt/`, är kopior som
`tests/kopior.test.js` håller identiska.

## Publicering

Pluginen ligger i `wp-content/plugins/smaspararguiden-verktyg/` på sajten:
`smaspararguiden-verktyg.php`, `pluginkod.php` och de filer som verktygen laddar, för ITP-snurran
`parametrar.js`, `berakning.js`, `visning.js`, `matning.js`, `facket.js`, `delat.js` och `stil.css`, och för
fond eller ETF och ISK eller depå `parametrar.js`, `berakning.js`, `visning.js`,
`delat.js` och `stil.css` i `fond-etf/` och `isk-depa/`, och för Börja
här-sidorna `visning.js`, `flikar.js` och `stil.css` i `borja-har/`. Den
laddas upp som en zip-fil via Tillägg i WordPress, både första gången och vid
varje uppdatering (DECISIONS.md 38). Zip-filen har filerna i en mapp som heter
`smaspararguiden-verktyg`. Efter uppladdningen rensas sajtens cache i WordPress.

Zip-filen byggs av `publicering/zip.js` (DECISIONS.md 51). Den tar med
PHP-filerna och alla `.js`- och `.css`-filer utom testerna i de mappar som
har en `visning.js`, alltså verktygen och `borja-har/`, och skriver versionen i pluginens huvud. När Andreas publicerar en
release på GitHub kör `.github/workflows/zip.yml` testerna, bygger zipen med
releasens tagg som version och lägger den på releasen. Den senaste finns alltid
på https://github.com/Smaspararguiden/verktyg/releases/latest/download/smaspararguiden-verktyg.zip.

`smaspararguiden-verktyg.php` innehåller bara pluginens huvud och ett skydd
(DECISIONS.md 50): om en annan kopia av pluginen redan är laddad läser den inte
in `pluginkod.php` och visar i stället en varning i adminpanelen. Skyddet måste
ligga i en egen fil, eftersom PHP deklarerar en fils funktioner innan filen
körs.

Varje kortkod ger ett tomt element med verktygets klass och laddar dess
`visning.js` som modul: `[itp_raknesnurra]` ger `sg-itp`,
`[fond_etf_raknesnurra]` ger `sg-fondetf` och `[isk_depa_raknesnurra]` ger
`sg-iskdepa` (DECISIONS.md 49). Stilmallen läggs till av kortkoden, så den laddas bara på sidor
som använder verktyget. Alla filadresser får `?ver=` med en hash av den senaste
ändringstiden bland verktygets filer. `visning.js` laddar de andra modulerna
med samma `?ver=`, så en uppladdning byter alla adresser på en gång.

GitHub Pages publicerar `main` som förhandsvisning:
https://smaspararguiden.github.io/verktyg/itp/

Förhandsvisningens `index.html` laddar `visning.js` och stilmallen med `?v=`
och klockslaget, så varje laddning hämtar färska filer. Utan det kunde
webbläsaren efter en merge blanda en ny fil med en gammal sparad, och då slutade
sidan räkna.

## ITP-räknesnurran (`itp/`)

`berakning.js` exporterar `berakna(parametrar, indata)`, där indata är
`{ alder, manadslon, kapital: { obligatoriskTrad, flyttbarTrad, flyttbarFond }, andelPremieFond }`.
`andelPremieFond` är andelen av hela premien som användaren valt att lägga i
fond. Saknas den går allt till trad. `delaUppKapital(parametrar, trad, fond)`
delar det användaren ser på avtalat.se, trad och fond, i obligatorisk och
flyttbar del.
Den bygger fyra scenarier (allt i trad, allt möjligt flyttat, allt flyttat,
nuvarande), räknar vart och ett år för år och returnerar slutkapital, tabellen
år för år och de härledda resultaten (vinst, kostnad för regeln, redan
uppnått, trafikljus). Den räknar också om vinsterna till eget sparande per
månad med `privatSparandePerManad()`: vad användaren skulle behöva spara på
ISK varje månad fram till pensionsåldern för samma pension efter skatt. Det
egna sparandet räknas år för år i `simuleraPrivat()`, och `berakna()` returnerar
de åren också (`privatAr`), så att de syns i CSV-filen.

Ett scenario är en lista av potter med produkt, startkapital och andel av
premien. Produkterna (Alecta trad och entrélösningen) beskrivs helt i
parameterfilen: aktieandel och avgift.

Tester: `itp/berakning.test.js`, körs med `node --test`.

Visningen är `visning.js` och `stil.css`. `visning.js` ritar formuläret i
sidans `.sg-itp`-element, läser det, anropar `berakna()` vid varje ändring och ritar resultatet. Den
har inga egna siffror. "Så har vi räknat" ritas direkt från parameterfilen,
och knappen "Ladda ner år för år" ger tabellen från `berakna()`, med det
egna sparandet efter scenarierna, som CSV
(semikolon och decimalkomma, för svenska Excel och Sheets). Filen skapas i
webbläsaren. Under huvudresultatet ligger en hopfälld ruta, "Se ditt kapital
vid 68 år och hur vi har räknat", med antagandena, staplarna för kapitalet och
CSV-knappen, och inuti den "Ditt kapital" och "Så har vi räknat" som egna
expandrar. Rutan ritas inte om, och "Ditt kapital" hålls öppen när resultatet
ritas om. Allt som sajten lägger under kortkoden, som uppmaningar och Octanys
widgetar, ligger i WordPress och syns därför direkt efter huvudresultatet.
Förhandsvisningen visar en platshållare där. Texten om vad vi sparar står
överst i snurran. Texterna i "Så har vi räknat" HTML-escapas innan de ritas, så även
parameterfilens texter är säkra att rendera.

Kapitalet anges på ett av tre sätt: en total, som räknas som trad, en rad
per försäkring med belopp och trad eller fond, eller inte alls ("Vi struntar
i sparat kapital"), som ger kapital 0. Raderna summeras till trad
och fond och delas upp med `delaUppKapital()`. Andelen av kommande
inbetalningar till fond är ett valfritt fält. Det som användaren lämnar
tomt och som vi därför gissar listas i resultatet under "Det här har vi
antagit".

Den som inte har ITP1 i sin nuvarande anställning bockar ur en ruta. Då
döljs lönen och kommande inbetalningar, och `berakna()` får månadslön 0, vilket ger inga nya premier.

Användarens ålder räknas som innevarande år minus födelseår. Den som är född
före 1979 har troligen ITP2. Under födelseåret förklaras det, och att vissa
arbetsplatser har ITP1 för alla. I stället för rutan om nuvarande anställning
får de två rutor, båda urkryssade: ITP1 i nuvarande anställning (ger nya
premier) och ITP1 i en tidigare anställning (bara sparat kapital). Med någon
av dem ikryssad räknar sidan ändå.

Stilarna i `stil.css` gäller bara inuti `.sg-itp`. Rubriker, text och tabeller
lämnas åt WordPress-temat. Fält och knappar ärver sidans typsnitt och storlek
och får lite luft av oss, eftersom temat inte stylar dem. `index.html` är en
förhandsvisning med samma element och några regler som står i för temat.
Fond eller ETF och ISK eller depå lämnar inte tabellerna åt temat: deras
`stil.css` ger tabellerna luft, linjer och en egen textstorlek, eftersom temat
inte gör det (DECISIONS.md 54). Reglerna är desamma i båda.

I "Så har vi räknat" ligger varje källa på en egen rad som öppnas med en knapp.

## ISK eller depå (`isk-depa/`)

Visas med kortkoden `[isk_depa_raknesnurra]` (DECISIONS.md 49), och som
förhandsvisning på https://smaspararguiden.github.io/verktyg/isk-depa/. Samma uppdelning som ITP-snurran:
`parametrar.js`, `berakning.js`, `visning.js`, `delat.js`, `stil.css`,
`index.html` och `typsnitt/`.

Indata till `berakning.js` är `{ startbelopp, omkostnad, manadssparande,
iskSkattesats, kontoranta, avgiftIsk, avgiftDepa, andelAvForlustTillbaka,
andelIsk, andelDepa, medFribelopp, fonder }`. ISK-skatten är en parameter i
procent av kapitalunderlaget (DECISIONS.md 44). `omkostnad` är vad pengarna på
depån köptes för. Är den lägre än startbeloppet finns en vinst som ISK-
alternativet betalar skatt på innan pengarna sätts in (DECISIONS.md 47).

`simulera(parametrar, indata, scenario, antalAr)` räknar en avkastning månad
för månad: aktierna på ISK eller depå, resten på sparkonto, och avgifter och
skatter i slutet av varje år, på värdet 1 januari. Varje års rad har också
depåns värde om den säljs då, och markeringar för belopp som räknar med att en
del av en förlust kommer tillbaka (`iskMedAvdrag`, `depaMedAvdrag`).

`berakna(parametrar, indata)` kör varje scenario i parameterfilen och ger
värdena vid varje tidshorisont. `arForAr(parametrar, indata, avkastning,
antalAr)` ger jämförelsen år för år med användarens egen avkastning: en rad
för år 0 (det som blir kvar om allt säljs i dag) och sedan `simulera()`s rader,
med ISK:s och depåns värde också i dagens penningvärde (`dagensPengar()`, med
inflationen i parameterfilen).

`visning.js` ritar formuläret med startvärden från parameterfilen. "Köpt för"
och en avgift per konto syns bara när "Jag har pengarna i depå idag" är
ikryssad; annars får båda kontona samma avgift och `omkostnad` blir
startbeloppet (DECISIONS.md 48). Sedan ritar den tabellen
"Jämförelse, år för år", tabellen "Jämförelse i olika scenarier" (scenarier
mot tidshorisonter) och "Så har vi räknat" från parameterfilen. Belopp som
räknar med förlustavdrag får en stjärna, och under tabellen står villkoren för
det valda avdraget, från parameterfilen. Inget skickas från sidan.

Tester: `isk-depa/berakning.test.js`. Där finns också två fall från Rika
tillsammans kalkylator (rikatillsammans.se/verktyg/isk-kf-af-jamfor/), lästa
25 november 2026, räknade utan fondavgift. Depån utan fondskatt blir lika på
kronan. Tre skillnader i hur saker tolkas:

1. Rika lägger på 7 %/12 varje månad, alltså cirka 7,23 % per år. Hos oss
   betyder 7 % att pengarna växer 7 % på ett år. Testerna räknar om Rikas
   avkastning till vår.
2. Med fondskatt beskattar Rika hela tillväxten vid försäljningen, som om
   fondskatten aldrig hade betalats. Vi beskattar vinsten på det som finns
   kvar på depån. Depån blir därför något högre hos oss, under 1 % efter 30 år.
   Rika använder inte schablonmetoden vid försäljningen, så testet räknar
   utan den (DECISIONS.md 45).
3. Rika räknar ISK-skatten på Skatteverkets snitt av kvartalsvärden. Vi
   räknar på värdet 1 januari (DECISIONS.md 47), så ISK blir något högre hos
   oss, under 1 % efter 30 år.

## Fond eller ETF (`fond-etf/`)

Jämför vad en fond och en ETF är värda och kostar, beroende på hur länge man
behåller dem, med samma avkastning för båda (DECISIONS.md 46). Visas med
kortkoden `[fond_etf_raknesnurra]` (DECISIONS.md 49), och som förhandsvisning
på https://smaspararguiden.github.io/verktyg/fond-etf/. Samma uppdelning som de andra verktygen: `parametrar.js`,
`berakning.js`, `visning.js`, `delat.js`, `stil.css`, `index.html` och
`typsnitt/`.

`berakning.js` exporterar `berakna(parametrar, indata)`, där indata är
`{ belopp, avkastning, fondAvgift, etfAvgift, courtage: { procent, minimum },
spread, valutavaxling, handlasISek }`. Den returnerar ETF:ens köpkostnader
(`kop`), en rad per år och `brytpunkt`: det första året då ETF:en, såld det
året, är värd minst lika mycket som fonden, eller `null` om det inte händer
inom parameterfilens antal år. `brytpunktExakt` är där kostnadslinjerna i
diagrammet korsar varandra, ett brutet år mellan året före och `brytpunkt`.
Varje rad har fondens värde, ETF:ens värde om
den behålls och om den säljs, säljkostnaderna (`salj`), `skillnad` (såld ETF
minus fond), alla avgifter som har betalats för båda (för ETF:en med köp- och
säljkostnader) och den genomsnittliga årliga kostnaden (`arligKostnad()`: hur
mycket lägre avkastningen har blivit per år på grund av kostnaderna).
`affarskostnader(indata, belopp)` ger courtage, halva spreaden och växling för
en affär. Courtaget är `courtage(klass, belopp)`, procenten av beloppet men
minst minimiavgiften. En fast avgift är procent 0 med avgiften som minimum.
`billigasteKlass(klasser, belopp)` ger klassen med lägst courtage för
beloppet.

Courtageklasserna ligger i parameterfilen, var och en med bank och om den
gäller utanför Norden. Knapparna "Avanza" och "Nordnet" under menyn väljer
bankens billigaste klass för köpbeloppet, bland klasserna för marknaden om
banken har sådana. De egna alternativen står först i menyn. Avkastningen är inget fält i
formuläret, utan tas från parameterfilen (DECISIONS.md 52). `visning.js` ritar
formuläret, en mening om hur många år det tar innan ETF:en blir billigare, ett
linjediagram i SVG med ett lodrätt streck där linjerna korsar varandra och
den punkten avrundad till närmaste år i stor stil bredvid (DECISIONS.md 53), en siktlinje och en ruta som visar det år muspekaren är över, en
mening om vad ETF:en tjänar eller förlorar om den säljs efter parameterfilens
`jamforelseAr`, och "Så har vi räknat". Tabellen med köp- och säljkostnaderna
för det året och tabellen år för år med värden och avgifter ligger i hopfällda
rutor. Diagrammet ritas i rutans egen bredd, så att texten
behåller sin storlek på mobilen, och ritas om när bredden ändras. Inget skickas
från sidan.

Tester: `fond-etf/berakning.test.js`.

## Börja här-sidorna (`borja-har/`)

En Börja här-sida, som Bostäder och lån, är en vanlig WordPress-sida. Text och
bilder skrivs i redigeraren. Pluginen lägger till tre saker (DECISIONS.md 55):
en flikrad, ett utseende för korten och mönster att bygga sidan av.

Sidan byggs så här i redigeraren, med mönstren under Mönster →
Småspararguiden:

1. Inledningen, som vanliga stycken.
2. "Börja här: flikrad". Det är kortkoden `[borja_har_flikar]`.
3. Ett "Börja här: avsnitt med två kort" per avsnitt: en rubrik på nivå 2 och
   under den en grupp med klassen `sg-kortrad`, som håller korten. Båda är
   breda block.
4. Fler kort i ett avsnitt läggs till med "Börja här: kort", en grupp med
   klassen `sg-kort` som håller en bild, en rubrik på nivå 3 och text.

Flikraden får en flik per rubrik på nivå 2 som kommer efter den i sidans
innehåll. Flikens text är rubrikens text. Kortare texter skrivs i kortkoden,
en per rubrik i ordning och med streck emellan:
`[borja_har_flikar flikar="Bolån|Köpa bostad"]`. En tom plats behåller
rubrikens text. En rubrik med klassen `sg-ingen-flik` får ingen flik.

`flikar.js` är logiken och vet inget om sidan: `flikarFran()` ger flikarnas
text och id från rubrikerna, `ankare()` gör ett id av en text och
`aktivFlik()` säger vilken flik som är aktiv vid en rullningsposition.
`visning.js` bygger länkarna i kortkodens `<nav class="sg-borjahar">`, ger
rubrikerna id, rullar till ett avsnitt vid klick och markerar fliken för det
avsnitt vars rubrik senast passerade flikraden. Ovanför första avsnittet är
ingen flik markerad. En rubrik som redan har ett id, ett HTML-ankare i
redigeraren, behåller det.

`stil.css` gör flikraden klistrad (`position: sticky`): den följer med sidan
tills den når fönstrets överkant och stannar där. Det fungerar bara så länge
flikraden ligger direkt i sidans innehåll, inte inuti en grupp eller kolumn,
och inget element ovanför den har `overflow` satt. På mobil är flikarna en
enda rad som sveps i sidled (DECISIONS.md 59): en flik är så bred som sin
text, högst fyra femtedelar av raden, och `visning.js` flyttar raden så att
den markerade fliken syns; `radRullning()` i `flikar.js` räknar ut hur
långt. Från 600 pixlar ligger alla flikar på en rad från vänster, där en
flik blir högst 220 pixlar bred. Korten ligger ett i bredd på mobil och två från 600 pixlar,
aldrig fler, och kortets första bild beskärs till 1200 × 630.

Bredden bestämmer temat, inte pluginen (DECISIONS.md 56). Flikraden,
avsnittsrubrikerna och kortraderna har WordPress klass för breda block,
`alignwide`, och blir så breda som temat säger att ett brett block är, 1340
pixlar i Twenty Twenty-Five. Inledningen är vanliga stycken i textkolumnen,
645 pixlar. En kortrad eller rubrik görs smal igen med justeringen i
redigerarens verktygsfält, och flikraden med
`[borja_har_flikar bredd="smal"]`.

Kortkoden länkar stilmallen själv, i stället för att köa den som verktygen
gör. En köad stilmall skrivs ut i sidfoten, och då ritas korten först utan
den. Samma stilmall läses in i redigeraren, så korten ser likadana ut där.

Förhandsvisningen, https://smaspararguiden.github.io/verktyg/borja-har/, har
exempeltexter i samma element och klasser som mönstren ger.

Tester: `borja-har/flikar.test.js`. `tests/kortkoder.test.js` kontrollerar att
kortkoden, mönstrens klasser och stilmallen hör ihop.

## Testmiljö på den egna datorn (`testmiljo/`)

`node testmiljo/starta.js` startar en WordPress på
http://127.0.0.1:9400 med pluginen från repot (DECISIONS.md 57). Den är
WordPress Playground, som körs i Node och varken behöver PHP eller en databas
installerad. Första starten installerar Playground i `testmiljo/node_modules`.
Den stängs med Ctrl+C.

Testsajten sparas mellan starterna (DECISIONS.md 58): sidor, bilder och
inställningar ligger kvar. Tre lägen:

| Kommando | Vad som startar |
|---|---|
| `node testmiljo/starta.js` | Den sparade testsajten |
| `node testmiljo/starta.js --borja-om` | En ny testsajt; den sparade kastas |
| `node testmiljo/starta.js --tom` | En testsajt som inte sparas och är borta när den stängs |

`--port=9401` byter port, så att två testsajter kan köra samtidigt. Ett okänt
argument stoppar starten.

Den sparade sajten ligger utanför repot, i
`~/.wordpress-playground/sites/`, en per mapp som skriptet startas från. Den
följer alltså inte med till en annan dator eller en annan kopia av repot, och
påverkas inte av git. Pluginens kod sparas inte där: den läses från repot vid
varje sidladdning.

Repots mapp monteras som `wp-content/plugins/smaspararguiden-verktyg`, så en
ändrad fil syns vid nästa sidladdning. `blueprint.json` loggar in som admin,
byter till Twenty Twenty-Five, som sajten har, aktiverar pluginen och kör
`testsida.php`, som bygger sidan `/borja-har-test/` av pluginens egna mönster.
Sidan skapas bara första gången på en sparad sajt, så den som har ändrat eller
tagit bort den får inte en ny. PHP-varningar visas på sidan.

Testmiljön har inte sajtens innehåll, temaanpassningar, Hummingbird eller
andra tillägg. Den visar att pluginen laddar, att mönstren fungerar i
redigeraren och hur en sida beter sig i temat utan anpassningar.

`testmiljo/package.json` låser Playgrounds version, och `bottleneck`, som den
versionen behöver men inte själv installerar. Mappen har ingen `visning.js`
och följer därför inte med i zipen. Tester: `tests/testmiljo.test.js`.

## Texter från WordPress

Vissa förklarande texter i snurran kan sajten skriva själv, med
`[itp_text namn="…"]…[/itp_text]` var som helst på sidan. Namnen är
`osaker_itp1`, texten i expandern "Osäker på om du har ITP1?", `kapital`,
hjälptexten överst under "Din ITP1 i dag", och `hitta_kapital`, texten i
expandern "Så hittar du ditt kapital" under den. PHP lägger texten i en `<template>`,
och `visning.js` sätter in den som HTML i stället för snurrans egen text, utan
de tomma stycken som WordPress lämnar runt taggarna. Utan en sådan kortkod
gäller texten i koden. Texter som hänger ihop med fälten och valen ligger kvar
i koden.

## Mejl till facket

Kortkoden `[itp_mejl_till_facket]` ger en tom ruta som sajten placerar bland
sina egna block under snurran. `visning.js`, som laddas av `[itp_raknesnurra]`
på samma sida, letar upp rutan och fyller den med en knapp som visar ett mejl
till facket. Mejlet skapas av `facket.js` från resultatet och följer det när
användaren ändrar något. Beloppen är vad regeln kostar och vad det motsvarar i
månadssparande, det vill säga skillnaden mellan sparandet utan regeln och med
flytt. Mejlet går att kopiera eller öppna i mejlprogrammet, utan mottagare.
Rubrik och inledande text ligger i WordPress. Utan snurran på sidan förblir
rutan tom.

Själva mejlet kan också skrivas i WordPress, mellan kortkodens taggar:
`[itp_mejl_till_facket amne="…"]…[/itp_mejl_till_facket]`. Texten får
platshållarna `{kostnad}` och `{per_manad}`. PHP lägger texten oförändrad i en
`<template>` i rutan, och `facket.js` gör om WordPress stycken till vanlig text
och fyller i beloppen. Saknas månadsbeloppet stryks meningen med `{per_manad}`.
Utan ämne eller text används snurrans egna, `AMNE` och `MALL` i `facket.js`.

Rutans två hjälptexter är också attribut: `hjalp` står under knapparna när
mejlet visas, och `rakna_forst` visas i stället för mejlet innan användaren har
räknat. Utan `hjalp` står ingen text där; utan `rakna_forst` används snurrans
egen.

## Mätning

`matning.js` bestämmer vilka värden som lämnar webbläsaren och testas fristående.
`visning.js` skickar dem varje gång besökaren lämnar sidan eller fliken, om
något har ändrats sedan förra gången. Inget skickas innan besökaren har fyllt i
något. Varje sidvisning får en slumpad kod som bara finns i sidans minne och
skickas med varje gång.

Webbläsaren skickar till pluginen på sajten, `POST /wp-json/sgv/v1/itp-resultat`,
som genast skickar vidare till ett Apps Script och inte sparar något. Google ser
då sajtens server, inte besökaren. Pluginen ger sidan adressen i kortkodens
`data-insamling`. Förhandsvisningen har ingen sådan adress och skickar inget.
Endpointen är taktsbegränsad (10 anrop per minut och adress, 120 totalt, svar 429
vid överskridande) och tar bara emot små JSON-objekt som kontrolleras mot samma
fältlista som skriptet innan något skickas vidare; en begränsad förfrågan skriver
inte heller till databasen varje gång, utan räknas som stickprov var tionde 429;
adminsidan visar både stickprovet och det uppskattade antalet (stickprovet × 10).
Pluginen sparar bara räknare över anrop i databasen (ej autoload), aldrig
rapporterna. Fältlistorna i skriptet, pluginen och `matning.js` jämförs av
`tests/falt-parity.test.js`.

Skriptet, `apps-script/itp-resultat.gs`, kontrollerar varje värde och sparar i
fliken `Resultat` i det Google-ark det hör till. Finns koden redan skrivs den
raden över, annars läggs en ny till. Det blir en rad per sidvisning med det
besökaren såg sist, och kolumnen `resultat` säger om sidan visade ett resultat.
Ett okänt fält eller ett ogiltigt obligatoriskt värde ger ingen rad, och ett
ogiltigt frivilligt värde blir en tom cell. Koden söks bara bland de senaste 5000
raderna. När egenskapen `SGV_NYCKEL` är satt i skriptet krävs samma nyckel som
`?nyckel=` i anropet; pluginen skickar sin kopia från WordPress-databasen.

Varken sidan eller pluginen vet om raden sparades. Rader från allt annat än
sajten, som testmiljön, märks `test` i kolumnen `kalla`.

Skriptet klistras in i arket för hand. En ändring gäller först efter Deploy →
Manage deployments → New version, och adressen är då densamma. Ett nytt fält
läggs sist i skriptets lista. Skriptet lägger själv till dess rubrik.

Förhandsvisningen använder ES-moduler och måste därför visas via en
webbserver, inte som fil. Lokalt: `python -m http.server` i repots rot och
sedan `/itp/`.

Under Inställningar -> Småspararguiden finns nyckeln till mottagaren (i
wp_options, skickad som `?nyckel=`), en länk till kalkylarket, räknare över anrop
till endpointen och en knapp som skickar en provrad märkt `test` genom hela
kedjan. Sidan är byggd enbart med WordPress inbyggda admin-komponenter.
