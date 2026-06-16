import './style.css';
import { createGame, startFree, startLevel, update, GameState, Layout } from './game';
import { render, menuButtons, levelButtons, backButton, Rect } from './render';
import { LEVELS } from './levels';
import { setBoilSeed } from './sketch';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

let lay: Layout = { W: 1, H: 1, groundY: 1, charX: 1, s: 1 };

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const W = window.innerWidth, H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  lay = { W, H, groundY: H * 0.80, charX: W * 0.24, s: Math.max(0.7, Math.min(1.6, H / 720)) };
}
resize();
window.addEventListener('resize', resize);

const game: GameState = createGame(lay);

// --- Input ----------------------------------------------------------------
let pendingJump = false;
let keyDuck = false;
const duckPointers = new Set<number>();

function restart() {
  if (game.mode === 'level') startLevel(game, lay, game.levelIdx);
  else startFree(game, lay);
}
function onContinue() { game.phase = 'levels'; } // tilbake til level-velger
function primary() {
  if (game.phase === 'playing') pendingJump = true;
  else if (game.phase === 'dead') restart();
  else if (game.phase === 'complete') onContinue();
  else if (game.phase === 'menu') game.phase = 'levels';
}

const hit = (r: Rect, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); primary(); }
  else if (['ArrowDown', 'KeyS'].includes(e.code)) { e.preventDefault(); keyDuck = true; }
}, { passive: false });
window.addEventListener('keyup', (e) => {
  if (['ArrowDown', 'KeyS'].includes(e.code)) keyDuck = false;
});

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const x = e.clientX, y = e.clientY;
  if (game.phase === 'playing') {
    if (y > window.innerHeight * 0.6) duckPointers.add(e.pointerId); else pendingJump = true;
  } else if (game.phase === 'menu') {
    const b = menuButtons(lay);
    if (hit(b.levels, x, y)) game.phase = 'levels';
    else if (hit(b.free, x, y)) startFree(game, lay);
  } else if (game.phase === 'levels') {
    const { cells, back } = levelButtons(lay);
    if (hit(back, x, y)) game.phase = 'menu';
    else cells.forEach((r, i) => { if (i < game.unlocked && hit(r, x, y)) startLevel(game, lay, i); });
  } else if (game.phase === 'dead' || game.phase === 'complete') {
    if (hit(backButton(lay), x, y)) game.phase = 'menu';
    else primary(); // ellers: prøv igjen / fortsett
  }
});
const release = (e: PointerEvent) => duckPointers.delete(e.pointerId);
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('pointerleave', release);

// --- Løkke ----------------------------------------------------------------
let last = performance.now();
let boilAcc = 0, boilN = 1;

function frame(now: number) {
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.1) dt = 0.1;

  boilAcc += dt;
  if (boilAcc > 0.11) { boilAcc = 0; setBoilSeed(++boilN); }

  const wasComplete = game.phase === 'complete';
  update(game, lay, dt, { jump: pendingJump, duck: keyDuck || duckPointers.size > 0 });
  pendingJump = false;

  // lås opp neste level ved fullføring
  if (!wasComplete && game.phase === 'complete' && game.mode === 'level') {
    const next = Math.min(LEVELS.length, game.levelIdx + 2);
    if (next > game.unlocked) { game.unlocked = next; try { localStorage.setItem('doodle-unlocked', String(next)); } catch { /* ignore */ } }
  }

  render(ctx, lay, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

(window as unknown as { __g: GameState }).__g = game; // debug-tilgang for testing
