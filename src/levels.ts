// Håndlagde levler (IKKE random). Hver level = en oppskrift av pattern-navn som
// legges ut i fast rekkefølge ved en fast fart, til lengden er nådd → mållinje.
// Vanskelighet styres av fart (speedMul), tetthet (restSec) og hvilke patterns.

export interface Level {
  name: string;
  speedMul: number;  // ganger BASE.levelSpeed
  lengthSec: number; // hvor lang banen er (sekunder ved level-fart)
  restSec: number;   // flat hvilepause mellom patterns (mindre = tettere = vanskeligere)
  recipe: string[];  // pattern-navn, sykles i rekkefølge (deterministisk)
}

export const LEVELS: Level[] = [
  { name: '1 · Først skritt', speedMul: 1.00, lengthSec: 20, restSec: 1.15,
    recipe: ['spike', 'gapS', 'spike', 'spike', 'gapS', 'spike'] },
  { name: '2 · Dukk!', speedMul: 1.12, lengthSec: 26, restSec: 1.05,
    recipe: ['spike', 'beam', 'gapS', 'sawHang', 'beam', 'spike'] },
  { name: '3 · Klatretak', speedMul: 1.24, lengthSec: 32, restSec: 0.95,
    recipe: ['block', 'spike', 'beam', 'gapM', 'block', 'sawHang'] },
  { name: '4 · Høyveien', speedMul: 1.36, lengthSec: 40, restSec: 0.88,
    recipe: ['highroad', 'spike', 'spikeBeam', 'gapM', 'beam', 'block'] },
  { name: '5 · Hopp & stup', speedMul: 1.50, lengthSec: 50, restSec: 0.80,
    recipe: ['stones', 'spikeBeam', 'gapM', 'highroad', 'spikes2', 'sawHang'] },
  { name: '6 · Kaos', speedMul: 1.70, lengthSec: 60, restSec: 0.68,
    recipe: ['spikeBeam', 'stones', 'highroad', 'spikes2', 'sawHang', 'gapM', 'block', 'beam'] },
  { name: '7 · Sagbruket', speedMul: 1.85, lengthSec: 66, restSec: 0.60,
    recipe: ['sawGround', 'spikeBeam', 'sawHang', 'stones', 'sawDouble', 'spikes2', 'sawHang', 'highroad', 'gapM', 'sawGround', 'sawHang', 'block'] },
];
