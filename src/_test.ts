// Node-test av spill-logikken (kjøres med esbuild+node, ikke del av spillet).
import { createGame, startFree, startLevel, update, sizes, GameState, Layout, Obstacle } from './game';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('  ok  ', name); }
  else { fail++; console.log('  FAIL', name, extra); }
};

const lay: Layout = { W: 800, H: 720, groundY: 576, charX: 192, s: 1 };

function freshPlaying(): GameState {
  const g = createGame(lay);
  startFree(g, lay);
  g.obstacles = []; g.spawnX = 1e9; // ingen auto-spawn under test
  return g;
}

function step(g: GameState, n: number, input = { jump: false, duck: false }) {
  for (let i = 0; i < n; i++) update(g, lay, 1 / 60, input);
}

const ob = (o: Partial<Obstacle> & { kind: Obstacle['kind'] }): Obstacle =>
  ({ x: 0, w: 40, h: 0, thick: 0, solid: false, seedY: 0, ...o });

// 1) Hopp løfter helten og den lander igjen
let g = freshPlaying();
update(g, lay, 1 / 60, { jump: true, duck: false });
check('hopp: blir luftbåren', !g.onGround && g.yOff >= 0);
step(g, 120);
check('hopp: lander igjen', g.onGround && Math.abs(g.yOff) < 1);

// 2) Pigg dreper hvis du står på bakken
g = freshPlaying();
g.obstacles = [ob({ kind: 'spike', x: lay.charX - 10, w: 40, h: 56 })];
step(g, 3);
check('pigg: død på bakken', g.phase === 'dead');

// 3) Pigg: overlever hvis du hopper over
g = freshPlaying();
g.obstacles = [ob({ kind: 'spike', x: lay.charX + 220, w: 40, h: 56 })];
update(g, lay, 1 / 60, { jump: true, duck: false }); // hopp tidlig
step(g, 30);
check('pigg: overlever hopp', g.phase === 'playing', `phase=${g.phase}`);

// 4) Bjelke (lav plattform) dreper stående, men ikke duckende
g = freshPlaying();
g.obstacles = [ob({ kind: 'platform', x: lay.charX - 10, w: 80, h: 82, thick: 22 })];
step(g, 3, { jump: false, duck: false });
check('bjelke: død stående', g.phase === 'dead');

g = freshPlaying();
g.obstacles = [ob({ kind: 'platform', x: lay.charX - 10, w: 80, h: 82, thick: 22 })];
step(g, 3, { jump: false, duck: true });
check('bjelke: overlever duckende', g.phase === 'playing', `phase=${g.phase}`);

// 4b) Plattform: kan LANDE oppå og overleve
g = freshPlaying();
g.obstacles = [ob({ kind: 'platform', x: lay.charX - 20, w: 120, h: 82, thick: 22 })];
g.onGround = false; g.onBeam = false; g.yOff = 88; g.vy = 80; // synker ned mot toppen (82)
for (let i = 0; i < 10 && !g.onBeam && g.phase === 'playing'; i++) update(g, lay, 1 / 60, { jump: false, duck: false });
check('bjelke: lander oppå (plattform)', g.onBeam && g.phase === 'playing' && Math.abs(g.yOff - 82) < 6, `onBeam=${g.onBeam} yOff=${Math.round(g.yOff)} phase=${g.phase}`);

// 5) HULL: helten detter NED (yOff blir negativ) og dør — ikke død stående
g = freshPlaying();
g.obstacles = [ob({ kind: 'gap', x: lay.charX - 20, w: 160 })];
update(g, lay, 1 / 60, { jump: false, duck: false });
check('hull: fall startet', g.falling === true, `falling=${g.falling}`);
let wentNegative = false;
for (let i = 0; i < 90 && g.phase === 'playing'; i++) {
  update(g, lay, 1 / 60, { jump: false, duck: false });
  if (g.yOff < -5) wentNegative = true;
}
check('hull: helten falt ned (yOff < 0)', wentNegative, `minObserved`);
check('hull: døde av fallet', g.phase === 'dead');

// 6) HULL: overlever hvis du hopper over
g = freshPlaying();
g.obstacles = [ob({ kind: 'gap', x: lay.charX + 120, w: 120 })];
update(g, lay, 1 / 60, { jump: true, duck: false });
step(g, 40);
check('hull: overlever hopp', g.phase === 'playing', `phase=${g.phase}`);

