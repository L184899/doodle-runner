# CLAUDE.md — Doodle Runner

2D endless runner i håndtegnet notatbok-stil. Helten løper på stedet mens
notatbok-siden ruller mot deg: hopp over pigger/hull, dukk under bjelker/tak,
land på plattformer. Norsk UI. Eier: Lasse (svar på norsk).

## Kjør / bygg / test
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # tsc + vite → dist/ (statiske filer)
# logikk-tester (node, ikke del av appen):
npx esbuild src/_test.ts --bundle --format=esm --outfile=tmp.mjs && node tmp.mjs && rm tmp.mjs
```
Deploy: GitHub Actions (`.github/workflows/deploy.yml`) bygger og legger ut på
GitHub Pages ved push til `main`. `vite.config.ts` har `base: './'` for Pages.

## Arkitektur
- `src/game.ts` — all spill-logikk (ren-ish). Fysikk, hindringer, kollisjon,
  partikler, pattern-generator, level-bygging. Skrueknapper i `BASE`-objektet.
- `src/levels.ts` — 6 håndlagde levler (oppskrift av pattern-navn, IKKE random).
- `src/sketch.ts` — håndtegnet tegneverktøy: line-boil (strek-jitter ~9 Hz),
  skjelvende streker, skravering.
- `src/render.ts` — all canvas-tegning + skjermer (meny, level-velger,
  progress-bar, død/fullført) + UI-knapp-geometri (eksportert for klikk).
- `src/main.ts` — løkke, input (tastatur + touch-soner), skjerm-navigasjon,
  localStorage. `window.__g` eksponeres for debugging.
- `src/_test.ts` — node-tester av logikken (ekskludert fra build via tsconfig).
- `src/sim.ts` — UTDATERT måle-simulator (ekskludert; må oppdateres til nytt
  obstacle-system før rigorøs meter-måling).

## Spill-modeller
- To moduser: `free` (uendelig, random patterns, rekord i localStorage) og
  `level` (6 baner med mållinje, fast fart pr level).
- `phase`: menu → levels (velger) → playing → dead/complete.
- Hindringstyper (`ObstacleKind`): `spike` (hopp), `gap` (hopp/trinn),
  `platform` (kort bjelke / lang høyvei / blokk(`solid`) / trinn; `topSpikes`
  = pigger oppå, gli under), `hang` (lavt tak m/pigger, dukk under).
- `makePattern` deles av free + level. Pattern-navn: spike, spikes2, gapS, gapM,
  beam, block, highroad, roof, hang, stones, spikeBeam.
- Levler låses opp sekvensielt (`g.unlocked`, localStorage `doodle-unlocked`).

## Designprinsipper (viktig)
- **Doodle-stil:** blå kulepenn (`#284f9e`), rød kun til fare, papir `#faf8ee`.
  Tegn med `sketch.ts`-funksjonene (line-boil) for levende håndtegnet look.
  Comic Sans-font for tekst. Søt én-øyd blob-helt (ikke endre uten å spørre).
- **"Alltid løsbar hvis du er flink":** patterns er dimensjonert klarbare fra
  bakke-start (intern avstand ≤ hopplengde `J = speed*airtime`), skilt av
  flat-bakke hvilepauser. Behold denne garantien når du legger til hindringer.
- Mekanikker: hopp, dukk, fast-fall (hold ned i lufta), land-på-plattform.

## Status (juni 2026)
Spillbar og polert. 18/18 logikk-tester. Meny + 6 levler + free-mode ferdig.
Tidligere idé (MindBattle, strategispill) ble skrotet før dette.

## Neste steg (planlagt, ikke gjort)
- **Gjenstands-system:** låses opp av levler, booster free-mode. Startsett:
  dobbelhopp, skjold (tåler én bom), myntmagnet, tregere startfart.
- Mynter (trengs før magnet), lyd, flere hindringskombinasjoner.
- Oppdatere `src/sim.ts` for å måle hvor langt man kan komme.

## Notater
- Kommenter og skriv UI på norsk.
- `preview_screenshot`-verktøyet hang i utviklingsøkta; verifiser heller med
  `_test.ts` (node) + `preview_eval`/piksler ved behov.
