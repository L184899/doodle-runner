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
- `src/levels.ts` — 7 håndlagde levler (oppskrift av pattern-navn, IKKE random).
- `src/sketch.ts` — håndtegnet tegneverktøy: line-boil (strek-jitter ~9 Hz),
  skjelvende streker, skravering.
- `src/render.ts` — all canvas-tegning + skjermer (meny, level-velger,
  progress-bar, død/fullført) + UI-knapp-geometri (eksportert for klikk).
- `src/main.ts` — løkke, input (tastatur + touch-soner), skjerm-navigasjon,
  localStorage. `window.__g`/`window.__lab` eksponeres for debugging.
- `src/lab.ts` — SPEEDRUN-LAB: fri 2D-plattformer (helten beveger seg, kamera
  følger). Egen fysikk/state, helt adskilt fra runner-en. Skrueknapper i
  `LabTuning` (løpefart, akselerasjon, friksjon, hopphøyde, gravitasjon,
  dash-ned, dash-fart/tid/pause, coyote-time, hopp-buffer). Langt flatt brett
  m/ ett ufarlig hull (`LAB_MAP`); fall i hull = mykt respawn (ingen død).
- `src/labRender.ts` — tegner lab-scenen (papir, brett m/ hull, avstandsmerker,
  fri blob-helt) med kamera-translasjon. Gjenbruker `drawPaper`/sketch.
- `src/labPanel.ts` — HTML-overlay med ekte slidere (dra m/ mus) som endrer
  `LabTuning` live; lagres i localStorage (`doodle-lab-tuning`). Vises kun i
  lab-fasen.
- `src/_test.ts` — node-tester av logikken (ekskludert fra build via tsconfig).
- `src/sim.ts` — UTDATERT måle-simulator (ekskludert; må oppdateres til nytt
  obstacle-system før rigorøs meter-måling).

## Spill-modeller
- Tre moduser: `free` (uendelig, random patterns, rekord i localStorage),
  `level` (7 baner med mållinje, fast fart pr level), og `lab` (speedrun-lab:
  fri 2D-bevegelse, egen fysikk, live tuning-panel — auto-runner-mekanikken
  gjelder IKKE her).
- `phase`: menu → levels (velger) → playing → dead/complete; eller menu → lab.
- Lab-kontroller: ←/→ løp · ↑/Space/W hopp · ↓ dash-ned · Shift horisontal dash
  · R nullstill · Esc/meny-knapp tilbake.
- Hindringstyper (`ObstacleKind`): `spike` (hopp), `gap` (hopp/trinn),
  `platform` (kort bjelke / lang høyvei / blokk(`solid`) / trinn; `topSpikes`
  = pigger oppå: gli under ELLER fly høyt over — dør BARE ved kontakt, dvs.
  `yOff < o.h+18px && yOff+curH > botH` (toveis-sjekk, ikke bare undersiden)),
  `sawGround` (rullende sagblad → hopp over, kollisjon = dø hvis `yOff < o.h`,
  som `spike`), `sawHang` (spinnende sagblad i taket → dukk under, kollisjon =
  dø hvis `yOff + curH > o.h`).
  Begge sager tegnes av samme `drawSaw` i render.ts; spinnet er EKTE rulling
  drevet av `g.dist`. Bakke-sag RULLER fysisk litt mot deg (1.12x fart kun når
  synlig, så banetiming holder), m/ fartslinjer bak. Gammel `hang` (tak m/pigger)
  er FJERNET — sagen overtok dukk-under-rollen.
- `makePattern` deles av free + level. Pattern-navn: spike, spikes2, gapS, gapM,
  beam, block, highroad, roof, stones, spikeBeam, sawGround, sawHang,
  sawDouble (to bakke-sager m/ trygg bakke mellom).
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
Spillbar og polert. 34/34 logikk-tester. Meny + 7 levler + free-mode + speedrun-
lab ferdig. Level 7 «Sagbruket» (raskere/tettere enn 6) med sagblad-hindringer.
Tidligere idé (MindBattle, strategispill) ble skrotet før dette.

NB: auto-løsbarhets-testen dekker bare level 1–3 (test-AI-en kan ikke bruke
`stones`-trinnsteiner, så 4–7 med stones er utelatt — verifiseres for hånd).

## Neste steg (planlagt, ikke gjort)
- **Gjenstands-system:** låses opp av levler, booster free-mode. Startsett:
  dobbelhopp, skjold (tåler én bom), myntmagnet, tregere startfart.
- Mynter (trengs før magnet), lyd, flere hindringskombinasjoner.
- Oppdatere `src/sim.ts` for å måle hvor langt man kan komme.

## Notater
- Kommenter og skriv UI på norsk.
- `preview_screenshot`-verktøyet hang i utviklingsøkta; verifiser heller med
  `_test.ts` (node) + `preview_eval`/piksler ved behov.
