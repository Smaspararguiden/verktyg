# Beslut

En daterad post per beslut. Poster raderas aldrig. Ett beslut som ersätts får
en hänvisning framåt till det nya.

## 1. Verktygen körs i webbläsaren, utan server (2026-10-22)

Räknesnurrorna skrivs i ren JavaScript och körs helt i besökarens webbläsare.
Lön och pensionskapital lämnar därför inte användarens dator, och det finns
ingen server att drifta eller betala för. Python valdes bort eftersom det inte
körs i webbläsaren utan en server eller en nedladdning på flera megabyte.

Inget byggsteg och inga ramverk: filerna publiceras som de är.

Beräkningen körs fortfarande i webbläsaren, men uppgifterna lämnar nu datorn för
statistiken, se 24.

## 2. Beräkning skild från visning (2026-10-22)

Varje verktyg har en beräkningsmodul som tar parametrar och användarens data
och returnerar siffror. Den vet inget om sidan. Det gör att den kan testas
fristående och jämföras med kalkylark rad för rad, och att samma beräkning kan
köras i Node om den någon gång behövs på en server.

## 3. Alla antaganden i en parameterfil (2026-10-22)

Avkastning, avgifter, skatt, premiesatser och liknande ligger i verktygets
parameterfil, med beskrivning och källa för varje värde. Beräkningsmodulen har
inga egna siffror. Antagandena ska vara lätta att ändra utan kodändring, och
"Så har vi räknat" visar samma fil som beräkningen använder.

Filen är JavaScript och inte `.env` eller JSON: den behöver kommentarer och
tabeller (aktieandel per ålder), och både webbläsaren och testerna kan läsa
den utan tolkning.

## 4. Eget repo (2026-10-22)

Verktygen ligger i ett eget repo. Smaspararguiden-Automations innehåller
interna Python-skript som hanterar API-nycklar och ignorerar `*.json`, och
smaspararboten deployar till produktion vid varje merge. Inget av dem hör ihop
med en publik webbsida. GitHub Team-planen ger obegränsat antal privata repos.

## 5. GitHub Pages som hosting (2026-10-22)

Pages ingår i Team-planen, och en merge till `main` publicerar. Alternativet att
ladda upp till WordPress-servern hos Hetzner via SFTP valdes bort: GitHub skulle
få skrivrätt till samma server som hela sajten. Sidan på Pages är publik även
från ett privat repo och får `noindex` tills den lanseras. Pages-adressen är
också testmiljön, så att andra kan testa via en länk.

Ersatt av 9: verktygen publiceras som WordPress-plugin. Pages finns kvar som
förhandsvisning.

## 6. Väntevärde i reala kronor (2026-10-22)

ITP-räknesnurran visar väntevärdet, i dagens penningvärde, och i första hand
kapital vid pension. Ett utfallsintervall valdes bort i första versionen.
Antagandena redovisas öppet i "Så har vi räknat".

## 7. En pensionsålder för alla, premier ända dit (2026-10-22)

ITP-räknesnurran räknar med samma pensionsålder för alla, 68 år, och med
premier fram till den. Dagens ITP1-avtal betalar premier till 66 år, men
riktåldern för pension höjs med tiden, och för den som är ung i dag blir den
troligen högre. Vi antar att avtalet följer med. Ingen anpassning efter
födelseår, åtminstone inte nu: en ålder är enklare att förklara.

Pensionsåldern är en parameter. Entrélösningens nedtrappning räknas från den,
så att den flyttar med om åldern ändras.

## 8. Typsnitt från repot, inte från Google Fonts (2026-10-22)

Räknesnurran använder sajtens typsnitt Lato, och filerna ligger i repot
(`itp/typsnitt/`, från Fontsource, med licensen OFL). Google Fonts valdes bort
eftersom varje besök då skickar besökarens IP-adress till Google. Bara
vanlig och fet vikt, och bara latinska tecken (som täcker å, ä och ö), för att
hålla nedladdningen liten.

Delvis ersatt av 10: på sajten används temats typsnitt. Filerna i repot
används bara av förhandsvisningen.

## 9. WordPress-plugin med kortkod, uppdaterad för hand via FTP (2026-10-22)

Verktygen publiceras som en WordPress-plugin, `smaspararguiden-verktyg.php`
i repots rot. Den skickar verktygets filer från sajtens egen server och
lägger in verktyget där en kortkod står, till exempel `[itp_raknesnurra]`.
Beräkningen körs fortfarande i besökarens webbläsare (1).

Skälet är integritet. Med iframe från GitHub Pages hämtade besökarens
webbläsare sidan från GitHub, som då fick IP-adress, tidpunkt och vilken
sida på smaspararguiden.se besökaren var på. IP-adressen är en
personuppgift. Som plugin pratar webbläsaren bara med smaspararguiden.se,
som redan tar emot besöket. Sajtens webbansvarig rekommenderade samma väg:
tredje parter kontaktas av servern, aldrig av besökarens webbläsare. För
statistiken gjordes ett undantag i 24, som togs bort i 26.

Uppdatering sker för hand: filerna skrivs över via FTP och sajtens cache
rensas i WordPress. Den första installationen gjordes med zip-fil, se 21.
FTP ersattes av zip-fil också för uppdateringar, se 38.
Automatisk uppdatering från GitHub valdes bort på
webbansvarigs inrådan. Den kräver kod från tredje part i pluginen och ger
GitHub en väg in till sajten, samma invändning som i 5. Priset är att en
merge till `main` inte längre publicerar något på sajten.

För att besökarnas webbläsare inte ska blanda en ny uppladdning med gamla
filer i cachen får filernas adresser en version från den senaste
ändringstiden bland dem. Pluginen behöver alltså inget nytt versionsnummer
för varje ändring.

Pages finns kvar som förhandsvisning, med `noindex`, så att andra kan testa
via en länk innan en ändring laddas upp.

## 10. Temat stylar det vanliga, vi bara komponenterna (2026-10-22)

Utan iframe hamnar verktyget i samma sida som WordPress-temat. Rubriker,
text, fält, knappar och tabeller får temats utseende, så att verktyget ser
ut som resten av sajten och följer med om temat ändras. Vår CSS styler bara
verktygets egna komponenter: rutorna, nyckeltalen, staplarna och
trafikljuset.

Alla våra regler gäller bara inuti verktygets element (`.sg-itp`), så de
når inte resten av sidan. Shadow DOM, som stänger ute temat helt, valdes
bort: då försvinner också det vi vill ärva.

Delvis ersatt av 22: fält och knappar ärver sidans typsnitt genom vår CSS.

