// Spill-logikk for doodle-runner. Tegning ligger i render.ts.
// To moduser: 'free' (uendelig, random patterns, rekord) og 'level' (håndlagde
// baner med mållinje). Patterns er løsbare ved konstruksjon.
import { LEVELS } from './levels';

export type Phase = 'menu' | 'levels' | 'playing' | 'dead' | 'complete' | 'lab';
export type Mode = 'free' | 'level';
export type ObstacleKind = 'spike' | 'gap' | 'platform' | 'sawGround' | 'sawHang';

export interface Obstacle {
  kind: ObstacleKind;
  x: number; w: number;
  h: number;      // spike/hang: høyde · platform: høyde til TOPPflate over bakken
  thick: number;  // platform-tykkelse
  solid: boolean; // platform hviler på bakken (blokk)
  topSpikes?: boolean; // pigger oppå (lønner seg å gli under)
  seedY: number;
}

export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; kind: 'dust' | 'ink'; }
export interface Layout { W: number; H: number; groundY: number; charX: number; s: number; }
export interface Input { jump: boolean; duck: boolean; }

export interface GameState {
  phase: Phase; mode: Mode; levelIdx: number; finishX: number; unlocked: number;
  t: number; dist: number; speed: number;
  yOff: number; vy: number; onGround: boolean;
  ducking: boolean; falling: boolean; fallT: number; onBeam: boolean; fastFalling: boolean;
  sx: number; sy: number; legPhase: number; blink: number;
  obstacles: Obstacle[]; particles: Particle[];
  spawnX: number; shake: number; deathT: number; best: number;
}

const BASE = {
  charW: 46, standH: 86, duckH: 46, beamClear: 60, beamThick: 22,
  spikeH: 56, spikeW: 42, sawR: 36,
  gravity: 3000, jumpV: 1180, speed0: 340, accel: 14, speedMax: 1300,
  levelSpeed: 430, fastFallExtra: 2.2, pxPerMeter: 40,
};

export function sizes(lay: Layout) {
  const s = lay.s;
  const gravity = BASE.gravity * s, jumpV = BASE.jumpV * s;
  return {
    charW: BASE.charW * s, standH: BASE.standH * s, duckH: BASE.duckH * s,
    beamClear: BASE.beamClear * s, beamThick: BASE.beamThick * s,
    spikeH: BASE.spikeH * s, spikeW: BASE.spikeW * s, sawR: BASE.sawR * s,
    gravity, jumpV, speedMax: BASE.speedMax * s,
    airtime: (2 * jumpV) / gravity, apexH: (jumpV * jumpV) / (2 * gravity),
  };
}

type Sz = ReturnType<typeof sizes>;