// 8) Blokk (solid) dreper hvis man løper inn i den
g = freshPlaying();
g.obstacles = [ob({ kind: 'platform', x: lay.charX - 10, w: 40, h: 120, thick: 120, solid: true })];
step(g, 3, { jump: false, duck: false });
check('blokk: død ved å løpe inn i siden', g.phase === 'dead');

// 9b) Bakke-sag oppfører seg som pigg: død på bakken, overlever hopp
g = freshPlaying();
g.obstacles = [ob({ kind: 'sawGround', x: lay.charX - 10, w: 72, h: 72 })];
step(g, 3, { jump: false, duck: false });
check('sag(bakke): død på bakken', g.phase === 'dead');

g = freshPlaying();
g.speed = 700; // sagene dukker først opp ved høyere fart (free m≥120 / level)
g.obstacles = [ob({ kind: 'sawGround', x: lay.charX + 250, w: 72, h: 72 })];
update(g, lay, 1 / 60, { jump: true, duck: false });
step(g, 40);
check('sag(bakke): overlever hopp', g.phase === 'playing', `phase=${g.phase}`);

// 9c) Hengende sag oppfører seg som hang: død stående, overlever duckende
g = freshPlaying();
g.obstacles = [ob({ kind: 'sawHang', x: lay.charX - 10, w: 72, h: 60 })];
step(g, 3, { jump: false, duck: false });
check('sag(heng): død stående', g.phase === 'dead');
g = freshPlaying();
g.obstacles = [ob({ kind: 'sawHang', x: lay.charX - 10, w: 72, h: 60 })];
step(g, 3, { jump: false, duck: true });
check('sag(heng): overlever duckende', g.phase === 'playing', `phase=${g.phase}`);

// 9d) Roof (plattform m/ pigger oppå): gli under duckende, dø stående, trygt høyt over
g = freshPlaying();
g.obstacles = [ob({ kind: 'platform', x: lay.charX - 10, w: 140, h: 82, thick: 22, topSpikes: true })];
step(g, 3, { jump: false, duck: true });
check('roof: gli under duckende', g.phase === 'playing', `phase=${g.phase}`);
g = freshPlaying();
g.obstacles = [ob({ kind: 'platform', x: lay.charX - 10, w: 140, h: 82, thick: 22, topSpikes: true })];
step(g, 3, { jump: false, duck: false });
check('roof: død stående', g.phase === 'dead');
g = freshPlaying();
g.onGround = false; g.yOff = 200; // høyt over taket (pigg-topp ~100) → trygt
g.obstacles = [ob({ kind: 'platform', x: lay.charX - 10, w: 140, h: 82, thick: 22, topSpikes: true })];
update(g, lay, 1 / 60, { jump: false, duck: false });
check('roof: trygt når man flyr høyt over', g.phase === 'playing', `phase=${g.phase} yOff=${Math.round(g.yOff)}`);

// 9e) Bakke-sag ruller litt fortere mot deg enn verden (når synlig)
g = freshPlaying(); g.speed = 600;
const _sg = ob({ kind: 'sawGround', x: 400, w: 72, h: 72 });
const _sp = ob({ kind: 'spike', x: 400, w: 42, h: 56 });
g.obstacles = [_sg, _sp];
step(g, 10);
check('sag(bakke): ruller fortere mot deg', _sg.x < _sp.x - 1, `sawX=${Math.round(_sg.x)} spikeX=${Math.round(_sp.x)}`);

// 7) Fast-fall: hold ned i lufta → lander raskere
function framesToLand(downHeld: boolean): number {
  const gg = freshPlaying();
  update(gg, lay, 1 / 60, { jump: true, duck: false }); // hopp
  let f = 0;
  while (!gg.onGround && f < 600) { update(gg, lay, 1 / 60, { jump: false, duck: downHeld }); f++; }
  return f;
}
const normalF = framesToLand(false);
const fastF = framesToLand(true);
check('fast-fall: lander raskere når man holder ned', fastF < normalF * 0.85, `normal=${normalF} fast=${fastF}`);