## 11. Användaren anger trad och fond, vi räknar ut vad som går att flytta (2026-10-22)

Avtalat.se visar kapitalet per bolag och försäkring, och för varje försäkring
om den är traditionell försäkring eller fondförsäkring. Den visar inte hur
mycket av den traditionella försäkringen som är den obligatoriska delen.
Användaren kan alltså inte ange den, och vi frågar bara efter trad och fond.

Vi räknar den obligatoriska delen som hälften av det totala kapitalet, men
aldrig mer än det som ligger i trad. Den har fått hälften av varje
inbetalning och alltid legat i trad. För den som aldrig gjort något val
stämmer det exakt. För den som haft fond länge blir den något för stor,
eftersom fonden vuxit snabbare, och vinsten med att flytta något för liten.
Det står i "Så har vi räknat".

Inmatningen börjar med ett val: "Allt ligger i traditionell försäkring" ger
ett fält för totalen, som står på avtalat.se:s startsida.
"Jag har flera olika pensionsbolag" ger en rad per försäkring med belopp och
trad eller fond. Pensionsbolag frågar vi inte efter: det avgör inte
sparformen säkert och används inte i beräkningen.

Vi tvingar ingen att ta reda på något. Ovanför valet står att den som är
osäker kan välja att allt ligger i trad, så ser man hur illa det kan vara.
Resultatet säger att vi har räknat så.

## 12. Fördelningen av kommande inbetalningar är valfri (2026-10-22)

Avtalat.se visar hur kommande inbetalningar fördelas, till exempel 50 %
traditionell försäkring och 50 % fondförsäkring. Användaren kan ange andelen
till fond, högst den flyttbara halvan. Lämnas fältet tomt går alla nya
inbetalningar till trad, och resultatet säger att vi har antagit det.

Det ersätter antagandet att nya inbetalningar går dit kapitalet ligger i dag.

## 13. Vinsten visas också som eget sparande per månad (2026-10-23)

Vinsten med att flytta allt som går, och vinsten om regeln togs bort och allt
fick flyttas, visas också som hur mycket användaren skulle behöva spara själv
varje månad fram till pensionsåldern för samma effekt. Ett månadsbelopp är
lättare att förstå än ett kapital långt fram.

Det egna sparandet antas ligga på ISK i en global indexfond: bara aktier,
samma reala avkastning som i pensionen, 0,2 % i avgift och ISK-skatt i stället
för avkastningsskatt. Det skattefria beloppet på ISK räknas inte med, eftersom
det delas med allt annat sparande personen har.

Jämförelsen görs efter skatt. Pensionen beskattas som inkomst när den betalas
ut, det egna sparandet på ISK gör det inte. Vinsten i pensionskapital räknas
därför ner med skatten på pensionen innan den jämförs. Skattesatsen, 30 %, är
ett antagande som inte är bestämt. Bestämd i 19.

## 14. Användaren kan strunta i sparat kapital (2026-10-23)

Ett tredje val, "Vi struntar i sparat kapital", räknar bara på premierna från
och med nu, utifrån lönen. Den som inte vill eller kan ta reda på sitt kapital
får ändå ett svar.

## 15. Alecta räknas med 70 % aktier (2026-11-04)

Alecta räknas med 70 % aktier till 63 år, 60 % från 63 och 50 % från 66.

Alecta anger 60, 50 och 40 % aktier (faktablad 6187, från 15 mars 2026), men
har också 20 % alternativa tillgångar i alla tre inriktningarna: fastigheter,
alternativa krediter, infrastruktur och onoterat. De ligger mellan aktier och
räntor i avkastning. Under 2021–2025 gav de 5,0 % per år, mot 11,5 % för
aktierna och −0,4 % för räntorna i Alecta Optimal Pension, alltså knappt
halvvägs. Hälften av de alternativa räknas därför som aktier, vilket ger 10
procentenheter extra i varje steg.

## 16. Collectums avgift dras från premien (2026-11-04)

Modellen drar Collectums avgift, 0,55 % av premien och högst 450 kr per år,
innan premien fördelas på potterna. Den är inte en avgift på kapitalet och
det egna sparandet slipper den, så den hör hemma i jämförelsen med eget
sparande.

Taket hålls fast i dagens penningvärde, som Alectas avgiftstak. Det räknas på
hela premien, eftersom Collectum anger det per år och anställning.

## 17. Avgifterna för Alecta och entrélösningen ligger kvar (2026-11-04)

Alecta räknas med 0,05 % med tak plus 0,03 % i kapitalförvaltningskostnad,
entrélösningen med 0,08 % på aktiedelen.

Alectas totala kapitalförvaltningskostnad är 0,14 %, men av den är det bara
cirka 0,09 % som motsvarar en fonds årliga avgift, och den redovisade
avkastningen kan redan vara räknad efter de externa kostnaderna. Skillnaden är
inte avgörande för resultatet.

För entrélösningen visar avtalat.se 0,07–0,06 % i årlig avgift
(2026-11-04), och den totala avgiften ligger ofta en baspunkt högre. Det
stämmer med 0,08 % när allt ligger i aktier.

## 18. Lönen får ett karriärpåslag till 50 år (2026-11-04)

Lönen växer 2,5 % per år till 50 år och sedan 1,5 %. Inkomstbasbeloppet växer
1,5 % hela vägen.

Inkomstbasbeloppet följer genomsnittet, som hålls nere av att de som lämnar
arbetsmarknaden tjänar mer än de som kommer in. En enskild person gör också
karriär. Skillnaden spelar roll eftersom den avgör när lönen passerar
brytpunkten, där premien går från 4,5 % till 30 %.

Bland privatanställda tjänstemän 2025 är medellönen 44 900 kr vid 25–34 år,
54 000 kr vid 35–44, 60 100 kr vid 45–54 och 58 800 kr vid 55–64 (SCB). Det är
1,9 och 1,1 % per år upp till toppen och sedan en svag nedgång, därav stoppet
vid 50. Tvärsnittet visar också skillnader mellan generationer, så påslaget
hålls försiktigt på 1 procentenhet.

## 19. Skatten på pensionen är 30 % (2026-11-05)

Skatten på pensionen i jämförelsen med eget sparande är 30 %. Andreas har
bestämt det, och värdet är inte längre en platshållare. Det är ett antagande,
inte en beräkning av någons faktiska skatt, och det påverkar bara beloppet för
eget sparande per månad. Kapitalet och vinsten i kronor påverkas inte.

## 20. Trafikljuset och åldersvarningen ligger kvar (2026-11-05)