// Bygg én pattern (deterministisk geometri). startX = venstre kant.
function makePattern(name: string, startX: number, sz: Sz, J: number, P: number, s: number): { o: Obstacle[]; len: number } {
  const o: Obstacle[] = [];
  const add = (kind: ObstacleKind, dx: number, w: number, h = 0, thick = 0, solid = false, topSpikes = false) =>
    o.push({ kind, x: startX + dx, w, h, thick, solid, topSpikes, seedY: 0 });
  let len = sz.spikeW;
  switch (name) {
    case 'spike': add('spike', 0, sz.spikeW, sz.spikeH); len = sz.spikeW; break;
    case 'spikes2': { const d = sz.spikeW * 1.5; add('spike', 0, sz.spikeW, sz.spikeH); add('spike', d, sz.spikeW, sz.spikeH); len = d + sz.spikeW; break; }
    case 'gapS': { const w = 0.34 * J; add('gap', 0, w); len = w; break; }
    case 'gapM': { const w = 0.46 * J; add('gap', 0, w); len = w; break; }
    case 'beam': { const w = sz.spikeW * 2; add('platform', 0, w, sz.beamClear + sz.beamThick, sz.beamThick, false); len = w; break; }
    case 'block': { const h = Math.max(sz.standH + 12 * s, 0.6 * P); add('platform', 0, sz.spikeW, h, h, true); len = sz.spikeW; break; }
    case 'highroad': {
      const w = Math.max(J * 1.0, sz.spikeW * 5);
      const h = Math.min(0.55 * P, Math.max(sz.standH + sz.beamThick + 14 * s, 150 * s));
      add('platform', 0, w, h, sz.beamThick, false);          // høyvei
      add('spike', w * 0.3, sz.spikeW, sz.spikeH);              // pigger på bakken (under)
      add('spike', w * 0.62, sz.spikeW, sz.spikeH);
      len = w; break;
    }
    case 'roof': { // lang plattform med pigger OPPÅ → lønner seg å gli under
      const w = Math.max(J * 0.9, sz.spikeW * 4);
      const h = sz.beamClear + sz.beamThick; // lav (gli under)
      add('platform', 0, w, h, sz.beamThick, false, true);
      len = w; break;
    }
    case 'stones': {
      const sub = 0.34 * J, stoneW = sz.spikeW * 1.4, top = 0.16 * P, th = 12 * s;
      const gapW = sub * 3 + stoneW * 2;
      add('gap', 0, gapW);
      add('platform', sub, stoneW, top, th, false);
      add('platform', sub * 2 + stoneW, stoneW, top, th, false);
      len = gapW; break;
    }
    case 'spikeBeam': {
      add('spike', 0, sz.spikeW, sz.spikeH);
      const d = Math.max(J * 0.78, sz.spikeW * 3);
      add('platform', d, sz.spikeW * 2, sz.beamClear + sz.beamThick, sz.beamThick, false);
      len = d + sz.spikeW * 2; break;
    }
    case 'sawGround': { const w = sz.sawR * 2; add('sawGround', 0, w, w); len = w; break; } // rullende sag → hopp over
    case 'sawHang': { add('sawHang', 0, sz.sawR * 2, sz.beamClear); len = sz.sawR * 2; break; } // spinnende sag i taket → dukk under
    case 'sawDouble': { // to saver med trygg bakke mellom → to (eller ett langt) hopp
      const d = sz.sawR * 2, gap = 0.24 * J;
      add('sawGround', 0, d, d);
      add('sawGround', d + gap, d, d);
      len = d + gap + d; break;
    }
  }
  return { o, len };
}

export function createGame(lay: Layout): GameState {
  let best = 0, unlocked = 1;
  try { best = Number(localStorage.getItem('doodle-best') || 0); } catch { best = 0; }
  try { unlocked = Math.max(1, Number(localStorage.getItem('doodle-unlocked') || 1)); } catch { unlocked = 1; }
  return {
    phase: 'menu', mode: 'free', levelIdx: 0, finishX: 0, unlocked,
    t: 0, dist: 0, speed: BASE.speed0 * lay.s,
    yOff: 0, vy: 0, onGround: true, ducking: false, falling: false, fallT: 0, onBeam: false, fastFalling: false,
    sx: 1, sy: 1, legPhase: 0, blink: 0,
    obstacles: [], particles: [], spawnX: lay.W + 60 * lay.s, shake: 0, deathT: 0, best,
  };
}

function resetRun(g: GameState) {
  g.t = 0; g.dist = 0;
  g.yOff = 0; g.vy = 0; g.onGround = true; g.ducking = false; g.falling = false; g.fallT = 0; g.onBeam = false; g.fastFalling = false;
  g.sx = 1; g.sy = 1; g.legPhase = 0; g.particles = []; g.shake = 0; g.deathT = 0;
}

export function startFree(g: GameState, lay: Layout) {
  g.phase = 'playing'; g.mode = 'free';
  resetRun(g);
  g.speed = BASE.speed0 * lay.s;
  g.obstacles = []; g.spawnX = lay.W + 60 * lay.s;
}

export function startLevel(g: GameState, lay: Layout, idx: number) {
  g.phase = 'playing'; g.mode = 'level'; g.levelIdx = idx;
  resetRun(g);
  const lv = LEVELS[idx];
  const sz = sizes(lay), s = lay.s;
  const speed = BASE.levelSpeed * s * lv.speedMul;
  const J = speed * sz.airtime, P = sz.apexH;
  const obs: Obstacle[] = [];
  let cursor = lay.W;
  const targetLen = lv.lengthSec * speed;
  let ri = 0;
  while (cursor - lay.W < targetLen) {
    const name = lv.recipe[ri % lv.recipe.length]; ri++;
    const { o, len } = makePattern(name, cursor, sz, J, P, s);
    obs.push(...o);
    cursor += len + lv.restSec * speed;
  }
  g.obstacles = obs;
  g.speed = speed;
  g.finishX = cursor + 0.8 * speed - lay.charX; // mål etter siste pattern + outro
}

