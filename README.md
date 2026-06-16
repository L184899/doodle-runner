# Doodle Runner

En 2D endless runner i håndtegnet notatbok-stil. Helten løper på stedet mens
notatboksiden ruller mot deg — hopp over pigger og hull, dukk under bjelker.
Bommer du, dør du. Distansen er poengsummen, og farten øker hele tiden.

## Spille / utvikle

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # statiske filer i dist/ — kan hostes hvor som helst
```

## Kontroller
- **Hopp:** tapp skjermen (øvre del) · mellomrom / pil opp / W
- **Dukk / fast-fall:** hold nede (nedre del av skjermen) · pil ned / S
  - på bakken = dukk, i lufta = stup raskere ned
- **Start / prøv igjen:** tapp eller mellomrom

Hindringer: pigg og hull (hopp over), bjelke (dukk under **eller** land oppå og løp videre).
Tutorial-hintene ("hopp!", "dukk!") vises bare første gang som en guide.

## Stil og "fete" animasjoner
- **Line-boil:** alle blekkstreker jitres ~9 ganger i sekundet → levende håndtegnet look.
- **Squash & stretch:** strekk i hoppet, klask flat ved landing.
- **Løpesyklus, fartslinjer, støv-doodles**, og en **blekk-eksplosjon + screen shake** ved død.
- Retina-skarp canvas (full device-oppløsning).

## Struktur
- `src/sketch.ts` — håndtegnet tegneverktøy (line-boil, skjelvende streker, skravering).
- `src/game.ts`   — spill-logikk: fysikk, hindringer, kollisjon, partikler. Skrueknapper i `BASE`.
- `src/render.ts` — tegner papir, parallakse, hindringer, helt, HUD.
- `src/main.ts`   — løkke, input (tastatur + touch-soner), boil-takt.

## Skrueknapper
Vanskelighet/følelse justeres i `BASE` øverst i `src/game.ts` (fart, hopphøyde,
gravitasjon, hindringsstørrelser, avstand mellom hindringer).