Andreas har gått igenom gränserna och behåller dem: rött under 10 % av vinsten,
grönt från 90 %, inget trafikljus när vinsten är under 10 000 kr och
åldersvarning från 55 år.

## 21. Första installationen med zip-fil, testmiljön först (2026-11-06)

Pluginen installerades som zip-fil via Tillägg i WordPress, inte via FTP.
Andreas kan då göra det själv med sin vanliga inloggning, utan FTP-uppgifter.
Sajtens webbansvarig rådde oss att först prova i testmiljön, sedan installera
på den skarpa sajten och där testa på en privat sida innan den publiceras. Så
gjorde vi. Hur senare uppdateringar laddas upp är inte bestämt. Det bestämdes
i 38.

## 22. Fält och knappar ärver sidans typsnitt (2026-11-06)

Temat stylar inte fält och knappar, och webbläsare låter dem inte ärva typsnitt
av sig själva. På sajten blev fälten därför små och fick webbläsarens typsnitt.
Vår CSS ger dem `font: inherit` och lite luft. Vi väljer inget eget typsnitt:
Andreas vill att sajtens tema styr det. Förhandsvisningen har inte längre egna
regler för fält och knappar, eftersom de dolde felet.

## 23. Källorna öppnas med en knapp (2026-11-06)

Källkolumnen i "Så har vi räknat" tog plats från övrig text, och ingen källa är
en länk. Sajtens webbansvarig föreslog en ikon med tooltip. Varje källa öppnas
i stället med en knapp, på en egen rad, eftersom en tooltip som visas vid hovring
inte fungerar på pekskärm.

## 24. Resultaten sparas i ett Google-ark, högst en gång per sidvisning (2026-11-07)

Vi vill veta hur många som får ett resultat och vilka resultat de får, med
exakta belopp, och kunna räkna på det i efterhand. Sajtens Plausible valdes bort:
det är byggt för besöksstatistik, data går inte att radera eller hämta ut på ett
smidigt sätt, och personuppgifter är inte tillåtna där. En fil eller en tabell på
sajtens server valdes också bort: det kräver att vi driftar kod som skriver på
servern och tar emot anrop från vem som helst, och en fil i pluginens mapp raderas
vid en uppdatering med zip-fil. Tabellen är nästa steg om arket inte räcker.
Webbläsaren skickar samma värden oavsett mottagare, så bara adressen ändras då.

Apps Script är enklast att bygga och ändra, och arket går att läsa direkt. Det är
ett undantag från att besökarens webbläsare inte ska kontakta tredje part (9):
Google får besökarens IP-adress i anropet, men den når varken skriptet eller
arket. Anropet görs utan kakor och utan sidans adress. Undantaget togs bort, se 26.

Det här sparas: dagen, allt besökaren fyllt i och allt vi räknat ut och visar.
Beräknade belopp avrundas som på sidan. IP-adress och klockslag sparas inte, så en
rad går inte att para ihop med sajtens loggar. Sidan säger vad vi sparar, och
integritetspolicyn får en rad om det. Vi ser inget samtycke som krävs för det här,
och det är Andreas bedömning som ansvarig.

Resultatet visas vid varje knapptryck och går inte att ändra när det väl är
skickat. Därför skickas det första gången besökaren lämnar sidan eller fliken,
med siffrorna just då, och sedan inte mer under sidvisningen. Den som byter flik
och sedan ändrar siffrorna räknas med de första, och den som laddar om sidan och
räknar igen räknas en gång till. Att känna igen en återkommande besökare skulle
kräva något sparat i webbläsaren, och det valdes bort.

När och hur ofta det skickas ersätts av 25.

## 25. En rad per sidvisning, med det besökaren såg sist (2026-11-09)

Den som ska räkna behöver oftast hämta sina uppgifter på avtalat.se eller
minpension.se i en annan flik. Med en rad vid första flikbytet (24) kom ofta en
gissning eller ett halvfärdigt resultat med i stället för de riktiga siffrorna.

Därför skickas sidvisningen varje gång besökaren lämnar sidan eller fliken, om
något har ändrats, och skriptet skriver över sidvisningens rad i stället för att
lägga till en. Raden känns igen på en slumpad kod som bara finns i sidans minne.
Den sparas inte i webbläsaren, så det krävs inget samtycke enligt reglerna om
kakor, och den säger inget om besökaren. Den som laddar om sidan, eller vars
mobil har stängt sidan i bakgrunden, får en ny kod och en ny rad.

Även sidvisningar utan resultat sparas, med det som är ifyllt så långt, så att
det syns hur långt de kommer som inte blir klara. Inget skickas innan besökaren
har fyllt i något. Raden visar alltid läget sist besökaren lämnade sidan, så den
som tar bort ett fält efter ett resultat får en rad utan resultat.

## 26. Statistiken går via sajtens server (2026-11-09)

Med anropet direkt från webbläsaren (24) fick Google besökarens IP-adress. Det
kan kräva samtycke, och sajtens webbansvarig påpekade att det bröt mot hans
princip om tredje part (9). Nu skickar webbläsaren till pluginen på sajten, som
genast skickar vidare till Apps Script. Google ser bara serverns adress, och
pluginen skickar inte vidare besökarens.

Att spara i en fil eller tabell och skicka till Google var 15:e minut valdes bort.
Det kräver lagring på servern som ska rensas och överleva uppdateringar, och
WordPress schemalagda körningar går bara när sajten har besök. Skriptet behöver
också slå ihop flera anrop med samma kod. Att skicka vidare direkt lagrar inget
och lämnar skriptet som det är. Nackdelen är att ett anrop som misslyckas
försvinner, i stället för att försökas igen.

Pluginen får därmed sin första kod som tar emot anrop från vem som helst. Den
släpper bara igenom små JSON-objekt och skickar dem bara till skriptet, som
kontrollerar varje värde.

## 27. Mottagaren kräver en nyckel när en är satt, och söker bara bland de senaste raderna (2026-11-09)

Adressen till Apps Script är publik, för förhandsvisningen publicerar repot, så vem
som helst kunde skriva rader direkt i arket. När egenskapen `SGV_NYCKEL` är satt i
skriptet kräver `doPost` samma värde som `?nyckel=...`. Sajtens plugin håller sin
kopia i WordPress-databasen, se 29. Innan egenskapen är satt accepteras alla anrop,
så utrullningen kan göras i vilken ordning som helst, men sätt egenskapen sist.
`provkor()` går förbi `doPost` och fungerar alltid.

