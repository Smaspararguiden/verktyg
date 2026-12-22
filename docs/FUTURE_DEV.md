# Inte byggt

Här står sådant som är föreslaget men inte byggt. När något byggs flyttas det
som fortfarande gäller till `ARCHITECTURE.md` och `DECISIONS.md`, och avsnittet
här tas bort.

## Börja här: fäll ihop texten i korten

Föreslaget 2026-12-22, när pensionssidan hade byggts om till kort och det blev
mycket text på sidan. Andreas vill avvakta.

Tanken: varje kort visar bild, rubrik och en eller två meningar. Resten av
texten ligger bakom en rad "Läs mer" som fälls ut vid klick.

Så kan det göras: med WordPress eget block Details inuti kortet. Innehållet
ligger då kvar i sidan som vanliga block och ändras i redigeraren som förut
(`DECISIONS.md` 55). Pluginet behöver ingen ny funktion, möjligen lite stil för
avstånd och för raden man klickar på.

Inte provat: hur Details-blocket ser ut inuti ett kort.

Att tänka på:

- Någon måste välja vad som alltid ska synas i varje kort. Listor och länkar
  som är kortets poäng bör inte gömmas.
- Två kort i en rad är lika höga. Fälls det ena ut får det andra tomrum under
  sin text.
- Korta kort behöver ingen utfällning. Det gäller de långa, till exempel
  pensionssidans kort om kollektivavtal.
