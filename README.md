# verktyg

Verktyg som Småspararguiden publicerar på smaspararguiden.se, till exempel
räknesnurror. Varje verktyg körs helt i besökarens webbläsare och
publiceras som en WordPress-plugin med en kortkod per verktyg. GitHub Pages
visar en förhandsvisning.

## Verktyg

| Mapp | Verktyg | Status |
|---|---|---|
| `itp/` | Räknesnurra för ITP1: vad man vinner på att flytta till fondförsäkring och vad regeln om obligatorisk traditionell försäkring kostar | Under utveckling |
| `isk-depa/` | Simulator: ISK eller depå, år för år och i olika scenarier, också för en gammal fond på depån | Kortkod `[isk_depa_raknesnurra]` |
| `fond-etf/` | Fond eller ETF: genomsnittlig årlig kostnad beroende på innehavstid | Kortkod `[fond_etf_raknesnurra]` |
| `borja-har/` | Inget verktyg: flikrad och kort för Börja här-sidorna, vars text och bilder skrivs i WordPress | Kortkod `[borja_har_flikar]`, inte uppladdad än |

## Dokumentation

- `docs/ARCHITECTURE.md` – hur det fungerar
- `docs/DECISIONS.md` – varför det fungerar så
- `docs/PLAN_*.md` – pågående arbete

## Testmiljö

```bash
node testmiljo/starta.js
```

startar en WordPress med pluginen på http://127.0.0.1:9400. Sidor och bilder
som läggs in där ligger kvar till nästa start. `--borja-om` börjar om från en
ny sajt. Se `docs/ARCHITECTURE.md`, avsnittet "Testmiljö på den egna datorn".

## Tester

```bash
node --test
```