Kodsökningen läser nu bara de senaste 5000 raderna i stället för hela kolumnen, som
blir långsam när arket växer. En sidvisning skickar igen inom några minuter, så en
kod äldre än så får en dubblettrad i stället för att skriva över, vilket är okej
för statistiken.

## 28. Statistik-endpointen är taktsbegränsad och vidarebefordrar bara små JSON-objekt (2026-11-09)

`POST /wp-json/sgv/v1/itp-resultat` är öppen för alla, som sidan själv, och varje
anrop höll tidigare en PHP-arbetare upp till tio sekunder mot Google. En flod av
anrop kunde då ta ner sajten, och vem som helst kunde skicka förfalskade rader till
arket genom sajten. Nu räknas anrop per adress och totalt (10 respektive 120 per
minut) i transienter innan något skickas vidare, och överskridande ger 429. Kroppen
ska vara högst 3000 tecken och ett JSON-objekt med högst 30 strängnycklar, och
timeouten mot skriptet är 5 sekunder. Google är ibland långsamt att starta, och med
3 sekunder räknades många anrop som misslyckade fast raden sparades. Endast räknare
över skickade, misslyckade och begränsade anrop sparas i wp_options
(`sgv_matning_stat`), aldrig rapporterna. Väntetiden ändrades till 3 sekunder, se 30.

Räkningen per adress sparar en hash av besökarens IP-adress som nyckel i en
transient, i en minut. Det är det enda om besökaren som sajten sparar för
statistiken, och det görs för att skydda sajten.

Allt ligger i pluginen, så inget behöver ändras i wp-config.php eller i nginx.
Saknas X-Forwarded-For blir adressräkningen en global gräns, vilket fortfarande
skyddar PHP-arbetarna. Filversionen är nu en hash av senaste ändringstiden, så
serverns klocka inte syns i URL:erna.

## 29. Nyckeln till statistikmottagaren ligger i wp_options och visas i admin (2026-11-09)

Repot publiceras via GitHub Pages, så en nyckel i en fil i repot skulle vara
offentlig. Därför ligger nyckeln i WordPress-databasen (`sgv_itp_nyckel`), skapad
första gången någon öppnar en admin-sida, och visas på Inställningar ->
Småspararguiden för den med behörigheten manage_options. Sidan är byggd enbart med
WordPress inbyggda admin-komponenter, utan egen CSS. Där finns också en länk till
kalkylarket, räknare över anrop till endpointen (se 28) och en knapp som skickar en
provrad märkt `test` genom hela kedjan. Export av statistiken sker fortfarande från
själva kalkylarket; här sparas aldrig rapportinnehåll.

## 30. Väntetiden mot Google är 3 sekunder (2026-11-10)

Varje anrop till statistikadressen håller en PHP-process medan pluginen väntar på
Google, och servern har ett begränsat antal sådana. Väntar varje anrop länge kan
servern sluta svara på andra sidor. Sajtens webbansvarig bedömer att nästan alla
anrop till Google är klara inom 3 sekunder, så väntetiden är 3 sekunder i stället
för 5 (28). Det som tar längre tid räknas som misslyckat i räknarna på
inställningssidan. Om raden ändå sparas i de fallen vet vi inte, så vi följer
räknaren och höjer bara om den visar många misslyckade.

## 31. Kapitalet vid 68 år fälls ihop, och uppmaningarna ligger i WordPress (2026-11-10)

Under resultatet ska det finnas uppmaningar att flytta, att donera via Octanys
Swish-widget och senare att skriva till facket. De byggs med vanliga block i
WordPress under kortkoden i stället för i pluginen, så att de går att ändra utan
en ny version och widgetarna används som på resten av sajten. Kortkoden ritar
hela snurran i ett stycke, så blocken hamnar efter den. Med staplarna och
CSV-knappen hopfällda kommer de ändå strax efter antagandena, där besökaren
fortfarande läser.

Att flytta in blocken mitt i resultatet valdes bort tills vidare. Resultatet
ritas om vid varje knapptryck, så det kräver mer kod för att blocken inte ska
försvinna. Det är nästa steg om avståndet visar sig för stort.

Även antagandena och "Så har vi räknat" fälldes ihop, se 32.

## 32. Allt utom huvudresultatet ligger i en expander (2026-11-10)

Med bara kapitalet hopfällt (31) låg antagandena, texten om vad vi sparar och
"Så har vi räknat" fortfarande mellan resultatet och uppmaningarna, och på
datorn scrollade man lätt inte så långt. Nu ligger antagandena, kapitalet och
"Så har vi räknat" i en ruta, "Se ditt kapital vid 68 år och hur vi har räknat",
direkt efter huvudresultatet. Kapitalet och beräkningen blir expandrar inuti den,
alltså dubbla för den som vill se dem.

Antagandena syns därmed inte längre utan ett klick. Det är en avvägning: de
säger till exempel att vi räknat som om allt ligger i traditionell försäkring,
men uppmaningarna väger tyngre. Texten om vad vi sparar flyttades i stället
överst i snurran, så att besökaren ser den innan hen fyller i något och den inte
göms i rutan.

## 33. Mejlet till facket har en egen kortkod och användarens belopp (2026-11-11)

Användaren ska kunna skicka ett mejl till sitt fack med vad regeln kostar just
henne eller honom. Beloppen finns bara i snurran, så mejlet skapas där. Rutan
ska ändå kunna ligga bland de andra uppmaningarna, som är vanliga block i
WordPress (31). Därför har den en egen kortkod som bara ger en tom ruta, och
snurran fyller den var den än ligger på sidan.

Mejlet visas först när man klickar, så att uppmaningen tar lite plats. Det
månadsbelopp som nämns är vad regeln ensam kostar, alltså skillnaden mellan de
två sparbeloppen på sidan. Den siffran står inte på sidan, och därför uttrycks
meningen som vad kravet kostar, inte som "mer i pension". Steg 2, att välja
förbund och få förslag på mottagare, ska få plats i samma ruta.

## 34. Mejlet till facket skrivs i WordPress (2026-11-11)

Ordalydelsen i mejlet ändras oftare än snurran, och varje ändring krävde en ny
version av pluginet. Nu kan texten skrivas mellan kortkodens taggar, där
resten av uppmaningarna redan redigeras (31). Beloppen kommer in genom
platshållare, eftersom de bara finns i snurran (33).

Ett textfält på pluginets inställningssida valdes bort: WordPress hade då inte
ändrat i texten, men mejlet hade legat långt från sidan där det syns. Att
WordPress gör stycken av texten hanteras i webbläsaren, där det går att testa.
Utan egen text används den i koden, så att sidan fungerar innan texten flyttas
över.

