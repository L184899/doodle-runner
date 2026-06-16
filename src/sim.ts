// Måle-simulator: hvor langt kommer en sterk auto-spiller før mekanikken stopper den?
// Kjøres med esbuild+node (ikke del av spillet). Overstyrer Math.random for reproduserbarhet.
import { createGame, startRun, update, sizes, GameState, Layout, Obstacle } from './game';

function mulberry32(a: number) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lay: Layout = { W: 1280, H: 720, groundY: 576, charX: 307, s: 1 };
const sz = sizes(lay);
const riseT = sz.jumpV / sz.gravity;
const CAPS = 600; // sekunder maks

interface Res { meters: number; t: number; speed: number; cause: string; }

function nearestKillCause(g: GameState): string {
  const cr = lay.charX + sz.charW / 2, cl = lay.charX - sz.charW / 2;
  const near = g.obstacles.filter((o) => o.x + o.w > cl - 60 && o.x < cr + 80).sort((a, b) => a.x - b.x);
  const killer = near.find((o) => cr > o.x - 6 && cl < o.x + o.w + 6) || near[0];
  if (!killer) return 'ukjent';
  const prev = [...g.obstacles].filter((o) => o.x + o.w <= killer.x).sort((a, b) => b.x - a.x)[0];
  if (prev) {
    const gapT = (killer.x - (prev.x + prev.w)) / g.speed;
    return `${prev.kind}->${killer.kind} (${gapT.toFixed(2)}s)`;
  }
  return `${killer.kind} (alene)`;
}

function runOne(seed: number): Res {
  const orig = Math.random;
  Math.random = mulberry32(seed);
  try {
    const g = createGame(lay);
    startRun(g, lay);
    let cause = 'tidsgrense';
    while (g.phase === 'playing' && g.t < CAPS) {
      const cr = lay.charX + sz.charW / 2, cl = lay.charX - sz.charW / 2;
      const ahead = g.obstacles.filter((o) => o.x + o.w > cl).sort((a, b) => a.x - b.x);
      const next: Obstacle | undefined = ahead[0];
      let jump = false, duck = false;
      if (next) {
        if (next.kind === 'beam') {
          const overlapping = next.x < cr && next.x + next.w > cl;
          if (g.onGround && (overlapping || (next.x - cr) / g.speed < 0.04)) duck = true;
        } else {
          // sentrer apex over hindringens midtpunkt
          const tCenter = (next.x + next.w / 2 - lay.charX) / g.speed;
          if (g.onGround && tCenter <= riseT && tCenter > -0.05) jump = true;
        }
      }
      const wasPlaying = g.phase === 'playing';
      update(g, lay, 1 / 60, { jump, duck });
      if (wasPlaying && g.phase !== 'playing') cause = nearestKillCause(g);
    }
    return { meters: Math.floor(g.dist / (40 * lay.s)), t: +g.t.toFixed(1), speed: Math.round(g.speed), cause };
  } finally {
    Math.random = orig;
  }
}

const N = 600;
const results: Res[] = [];
for (let i = 0; i < N; i++) results.push(runOne(i * 2654435761));

const meters = results.map((r) => r.meters).sort((a, b) => a - b);
const pct = (p: number) => meters[Math.min(meters.length - 1, Math.floor(p * meters.length))];
const avg = Math.round(meters.reduce((a, b) => a + b, 0) / meters.length);
const capped = results.filter((r) => r.cause === 'tidsgrense').length;

const causeCount: Record<string, number> = {};
for (const r of results) {
  if (r.cause === 'tidsgrense') continue;
  const key = r.cause.replace(/\([^)]*\)/, '').trim(); // grupper uten tall
  causeCount[key] = (causeCount[key] || 0) + 1;
}
const topCauses = Object.entries(causeCount).sort((a, b) => b[1] - a[1]).slice(0, 8);

console.log(`\n=== ${N} løp, sterk auto-spiller (brett 720p, fart→${Math.round(sz.speedMax)} px/s) ===`);
console.log(`meter:  min=${meters[0]}  median=${pct(0.5)}  snitt=${avg}  p90=${pct(0.9)}  maks=${meters[meters.length - 1]}`);
console.log(`nådde tidsgrense (${CAPS}s, "uendelig"): ${capped}/${N}`);
console.log(`\nDØDSÅRSAKER (hindring-før → drepende hindring):`);
for (const [c, n] of topCauses) console.log(`  ${String(n).padStart(4)}  ${c}`);