export function meters(g: GameState, lay: Layout): number {
  return Math.floor(g.dist / (BASE.pxPerMeter * lay.s));
}

/** Andel av level fullført (0..1). */
export function levelProgress(g: GameState): number {
  return g.finishX > 0 ? Math.max(0, Math.min(1, g.dist / g.finishX)) : 0;
}

function addParticles(g: GameState, x: number, y: number, n: number, kind: 'dust' | 'ink', s: number) {
  for (let i = 0; i < n; i++) {
    const a = kind === 'ink' ? Math.random() * Math.PI * 2 : -Math.PI * (0.2 + Math.random() * 0.6);
    const sp = (kind === 'ink' ? 120 + Math.random() * 260 : 40 + Math.random() * 90) * s;
    g.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 0.4 + Math.random() * 0.5, kind });
  }
}

function die(g: GameState, lay: Layout) {
  if (g.phase !== 'playing') return;
  g.phase = 'dead'; g.deathT = 0; g.shake = 16 * lay.s; g.falling = false;
  addParticles(g, lay.charX, lay.groundY - g.yOff - sizes(lay).standH * 0.5, 26, 'ink', lay.s);
  if (g.mode === 'free') {
    const m = meters(g, lay);
    if (m > g.best) { g.best = m; try { localStorage.setItem('doodle-best', String(m)); } catch { /* node */ } }
  }
}

function emitFree(g: GameState, lay: Layout, startX: number): number {
  const sz = sizes(lay);
  const J = g.speed * sz.airtime, P = sz.apexH;
  const m = meters(g, lay);
  const pool = ['spike', 'gapS', 'beam', 'block', 'roof'];
  if (m >= 120) pool.push('spikes2', 'gapM', 'highroad', 'sawGround', 'sawHang');
  if (m >= 320) pool.push('stones', 'spikeBeam', 'sawDouble');
  const name = g.obstacles.length === 0 ? 'spike' : pool[Math.floor(Math.random() * pool.length)];
  const { o, len } = makePattern(name, startX, sz, J, P, lay.s);
  g.obstacles.push(...o);
  return startX + len;
}