## 35. Rutans hjälptexter är attribut i kortkoden (2026-11-11)

Texten om att fylla i namnet och skicka mejlet hör till mejlet, så den ska
synas först när mejlet är utfällt. Skriven i WordPress under kortkoden syntes
den redan innan. Den och texten som ber användaren räkna först är därför
attribut i kortkoden, så att de går att redigera i WordPress som mejlet (34)
men visas inne i rutan.

## 36. Förklarande texter i snurran skrivs i WordPress (2026-11-13)

Den som inte vet om hen har ITP1, eller inte vill logga in med BankID, ska
inte fastna i formuläret. Hjälpen för det är text, och formuleringen ska kunna
prövas utan en ny version av pluginet. Därför kan två texter skrivas i
WordPress med en egen kortkod, `[itp_text]`. En kortkod med text mellan
taggarna valdes i stället för attribut, eftersom texterna har stycken och
listor, som WordPress inte tål i ett attribut.

Bara fristående förklaringar blir redigerbara. Texter som nämner fält eller
val ligger kvar i koden, så att en ändring i WordPress inte kan hänvisa till ett
val som inte finns. Hjälpen om ITP1 ligger i en expander, eftersom hovring inte
fungerar på mobilen. Inget kapital uppskattas åt den som inte loggar in: den
väljer att strunta i sparat kapital.

## 37. Inloggningshjälpen ligger i en egen expander (2026-11-13)

Instruktionen för att hitta sitt kapital behövs bara av den som loggar in, men
tog lika mycket plats som valet att strunta i kapitalet. Den ligger nu i
expandern "Så hittar du ditt kapital", som också nämner minpension.se, och går
att skriva i WordPress som `hitta_kapital` (36). Raden om Alecta flyttade in
dit, så att all hjälp för inloggningen finns på ett ställe.

## 38. Uppdateringar laddas upp som zip-fil, inte via FTP (2026-11-25)

Varje ny version av pluginen laddas upp som zip-fil via Tillägg i WordPress,
på samma sätt som den första installationen (21). Det gör Andreas eller sajtens
webbansvarig. Skälet är detsamma som i 21: det går med en vanlig inloggning i
WordPress, utan FTP-uppgifter. Det ersätter meningen om FTP i 9; resten av 9
gäller.

Efter uppladdningen rensas sajtens cache, annars får besökarna de gamla
filerna. Zip-filen får ett nytt versionsnummer i pluginens huvud, så att
WordPress visar vilken kopia som ligger på sajten. Adressernas `?ver=` (9)
sköter fortfarande besökarnas webbläsare och behöver inget versionsnummer.

## 39. ISK eller depå: en simulator som jämför både samma pengar och samma risk (2026-11-25)

Simulatorn i `isk-depa/` byggs först som arbetsverktyg för Andreas, som
underlag till artiklar. Den visas bara på GitHub Pages och ligger inte i
pluginen. Kortkoden kommer om den ska publiceras.

Kortkoden kom i 49.

Den jämför två saker. Samma pengar är det de flesta läsare gör: samma
aktieandel på båda kontona. Samma risk följer resonemanget i intervjun med
Jacob Lundberg: staten står för en del av en förlust på depån, så den som har
depå kan ha mer aktier med samma risk efter skatt. Depåns aktieandel blir ISK:s
delad med (1 − statens andel). Ingen befintlig kalkylator räknar så, och det är
skälet att bygga en egen.

Statens andel av en förlust är 21 % som utgångsläge. Simulatorn räknar på hela
depån, så en förlust på den har inga vinster på depån att kvittas mot. Då gäller
70 % avdrag med 30 % skatt, och det får alla. 30 % kräver vinster på andra
marknadsnoterade värdepapper och kan väljas på sidan.

Det som inte ligger i aktier står på sparkonto utanför ISK i båda portföljerna,
eftersom ränta på sparkonto beskattas lägre än pengar på ISK när räntan är
under schablonräntan. Depåns aktieandel stannar vid 100 %: mer kräver lån, och
lån räknar vi inte med.

Allt räknas månad för månad, eftersom ISK-skatten bygger på kvartalsvärden och
månadssparande. Beloppen är nominella, eftersom både ISK-skatten och skatten
på vinst räknas på nominella belopp. Depån säljs vid varje tidshorisont, så att
alla siffror är vad som blir kvar efter all skatt. ISK-skatten förenklades
sedan till värdet 1 januari, se 41.

Samma pengar och samma risk ersattes av en jämförelse med användarens siffror,
se 47.

## 40. Verktygen hålls isär, och det de delar kopieras (2026-11-25)

Varje verktyg ligger i en egen mapp och laddar inget från ett annat verktygs
mapp. Ett nytt repo per verktyg vore för mycket, men verktygen ska kunna
ändras och laddas upp utan att ett annat påverkas. Ett gemensamt bibliotek
skulle göra att en ändring för det ena verktyget kan ha sönder det andra utan
att någon märker det.

Det som delas är små hjälpfunktioner (`delat.js`) och typsnitten. De kopieras
in i varje verktyg och hålls identiska: samma namn betyder samma kod.
`tests/kopior.test.js` jämför kopiorna och kontrollerar att inget verktyg pekar
in i ett annat. Det är en kompromiss: kopior är inte snyggt, men de är få och
korta, och testet gör att de inte kan glida isär i tysthet. Frågan tas upp igen
om det kommer ett tredje verktyg eller om beräkningslogik behöver delas.

## 41. ISK eller depå: ISK-skatten på värdet 1 januari, och fondavgiften med (2026-11-27)

Avgiften månad för månad och kvartalsvärdena blev val i 42.

Simulatorn räknar ISK-skatten på kontots värde 1 januari, inte på
Skatteverkets kapitalunderlag (snittet av värdet vid fyra kvartalsskiften plus
årets insättningar, delat med fyra). Det är lättare att förklara och att
kontrollräkna i ett eget kalkylark, och skillnaden är liten jämfört med andra
antaganden, till exempel hur statslåneräntan och därmed ISK-skatten utvecklas.
Med 8 % avkastning blir skatten ett år cirka 4 % lägre än med kvartalsvärden,
och ISK efter 30 år under 1 % högre. Årets insättningar beskattas först året
efter. Förenklingen gynnar alltså ISK lite.

Fondens totala avgift dras från aktierna på båda kontona, månad för månad.
Avkastningen i scenarierna är därför före avgift. Avgiften påverkar ISK och depå
nästan lika, men den måste med för att beloppen ska gå att stämma av mot ett
eget kalkylark.

## 42. ISK eller depå: enkelt som standard, exakt som val (2026-11-27)