// 10) Levler 1–3 er løsbare og fullføres (hopp/dukk-spiller når mål uten å dø)
function solveLevel(idx: number): { phase: string; frames: number } {
  const g2 = createGame(lay); startLevel(g2, lay, idx);
  const sz = sizes(lay), riseT = sz.jumpV / sz.gravity, cw = sz.charW, cx = lay.charX;
  let frames = 0;
  while (g2.phase === 'playing' && frames < 60 * 90) {
    const cl = cx - cw / 2, cr = cx + cw / 2;
    const ahead = g2.obstacles
      .filter((o) => o.x + o.w > cl && !(o.kind === 'platform' && !o.solid && !o.topSpikes && o.h >= 120 * lay.s))
      .sort((a, b) => a.x - b.x);
    const next = ahead[0];
    let jump = false, duck = false;
    if (next) {
      const k = next.kind;
      if (k === 'spike' || k === 'gap' || k === 'sawGround' || (k === 'platform' && next.solid)) {
        const tC = (next.x + next.w / 2 - cx) / g2.speed;
        if (g2.onGround && tC <= riseT && tC > -0.05) jump = true;
      } else if (k === 'sawHang' || (k === 'platform' && !next.solid)) {
        if (g2.onGround && next.x < cr + 8 && next.x + next.w > cl - 8) duck = true;
      }
    }
    update(g2, lay, 1 / 60, { jump, duck });
    frames++;
  }
  return { phase: g2.phase, frames };
}
for (const idx of [0, 1, 2]) {
  const r = solveLevel(idx);
  check(`level ${idx + 1} løsbar (når mål uten å dø)`, r.phase === 'complete', `phase=${r.phase}`);
}

// --- Speedrun-lab (fri 2D-bevegelse) -------------------------------------
import { createLab, updateLab, resetLab, LAB_DEFAULTS, LAB_MAP, LabState, LabInput } from './lab';
const T = LAB_DEFAULTS;
const noIn: LabInput = { left: false, right: false, down: false, jumpPressed: false, dashPressed: false };
const lstep = (st: LabState, n: number, inp: LabInput = noIn) => { for (let i = 0; i < n; i++) updateLab(st, lay, 1 / 60, inp, T); };

let ls = createLab(lay);
check('lab: starter på bakken ved startX', ls.onGround && Math.abs(ls.x - LAB_MAP.startX) < 1);

const xStart = ls.x;
lstep(ls, 30, { ...noIn, right: true });
check('lab: løper mot høyre', ls.x > xStart + 50 && ls.vx > 0, `x=${Math.round(ls.x)} vx=${Math.round(ls.vx)}`);
lstep(ls, 150, noIn);
check('lab: friksjon stopper helten', Math.abs(ls.vx) < 1, `vx=${ls.vx.toFixed(2)}`);

ls = createLab(lay);
updateLab(ls, lay, 1 / 60, { ...noIn, jumpPressed: true }, T);
check('lab: hopp gjør luftbåren', !ls.onGround && ls.vy > 0);
lstep(ls, 240, noIn);
check('lab: lander igjen', ls.onGround && Math.abs(ls.y) < 1, `y=${ls.y.toFixed(2)}`);

ls = createLab(lay); ls.x = (LAB_MAP.gapStart + LAB_MAP.gapWidth / 2) * lay.s; ls.onGround = false;
let fell = false;
for (let i = 0; i < 240 && Math.abs(ls.x - LAB_MAP.startX) > 1; i++) { updateLab(ls, lay, 1 / 60, noIn, T); if (ls.y < -10) fell = true; }
check('lab: faller ned i hullet', fell);
check('lab: respawner ved start (ingen død)', Math.abs(ls.x - LAB_MAP.startX) < 1 && ls.onGround, `x=${Math.round(ls.x)}`);

ls = createLab(lay); ls.facing = 1;
updateLab(ls, lay, 1 / 60, { ...noIn, dashPressed: true }, T);
check('lab: dash gir horisontal burst', ls.vx >= T.dashSpeed - 1, `vx=${Math.round(ls.vx)}`);

ls = createLab(lay); ls.onGround = false; ls.coyoteT = T.coyote; // nettopp forlatt kanten
updateLab(ls, lay, 1 / 60, { ...noIn, jumpPressed: true }, T);
check('lab: coyote-time lar deg hoppe like etter kanten', ls.vy > 0, `vy=${Math.round(ls.vy)}`);

ls = createLab(lay); ls.x = 999 * lay.s; resetLab(ls, lay);
check('lab: resetLab setter helten tilbake til start', Math.abs(ls.x - LAB_MAP.startX) < 1 && ls.vx === 0);

console.log(`\n${pass} ok, ${fail} fail`);
if (fail) (globalThis as { process?: { exitCode: number } }).process!.exitCode = 1;