export function update(g: GameState, lay: Layout, dtRaw: number, input: Input) {
  const dt = Math.min(dtRaw, 1 / 30);
  const sz = sizes(lay);

  for (const p of g.particles) {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'ink') p.vy += 900 * lay.s * dt;
  }
  g.particles = g.particles.filter((p) => p.life < p.max);
  if (g.shake > 0) g.shake = Math.max(0, g.shake - 60 * lay.s * dt);

  if (g.phase !== 'playing') { g.deathT += dt; g.blink += dt; return; }

  if (g.falling) {
    g.vy += sz.gravity * dt; g.yOff -= g.vy * dt; g.fallT += dt;
    if (g.yOff < -lay.H * 0.5 || g.fallT > 0.9) die(g, lay);
    return;
  }

  g.t += dt;
  if (g.mode === 'free') g.speed = Math.min(sz.speedMax, g.speed + BASE.accel * lay.s * dt);
  g.dist += g.speed * dt;
  g.legPhase += dt * (g.speed / (60 * lay.s));
  g.blink += dt;

  if (input.jump && g.onGround) {
    g.vy = -sz.jumpV; g.onGround = false; g.onBeam = false; g.ducking = false;
    g.sx = 0.78; g.sy = 1.28;
    addParticles(g, lay.charX, lay.groundY - g.yOff, 6, 'dust', lay.s);
  }
  g.ducking = g.onGround && input.duck;
  g.fastFalling = !g.onGround && input.duck;

  // bakke-sager ruller litt fortere mot deg (kun når synlig → banetiming forblir rettferdig)
  for (const o of g.obstacles) o.x -= g.speed * (o.kind === 'sawGround' && o.x < lay.W ? 1.12 : 1) * dt;
  g.obstacles = g.obstacles.filter((o) => o.x + o.w > -60 * lay.s);
  if (g.mode === 'free') {
    g.spawnX -= g.speed * dt;
    let guard = 0;
    while (g.spawnX < lay.W + 80 * lay.s && guard++ < 12) {
      const end = emitFree(g, lay, g.spawnX);
      const J = g.speed * sz.airtime;
      const diff = Math.min(1, meters(g, lay) / 700);
      g.spawnX = end + J * (0.8 - 0.35 * diff) + 30 * lay.s;
    }
  }

  const cl = lay.charX - sz.charW / 2, cr = lay.charX + sz.charW / 2;
  const overlapX = (o: Obstacle) => cr > o.x + 4 * lay.s && cl < o.x + o.w - 4 * lay.s;
  const platforms = g.obstacles.filter((o) => o.kind === 'platform' && overlapX(o));

  const prevYOff = g.yOff;
  if (!g.onGround) {
    const grav = sz.gravity * (g.fastFalling ? 1 + BASE.fastFallExtra : 1);
    g.vy += grav * dt; g.yOff -= g.vy * dt;
    const hard = g.fastFalling;
    let landed = false;
    if (g.vy > 0) {
      for (const o of platforms) {
        if (o.topSpikes) continue; // kan ikke lande på pigger
        if (prevYOff >= o.h - 1 && g.yOff <= o.h) {
          g.yOff = o.h; g.vy = 0; g.onGround = true; g.onBeam = true;
          g.sx = hard ? 1.4 : 1.25; g.sy = hard ? 0.62 : 0.78;
          addParticles(g, lay.charX, lay.groundY - g.yOff, hard ? 10 : 5, 'dust', lay.s);
          if (hard) g.shake = Math.max(g.shake, 7 * lay.s);
          landed = true; break;
        }
      }
    }
    if (!landed && g.yOff <= 0) {
      g.yOff = 0; g.vy = 0; g.onGround = true; g.onBeam = false;
      g.sx = hard ? 1.5 : 1.3; g.sy = hard ? 0.58 : 0.72;
      addParticles(g, lay.charX, lay.groundY, hard ? 14 : 8, 'dust', lay.s);
      if (hard) g.shake = Math.max(g.shake, 8 * lay.s);
    }
  } else if (g.onBeam) {
    const support = platforms.some((o) => !o.topSpikes && Math.abs(o.h - g.yOff) < 2 * lay.s);
    if (!support) { g.onGround = false; g.onBeam = false; }
  }
  g.sx += (1 - g.sx) * Math.min(1, dt * 12);
  g.sy += (1 - g.sy) * Math.min(1, dt * 12);

  const curH = g.ducking ? sz.duckH : sz.standH;
  for (const o of g.obstacles) {
    if (!overlapX(o)) continue;
    if (o.kind === 'spike' || o.kind === 'sawGround') {
      if (g.yOff < o.h) { die(g, lay); break; }
    } else if (o.kind === 'sawHang') {
      if (g.yOff + curH > o.h) { die(g, lay); break; }
    } else if (o.kind === 'platform') {
      const botH = o.h - o.thick;
      if (g.onBeam && !o.topSpikes && Math.abs(o.h - g.yOff) < 2 * lay.s) continue; // står oppå
      if (o.solid) { if (g.yOff < o.h - 1) { die(g, lay); break; } }
      else if (o.topSpikes) { // gli under ELLER fly høyt over; dø bare ved kontakt (tak under / pigger oppå)
        const spikeTop = o.h + 18 * lay.s; // piggenes topp = trygt hvis føttene er over
        if (g.yOff < spikeTop && g.yOff + curH > botH) { die(g, lay); break; }
      }
      else { if (g.yOff < o.h - 1 && g.yOff + curH > botH) { die(g, lay); break; } }
    } else { // gap
      if (g.yOff <= 1 * lay.s) { g.falling = true; g.onGround = false; g.onBeam = false; g.vy = 90 * lay.s; g.fallT = 0; break; }
    }
  }

  if (g.mode === 'level' && g.phase === 'playing' && g.dist >= g.finishX) {
    g.phase = 'complete'; g.deathT = 0;
  }
}