Både ISK-skatten och fondens avgift räknas som standard på värdet 1 januari
och dras i slutet av året. Det är viktigare att siffrorna går att förstå och
räkna efter i ett eget kalkylark än att de sista kronorna blir rätt.

De exakta sätten finns kvar som två val på sidan: Skatteverkets kapitalunderlag
(snittet av fyra kvartalsvärden plus årets insättningar) och avgiften dragen
varje månad på det aktuella värdet. Med dem går det att stämma av mot andra
kalkylatorer, till exempel Rika tillsammans, som räknar ISK-skatten på
kvartalsvärden.

Ersatt av 47: de exakta sätten togs bort.

## 43. Fond eller ETF: kostnaderna summeras som om innehavet inte växer (2026-11-27)

Verktyget i `fond-etf/` jämför vad en fond och en ETF kostar per år,
beroende på hur länge man behåller dem. Det räknar som grafen i underlaget
Andreas utgick från: noll avkastning, så att alla kostnader kan läggas ihop i
kronor och delas med beloppet och antalet år. Det gör jämförelsen lätt att
förklara och att kontrollera för hand.

Fonden kostar bara sin årliga avgift. ETF:en kostar sin årliga avgift och
dessutom courtage, halva spreaden och valutaväxling, både vid köp och vid
försäljning. Rutan "Handlas i SEK" tar bort växlingen. Besökaren väljer själv
courtageklass, bland Avanzas och Nordnets klasser eller ett eget courtage:
procent med minimiavgift eller en fast avgift per affär.

Allt räknas i kronor. Avanzas klasser för utländska börser är därför inte med,
eftersom deras minimiavgift är i euro eller pund. Det kräver en växelkurs och
kan läggas till senare.

En fond och en ETF jämförs, över 30 år. Verktyget visas bara på GitHub Pages
till att börja med och ligger inte i pluginen. Kortkoden kommer när det ska
upp på sajten. Kortkoden kom i 49.

Ersatt av 46: verktyget räknar med avkastning, och ETF:ens säljkostnader tas på
vad den är värd när den säljs.

## 44. ISK eller depå: ISK-skatten är en parameter (2026-11-28)

Simulatorn räknar inte längre fram ISK-skatten från statslåneräntan, utan
skattesatsen står direkt i parameterfilen och i formuläret, i procent av
kapitalunderlaget. Det är skatten som läsare och artiklar talar om, till exempel
1,164 % för 2027, och den är lättare att känna igen och stämma av än en ränta som
först ska plussas på, jämföras med ett golv och gånger 30 %. Statslåneräntan,
tillägget på 1 procentenhet och golvet på 1,25 % togs bort ur parameterfilen och
nämns bara i beskrivningen av skatten.

## 45. ISK eller depå: depån säljs med schablonmetoden när den ger lägre skatt (2026-11-28)

Den som säljer marknadsnoterade aktier eller fondandelar får välja
schablonmetoden: omkostnadsbeloppet sätts till 20 % av försäljningspriset.
Simulatorn räknar med det sätt som ger lägst skatt, eftersom det är vad den som
säljer gör. Det spelar roll först när vinsten är mer än 80 % av värdet, alltså
när depån har vuxit till mer än fem gånger det som satts in. Då blir
vinstskatten högst 0,8 × 30 % = 24 % av värdet.

Med 100 000 kr, 8 % och 100 % aktier på båda kontona går depån om ISK efter 29
år i stället för 33. Regeln är alltid på och har inget val på sidan: ingen som
säljer har skäl att låta bli. Andelen 20 % står i parameterfilen.

## 46. Fond eller ETF: räknar med avkastning (2026-12-01)

Ersätter 43. Fonden och ETF:en växer med samma avkastning varje år, 5 % som
exempel: aktiemarknadens avkastning efter inflation och ISK-skatt, före
fondernas avgifter. Besökaren kan ändra den i fältet "Avkastning minus
ISK-skatt", och värdet står i parameterfilen. Fältet togs bort i 52.

Med noll avkastning gick det inte att visa vad fonden och ETF:en är värda år
för år, och Andreas ville se just det: värdet om ETF:en säljs, skillnaden mot
fonden och alla avgifter som har betalats. Med avkastning tas den årliga
avgiften på ett växande belopp, och courtage, spread och växling vid
försäljningen tas på vad ETF:en är värd då. Det flyttar brytpunkten något
senare. För exemplet med Avanza Global, Lysas ETF och Avanza Mini blir den år
16 i stället för år 15. Samma sak syntes i kalkylarket som jourartikeln om
ETF:er bygger på.

Hela sidan räknar på samma sätt, så att tabellen, diagrammet, slutsatsen och
meningen om vad ETF:en ger efter tio år inte säger emot varandra. Diagrammet
visar fortfarande den genomsnittliga årliga kostnaden, nu som hur mycket lägre
avkastningen har blivit per år på grund av kostnaderna, med ETF:en såld det
året. Med noll avkastning blir det nästan samma tal som förut. Avgifterna dras
på värdet i början av varje år.

## 47. ISK eller depå: en jämförelse med användarens siffror (2026-12-03)

Ersätter 42 och delar av 39. Snurran gjordes om efter artiklarna till
Småspararguiden och Aktiespararna, när Andreas ville att den skulle gå att
känna igen från texterna och vara lättare att förstå.

Jämförelserna "samma pengar" och "samma risk" togs bort. 70 % på ISK mot 89 %
på depå gick inte att förstå. I stället finns en jämförelse år för år med
användarens egen årliga avkastning, och en tabell med scenarierna i
parameterfilen. Båda använder användarens belopp, aktieandelar, skatter,
avgifter och förlustavdrag. Bara avkastningen skiljer. Hjälptexten under
aktieandelarna säger vilken andel på ISK som har samma risk som andelen på
depån (en fast tumregel sedan 48). Kraschen är nu artiklarnas: 30 % ner första året, sedan 8 %.

ISK-skatten och avgiften räknas bara på värdet 1 januari. De exakta sätten
från 42 togs bort, eftersom de gjorde formuläret svårare för små skillnader.

Fonden på ISK och fonden på depån kan ha olika avgift (bara för pengar som
redan står på en depå, se 48). Startbeloppet kan redan
ligga i en fond på depån med en vinst som inte är beskattad. Då anger man vad
fonden köptes för. ISK-alternativet säljer allt och betalar skatten innan
pengarna sätts in på ISK. Depåalternativet säljer bara det som ska till
sparkontot. Med det går det att räkna på frågan "jag har en gammal fond på
depån, ska jag byta?".

Hur stor del av en förlust som kommer tillbaka väljs bland 30 %, 21 %, 14,7 %
och 0 %. 21 % gäller bara så länge underskottet av kapital, räntor på bolån
inräknade, är högst 100 000 kr per år. Över gränsen ger underskottet 21 %
skattereduktion i stället för 30 %, alltså 14,7 % av förlusten. Det hade vi
missat i både snurran och artiklarna. Ett belopp som räknar med att en del av
en förlust kommer tillbaka får en stjärna, och under tabellen står villkoren
för det valda avdraget.

## 48. ISK eller depå: "Jag har pengarna i depå idag" (2026-12-03)

Fälten "Köpt för" och en avgift per konto behövs bara för pengar som redan står
i en fond på en depå. För alla andra gjorde de formuläret svårare. De syns nu
bara när kryssrutan "Jag har pengarna i depå idag" är ikryssad. Annars finns en
enda avgift som gäller fonden på båda kontona, och pengarna räknas som nya,
köpta för startbeloppet.

Hjälptexten under aktieandelarna är en fast tumregel i stället för en uträknad
andel: med 21 % av förlusterna tillbaka ger 100 % aktier på depå ungefär samma
risk som 75 % aktier på ISK. Den uträknade andelen, 79 %, tog inte hänsyn till
ISK-skatten och räntan på sparkontot. 75 % ligger i spannet 70–80 % som
artiklarna använder, och en fast mening är lättare att läsa.

Meningen om kapitalunderlaget i formuläret togs bort. Förenklingen, värdet
1 januari i stället för Skatteverkets kvartalssnitt plus insättningar, står i
"Så har vi räknat".

## 49. Fond eller ETF och ISK eller depå får kortkoder i pluginen (2026-12-03)

Båda snurrorna ska upp på sajten samtidigt som podden om dem. De får varsin
kortkod i samma plugin som ITP-snurran, `[fond_etf_raknesnurra]` och
`[isk_depa_raknesnurra]`, i stället för en egen plugin var. En plugin är en
uppladdning och en sak att hålla reda på för den som laddar upp (38).

Kortkoderna fungerar som `[itp_raknesnurra]`: ett tomt element som verktygets
`visning.js` fyller, stilmallen bara på sidor som använder verktyget och
`?ver=` från verktygets egna filer. De skickar inget någonstans och har inga
attribut. Allt räknas i besökarens webbläsare.

## 50. Pluginen laddar ingen kod om en annan kopia redan är laddad (2026-12-03)

Den 17 november låg sajten nere en stund. En zip med filerna direkt i roten,
utan mappen `smaspararguiden-verktyg`, installerades som en andra plugin bredvid
den första. Båda laddades, och PHP kraschade på varje sida när samma funktion
deklarerades två gånger. GitHubs "Download ZIP" ger samma sak, med mappen
`verktyg-main`.

`smaspararguiden-verktyg.php` har därför bara pluginens huvud och ett skydd.
Är en annan kopia redan laddad läser den inte in koden i `pluginkod.php`, utan
visar en varning i adminpanelen om vilken kopia som används och vilken som kan
tas bort. Skyddet kan inte ligga först i filen med funktionerna, eftersom PHP
deklarerar en fils funktioner innan filen körs. Det provades i PHP 8.4.

Skyddet känner också igen en kopia från före skyddet, 0.1.16 och äldre, om den
laddas först. Laddas en sådan kopia efter en ny kraschar det fortfarande, så
den första uppladdningen av en version med skyddet görs med pluginen
avaktiverad.

## 51. Zipen byggs av en GitHub Action när en release publiceras (2026-12-03)

Zipen byggdes tidigare för hand av den som skulle ladda upp, och det var så
den felaktiga zipen i 50 uppstod. Nu bygger `publicering/zip.js` den, med allt
i mappen `smaspararguiden-verktyg` och bara de filer verktygen laddar. När
Andreas publicerar en release på GitHub kör en GitHub Action testerna, bygger
zipen och lägger den på releasen. Releasens tagg, till exempel `v0.1.17`, blir
versionen i pluginens huvud, så versionsnumret i repot behöver inte räknas upp
för hand.

Den senaste zipen finns alltid på samma adress, så den som laddar upp, Andreas
eller sajtens webbansvarig, hämtar den därifrån. Skriptet använder bara Nodes
egna moduler, som resten av repot.

## 52. Fond eller ETF: avkastningen går inte att ändra på sidan (2026-12-03)

Fältet "Avkastning minus ISK-skatt" från 46 är borttaget. Avkastningen, 5 %
om året, står i parameterfilen och nämns i hjälptexten under beloppet.
Andreas bedömde att den inte påverkar svaret så mycket att den behöver ett
fält. För exemplet med Avanza Global, Lysas ETF och Avanza Mini är brytpunkten
år 16 med 0, 3 och 5 % avkastning, och år 17 med 8 %. Ett fält färre gör formuläret lättare att förstå.

## 53. Fond eller ETF: brytpunkten visas avrundad till närmaste år (2026-12-03)

Strecket i diagrammet ligger där fondens och ETF:ens kostnadslinjer korsar
varandra, ofta mitt i ett år. Texten bredvid strecket, slutsatsen och kolumnen
"Lönar sig efter" i artikeln om Lysas ETF visar den punkten avrundad till
närmaste år, så att texten och strecket hör ihop. Andreas valde det.

Texten kan därför säga ett år då fonden fortfarande är något billigare om man
säljer. För Avanza Global mot Lysas ETF med Avanza Medium och 100 000 kr korsar
linjerna vid 6,3 år, så texten säger 6 år. Säljer man då är ETF:en värd 13 kr
mindre än fonden, och först år 7 är den värd mer. Tabellen år för år markerar
fortfarande det första hela året då ETF:en är värd mer.

## 54. Fond eller ETF och ISK eller depå stylar sina egna tabeller (2026-12-03)

Ersätter för de två verktygen regeln från ITP-snurran att tabeller lämnas åt
WordPress-temat. På testmiljön gav temat tabellerna ingen luft i cellerna,
inga linjer mellan raderna och större text, också i rubrikraden. På GitHub
Pages syntes inget av det, eftersom förhandsvisningen har egna regler som står
i för temat.

Nu har båda verktygens `stil.css` regler för tabellerna, bara inuti
verktyget: luft, en tunn linje under varje rad och 90 % av sidans textstorlek.
Cellerna tar tabellens typsnitt och storlek, så att ett tema med större
rubrikceller inte tar över. Baksidan är att tabellerna inte följer med om
sajten byter utseende, och att de kan se lite annorlunda ut än tabeller i
artikeltexten. Det är samma avvägning som för färgerna, som också är tagna
från sajten och skrivna in i verktyget.

ITP-snurran ser rätt ut på testmiljön och lämnas som den är.

## 55. Börja här-sidorna: innehållet i WordPress, flikrad och kort från pluginen (2026-12-17)

Börja här-sidorna (Pension, Sparande, Bostäder och lån) hade byggts om flera
gånger och såg olika ut. Kravspecen från mars 2026 vill ha en sida per ämne,
med flikar som följer med när man rullar och kort med samma utseende.

Text och bilder ligger kvar i WordPress, som vanliga block. Andreas ska kunna
ändra en text utan PR, merge och uppladdning, och innehållet ska överleva
deployer, serverflytt och temabyten. Därför ligger inget innehåll i repot, och
därför är ett kort en vanlig grupp med en klass och inget eget block: utan
pluginen finns rubriker, bilder och texter kvar på sidan, bara utan flikrad
och kortutseende. Av samma skäl byggs det inte i temat, där det hade legat
hos sajtens webbansvarig utan tester och historik.

Pluginen står för det som inte går att göra i redigeraren: flikraden, som
kortkoden `[borja_har_flikar]` bygger av sidans rubriker på nivå 2, kortens
utseende och mönster att bygga sidan av. Flikarna läses från rubrikerna i
stället för att skrivas en gång till, så att de inte kan komma i otakt med
sidan.

Det ligger i samma plugin som räknesnurrorna, i en egen mapp, av samma skäl
som i 49: en plugin är en uppladdning och en sak att hålla reda på. Mappen
har ingen beräkning och är inget verktyg i den mening som 40 avser, men
laddar liksom verktygen inget från en annan mapp.

## 56. Börja här: temats breda yta och högst två kort i bredd (2026-12-18)

Första versionen (55) låg i textkolumnen, 645 pixlar. Två kort i bredd blev
då cirka 310 pixlar var, med korta textrader och höga kort, och på en stor
skärm en smal remsa mitt på sidan. Sajtens webbansvarig hade i ett eget
utkast använt sidans breda yta och föredrog den.

Flikraden, avsnittsrubrikerna och kortraderna är nu breda block. Bredden
skrivs inte in i pluginen: blocken får WordPress egen klass `alignwide`, och
temat avgör hur brett det är. Byter sajten tema eller ändrar temats bredd
följer sidorna med. Inledningen ligger kvar i textkolumnen, eftersom långa
rader är svåra att läsa.

Korten ligger högst två i bredd, också på den breda ytan. Andreas valde det:
fler i bredd gör sidan svårare att läsa av. På mobil ligger de ett i bredd,
som förut.

Med temats 1340 pixlar blir ett kort cirka 650 pixlar brett och bilden överst
cirka 340 pixlar hög. Om det visar sig för stort med riktiga bilder är nästa
steg ett tak för kortradens bredd.

## 57. Pluginen provas i WordPress Playground på den egna datorn (2026-12-18)

Testmiljön aibot försvann när kontot hos det gamla webbhotellet avslutades,
och det finns ingen ny. Pluginen laddas upp till sajten av Andreas eller
sajtens webbansvarig (38), så utan testmiljö gick en ändring inte att prova i
WordPress förrän den låg på den riktiga sajten, där ett PHP-fel tar ner alla
sidor (50).

`testmiljo/starta.js` startar därför WordPress Playground, WordPress eget
verktyg för en tillfällig WordPress, med pluginen från repot. Det kostar
inget, kräver bara Node, som repot redan behöver för testerna, och låter
Andreas prova och ändra själv utan att vänta på någon annan. Local och Studio
valdes bort för att de är program att installera och hålla efter, och en
kopia av sajten behövs inte för det pluginen gör.

Det här ersätter inte en testmiljö med sajtens innehåll, tema, cache och
övriga tillägg. Det som bara syns där, till exempel hur sidan ser ut med
sajtens färger eller hur Hummingbird hanterar filerna, kontrolleras på sajten
efter uppladdning.

Playground är låst till en version i `testmiljo/package.json`. Version 3.1.71
gick inte att starta som den var: den saknade paketet `bottleneck`, som
därför står som ett eget beroende.

## 58. Testsajten sparas i en mapp på datorn mellan starterna (2026-12-18)

Ändrar 57 på en punkt: testsajten var borta varje gång den stängdes. Det
räckte för att prova att en ny version laddar, men inte för att bygga en sida
med riktiga bilder och texter och fortsätta på den efter nästa kodändring.
Andreas förlorade en sådan sida när testsajten startades om.

`testmiljo/starta.js` startar nu Playground med dess kommando `start`, som
sparar sajten i `~/.wordpress-playground/sites/`. Sidor, bilder och
inställningar ligger kvar mellan starterna, och pluginens kod läses som förut
från repot. `--borja-om` kastar den sparade sajten och `--tom` ger en sajt
som inte sparas, som i 57.

Det provades den 18 december 2026: en sida och en bild som lades in fanns
kvar efter omstart, omstarten tog några sekunder mot över en minut för en ny
sajt, och en sida laddade på cirka två sekunder i båda lägena.

Sajten sparas per mapp som skriptet startas från. En session i en egen
arbetskopia får därför en egen testsajt och rör inte Andreas.

## 59. Börja här: flikraden är en rad som sveps i sidled på mobil (2026-12-22)

Ändrar 55 på en punkt: på mobil låg flikarna två i bredd, rad under rad.
Det var byggt för tre eller fyra avsnitt, som i förslaget från våren 2026.
Pensionssidan har sju. Då blev flikraden fyra rader, och när den låg fast
överst täckte den 40 procent av en mobilskärm.

På mobil är flikarna nu en enda rad som sveps i sidled. Raden är lika hög
hur många avsnitt sidan än har: 7 till 9 procent av skärmen med sju flikar.
En flik blir högst fyra femtedelar av raden bred, och en längre text bryts
på två rader. Därför syns alltid en bit av nästa flik, och det är den som
visar att det finns fler. Raden flyttar sig själv så att den markerade
fliken syns. Den flyttas i ett hopp: en mjuk rullning av raden avbröt i
Chrome sidans egen mjuka rullning till avsnittet.

Från 600 pixlar är flikraden som förut.

Samtidigt rättades ett fel för den som är inloggad: WordPress håller redan
adminfältets höjd fri överst vid rullning, och flikraden räknade den en gång
till. Rubriken stannade då för långt ner, och fliken före den klickade blev
markerad. Besökare, som inte har något adminfält, märkte inget.
