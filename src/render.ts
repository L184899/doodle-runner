// Tegner hele doodle-runner-scenen på canvas.
import {
  GameState, Layout, Obstacle, sizes, meters, levelProgress,
} from './game';
import { LEVELS } from './levels';
import {
  beginFrame, inkLine, inkPath, inkEllipse, inkFill, inkFillEllipse, hatch,
} from './sketch';

const INK = '#284f9e';
const RED = '#d6453f';
const PAPER = '#faf8ee';
const PENCIL = '#9aa6b0';
const FONT = '"Comic Sans MS","Comic Sans","Chalkboard SE","Bradley Hand",cursive';

function text(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left', alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.globalAlpha = 1;
}

export function drawPaper(ctx: CanvasRenderingContext2D, lay: Layout) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, lay.W, lay.H);
  const s = lay.s;
  ctx.strokeStyle = '#bcd3ec'; ctx.lineWidth = 1;
  for (let y = 46 * s; y < lay.H; y += 30 * s) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(lay.W, y); ctx.stroke();
  }
  ctx.strokeStyle = '#e79b9b'; ctx.lineWidth = 1.5 * s;
  const mx = 46 * s;
  ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx, lay.H); ctx.stroke();
  ctx.fillStyle = '#ece9da'; ctx.strokeStyle = '#cbc7b6'; ctx.lineWidth = 1;
  for (let y = 70 * s; y < lay.H; y += 110 * s) {
    ctx.beginPath(); ctx.arc(22 * s, y, 8 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

function drawParallax(ctx: CanvasRenderingContext2D, lay: Layout, g: GameState) {
  const s = lay.s;
  // svevende doodle-skyer (treg parallakse)
  const off = (g.dist * 0.25) % (lay.W + 240 * s);
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 3; i++) {
    const baseX = i * (lay.W * 0.5 + 120 * s);
    let cx = baseX - off; if (cx < -160 * s) cx += (lay.W + 240 * s) * Math.ceil((-160 * s - cx) / (lay.W + 240 * s) + 1);
    const cy = (70 + i * 26) * s;
    inkEllipse(ctx, cx, cy, 42 * s, 18 * s, { color: PENCIL, width: 1.6, amp: 1.4 });
    inkEllipse(ctx, cx + 28 * s, cy + 6 * s, 26 * s, 13 * s, { color: PENCIL, width: 1.6, amp: 1.4 });
  }
  // små stjerner
  ctx.globalAlpha = 0.6;
  for (let i = 0; i < 5; i++) {
    const sx = ((i * 173 * s - g.dist * 0.15) % (lay.W + 60 * s) + lay.W + 60 * s) % (lay.W + 60 * s) - 30 * s;
    const sy = (120 + (i % 3) * 30) * s;
    inkLine(ctx, sx - 5 * s, sy, sx + 5 * s, sy, { color: '#f0c33c', width: 2 });
    inkLine(ctx, sx, sy - 5 * s, sx, sy + 5 * s, { color: '#f0c33c', width: 2 });
  }
  ctx.globalAlpha = 1;
}

function gapIntervals(g: GameState): [number, number][] {
  return g.obstacles.filter((o) => o.kind === 'gap').map((o) => [o.x, o.x + o.w] as [number, number]);
}

function drawGround(ctx: CanvasRenderingContext2D, lay: Layout, g: GameState) {
  const s = lay.s, gy = lay.groundY;
  const gaps = gapIntervals(g).sort((a, b) => a[0] - b[0]);
  let x = 0;
  const segments: [number, number][] = [];
  for (const [g0, g1] of gaps) {
    if (g1 < 0 || g0 > lay.W) continue;
    if (g0 > x) segments.push([x, Math.min(g0, lay.W)]);
    x = Math.max(x, g1);
  }
  if (x < lay.W) segments.push([x, lay.W]);

  for (const [x0, x1] of segments) {
    if (x1 - x0 < 2) continue;
    inkLine(ctx, x0, gy, x1, gy, { color: '#2b3a4a', width: 2.6 * s, segments: Math.max(2, Math.round((x1 - x0) / (60 * s))), amp: 2 });
    ctx.globalAlpha = 0.8;
    for (let hx = x0 + 14 * s; hx < x1; hx += 30 * s) inkLine(ctx, hx, gy + 3 * s, hx - 8 * s, gy + 13 * s, { color: PENCIL, width: 1 });
    ctx.globalAlpha = 1;
  }
  // tagget kant på hver side av hull
  for (const [g0, g1] of gaps) {
    for (const ex of [g0, g1]) {
      if (ex < -10 || ex > lay.W + 10) continue;
      inkPath(ctx, [[ex, gy], [ex - 5 * s, gy + 12 * s], [ex + 4 * s, gy + 20 * s], [ex - 3 * s, gy + 30 * s]], { color: '#2b3a4a', width: 2 });
    }
  }
}

// Spinnende sagblad: røde tenner (fare) + papir-skive med blå rand, nav og eiker.
function drawSaw(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, ang: number) {
  const nT = 9, inner = R * 0.72;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  const pts: [number, number][] = [];
  for (let i = 0; i < nT * 2; i++) {
    const a = (i / (nT * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? R : inner;
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  inkFill(ctx, pts, RED, 1.3);                                  // taggete rød ring
  inkPath(ctx, pts, { color: RED, width: 1.6, close: true, amp: 1 });
  const disc = inner * 0.92;
  inkFillEllipse(ctx, 0, 0, disc, disc, PAPER, 1.4);            // skive
  inkEllipse(ctx, 0, 0, disc, disc, { color: INK, width: 2.6, amp: 1.4 });
  for (let k = 0; k < 3; k++) {                                 // eiker
    const a = (k / 3) * Math.PI * 2;
    inkLine(ctx, 0, 0, Math.cos(a) * disc * 0.78, Math.sin(a) * disc * 0.78, { color: INK, width: 2.4 });
  }
  inkFillEllipse(ctx, 0, 0, R * 0.16, R * 0.16, PAPER, 1);      // nav
  inkEllipse(ctx, 0, 0, R * 0.16, R * 0.16, { color: INK, width: 2.2 });
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, R * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawObstacle(ctx: CanvasRenderingContext2D, lay: Layout, o: Obstacle, g: GameState) {
  const s = lay.s, gy = lay.groundY;
  if (o.kind === 'spike') {
    const cx = o.x + o.w / 2;
    inkPath(ctx, [[o.x, gy], [cx, gy - o.h], [o.x + o.w, gy]], { color: RED, width: 2.8, close: true, passes: 2, amp: 1.6 });
    ctx.globalAlpha = 0.8;
    inkLine(ctx, cx - 6 * s, gy - 6 * s, cx, gy - o.h * 0.5, { color: RED, width: 1.2 });
    inkLine(ctx, cx + 6 * s, gy - 6 * s, cx + 2 * s, gy - o.h * 0.5, { color: RED, width: 1.2 });
    ctx.globalAlpha = 1;
  } else if (o.kind === 'platform') {
    const topY = gy - o.h;               // toppflate
    const rectH = o.solid ? o.h : o.thick; // blokk når helt til bakken
    inkPath(ctx, [[o.x, topY], [o.x + o.w, topY], [o.x + o.w, topY + rectH], [o.x, topY + rectH]], { color: INK, width: 2.8, close: true, passes: 2, amp: 1.4 });
    if (rectH > 8 * s) hatch(ctx, o.x + 3 * s, topY + 3 * s, o.w - 6 * s, rectH - 6 * s, { color: INK, width: 1, gap: 10 * s, alpha: 0.4 });
    if (o.topSpikes) { // pigger oppå → gli under
      const sw = 18 * s;
      for (let sx = o.x + sw * 0.6; sx < o.x + o.w - sw * 0.3; sx += sw) {
        inkPath(ctx, [[sx, topY], [sx + sw * 0.5, topY - 18 * s], [sx + sw, topY]], { color: RED, width: 2.2, close: true });
      }
    }
  } else if (o.kind === 'sawGround') {
    const R = o.w / 2, cx = o.x + R, cy = gy - R;               // hviler på bakken og ruller
    ctx.globalAlpha = 0.4;                                      // fartslinjer bak → ruller mot deg
    for (let i = 0; i < 3; i++) {
      const yy = cy - R * 0.45 + i * R * 0.45;
      inkLine(ctx, cx + R + 7 * s, yy, cx + R + 7 * s + (16 + i * 7) * s, yy, { color: PENCIL, width: 2 });
    }
    ctx.globalAlpha = 1;
    const ang = -(g.dist * 1.12) / Math.max(1, R) + o.x * 0.02; // ekte rulling (matcher rulle-farten)
    drawSaw(ctx, cx, cy, R, ang);
  } else if (o.kind === 'sawHang') {
    const R = o.w / 2, cx = o.x + R;
    const botY = gy - o.h;                                      // dødelig underkant (dukk under)
    const cy = botY - R;
    inkLine(ctx, cx, cy - R, cx, 0, { color: INK, width: 3, amp: 1.2 });   // opphengsarm til toppen
    inkFillEllipse(ctx, cx, cy - R, 4 * s, 4 * s, INK, 0.6);    // feste-knott
    const ang = g.dist / Math.max(1, R) + o.x * 0.02;
    drawSaw(ctx, cx, cy, R, ang);
  }
}

function drawChar(ctx: CanvasRenderingContext2D, lay: Layout, g: GameState) {
  const sz = sizes(lay), s = lay.s;
  const feet = lay.groundY - g.yOff;
  const dead = g.phase === 'dead';
  const curH = (g.ducking ? sz.duckH : sz.standH);
  const bw = sz.charW * (g.ducking ? 1.25 : 1.0);

  ctx.save();
  ctx.translate(lay.charX, feet);
  if (g.falling) ctx.rotate(Math.min(g.fallT * 5, 3.2)); // tumler ned i hullet
  ctx.scale(g.sx, g.sy);

  // bakke-skygge
  ctx.globalAlpha = 0.18;
  inkFillEllipse(ctx, 0, 2 * s, bw * 0.7, 6 * s, INK);
  ctx.globalAlpha = 1;

  const bodyCy = -curH * 0.52;
  const run = g.onGround && !g.ducking && !dead;
  const swing = Math.sin(g.legPhase * Math.PI * 2);

  // ben
  const hipY = -curH * 0.18;
  if (!g.onGround && !dead) {
    if (g.fastFalling) { // dive: ben rett ned
      inkLine(ctx, -bw * 0.15, hipY, -bw * 0.16, hipY + curH * 0.3, { color: INK, width: 3.2 });
      inkLine(ctx, bw * 0.15, hipY, bw * 0.16, hipY + curH * 0.3, { color: INK, width: 3.2 });
    } else {
      inkLine(ctx, -bw * 0.18, hipY, -bw * 0.30, hipY + curH * 0.18, { color: INK, width: 3.2 });
      inkLine(ctx, bw * 0.18, hipY, bw * 0.34, hipY + curH * 0.10, { color: INK, width: 3.2 });
    }
  } else {
    const a = run ? swing * bw * 0.3 : (g.ducking ? bw * 0.35 : bw * 0.18);
    inkLine(ctx, -bw * 0.16, hipY, -bw * 0.10 - a, 0, { color: INK, width: 3.2 });
    inkLine(ctx, bw * 0.16, hipY, bw * 0.10 + a, 0, { color: INK, width: 3.2 });
  }

  // kropp (papirfylt blob med blekk-omriss)
  inkFillEllipse(ctx, 0, bodyCy, bw * 0.56, curH * 0.44, PAPER, 1.6);
  inkEllipse(ctx, 0, bodyCy, bw * 0.56, curH * 0.44, { color: INK, width: 2.8, amp: 1.8, passes: dead ? 2 : 1 });

  // armer
  const armY = bodyCy + curH * 0.02;
  if (!g.onGround && !dead) {
    const up = g.fastFalling ? curH * 0.3 : curH * 0.16; // armer høyere når man stuper
    inkLine(ctx, -bw * 0.5, armY, -bw * 0.66, armY - up, { color: INK, width: 3 });
    inkLine(ctx, bw * 0.5, armY, bw * 0.66, armY - up, { color: INK, width: 3 });
  } else {
    inkLine(ctx, -bw * 0.5, armY, -bw * 0.62 + swing * 4 * s, armY + curH * 0.12, { color: INK, width: 3 });
    inkLine(ctx, bw * 0.5, armY, bw * 0.64 - swing * 4 * s, armY + curH * 0.12, { color: INK, width: 3 });
  }

  // øye (original, søtt uttrykk)
  const eyeX = bw * 0.12, eyeY = bodyCy - curH * 0.06, eR = bw * 0.26;
  inkFillEllipse(ctx, eyeX, eyeY, eR, eR * (g.ducking ? 0.5 : 1), '#fff', 1.2);
  inkEllipse(ctx, eyeX, eyeY, eR, eR * (g.ducking ? 0.5 : 1), { color: INK, width: 2 });
  if (dead) {
    inkLine(ctx, eyeX - eR * 0.5, eyeY - eR * 0.5, eyeX + eR * 0.5, eyeY + eR * 0.5, { color: INK, width: 2.4 });
    inkLine(ctx, eyeX + eR * 0.5, eyeY - eR * 0.5, eyeX - eR * 0.5, eyeY + eR * 0.5, { color: INK, width: 2.4 });
  } else {
    const blinking = (g.blink % 3.2) < 0.12;
    if (blinking) inkLine(ctx, eyeX - eR * 0.6, eyeY, eyeX + eR * 0.6, eyeY, { color: INK, width: 2.4 });
    else { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(eyeX + eR * 0.35, eyeY, eR * 0.42, 0, Math.PI * 2); ctx.fill(); }
  }

  // munn
  const mY = bodyCy + curH * 0.18;
  if (dead) inkPath(ctx, [[-bw * 0.2, mY], [0, mY + 5 * s], [bw * 0.2, mY]], { color: INK, width: 2 });
  else if (g.ducking) inkLine(ctx, -bw * 0.14, mY, bw * 0.18, mY, { color: INK, width: 2 });
  else inkPath(ctx, [[-bw * 0.16, mY - 2 * s], [0, mY + 5 * s], [bw * 0.18, mY - 2 * s]], { color: INK, width: 2 });

  ctx.restore();

  // fart-streker nedover når man stuper (fast-fall)
  if (g.fastFalling) {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 3; i++) {
      const xx = lay.charX + (i - 1) * bw * 0.42;
      inkLine(ctx, xx, feet - curH * 1.35, xx, feet - curH * 0.75 - i * 4 * s, { color: PENCIL, width: 2 });
    }
    ctx.globalAlpha = 1;
  }

  // fartslinjer bak når man løper fort
  if (run && g.speed > sz.speedMax * 0.4) {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 3; i++) {
      const yy = feet - curH * (0.3 + i * 0.22);
      inkLine(ctx, lay.charX - bw * 0.7, yy, lay.charX - bw * 1.4 - i * 6 * s, yy, { color: PENCIL, width: 2 });
    }
    ctx.globalAlpha = 1;
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, lay: Layout, g: GameState) {
  for (const p of g.particles) {
    const a = 1 - p.life / p.max;
    ctx.globalAlpha = Math.max(0, a);
    if (p.kind === 'ink') {
      inkLine(ctx, p.x, p.y, p.x + p.vx * 0.02, p.y + p.vy * 0.02, { color: INK, width: 2.6 });
    } else {
      ctx.fillStyle = PENCIL;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.5 * lay.s * a + 1, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx: CanvasRenderingContext2D, lay: Layout, g: GameState) {
  const s = lay.s;
  text(ctx, `${meters(g, lay)} m`, lay.W - 18 * s, 40 * s, 26 * s, INK, 'right');
  text(ctx, `rekord ${g.best}`, lay.W - 18 * s, 64 * s, 15 * s, PENCIL, 'right');
}

// --- UI-knapp-geometri (delt med main for klikk) --------------------------
export interface Rect { x: number; y: number; w: number; h: number; }

export function menuButtons(lay: Layout): { levels: Rect; free: Rect; lab: Rect } {
  const s = lay.s, cx = lay.W / 2, w = Math.min(280 * s, lay.W * 0.72), h = 56 * s, gap = 16 * s, y0 = lay.H * 0.42;
  return {
    levels: { x: cx - w / 2, y: y0, w, h },
    free: { x: cx - w / 2, y: y0 + (h + gap), w, h },
    lab: { x: cx - w / 2, y: y0 + 2 * (h + gap), w, h },
  };
}

export function levelButtons(lay: Layout): { cells: Rect[]; back: Rect } {
  const s = lay.s, n = LEVELS.length, cols = 3;
  const cell = Math.min(100 * s, (lay.W - 50 * s) / cols - 14 * s), gap = 18 * s;
  const gridW = cols * cell + (cols - 1) * gap;
  const x0 = (lay.W - gridW) / 2, y0 = lay.H * 0.3;
  const cells: Rect[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    cells.push({ x: x0 + c * (cell + gap), y: y0 + r * (cell + gap), w: cell, h: cell });
  }
  return { cells, back: backButton(lay) };
}

export function backButton(lay: Layout): Rect {
  const s = lay.s;
  return { x: 16 * s, y: 16 * s, w: 96 * s, h: 40 * s };
}

function drawBtn(ctx: CanvasRenderingContext2D, lay: Layout, r: Rect, label: string, color: string, size = 22) {
  inkPath(ctx, [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]], { color, width: 2.8, close: true, passes: 2, amp: 2 });
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + size * 0.35 * lay.s, size * lay.s, color, 'center');
}

function drawMiniHero(ctx: CanvasRenderingContext2D, lay: Layout, x: number, y: number, r = 10 * lay.s) {
  inkFillEllipse(ctx, x, y, r * 0.8, r, PAPER, 1);
  inkEllipse(ctx, x, y, r * 0.8, r, { color: INK, width: 1.8 });
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + r * 0.25, y - r * 0.1, r * 0.22, 0, Math.PI * 2); ctx.fill();
}

// kapsel/pille-form for progress-baren
function capsulePoints(x: number, y: number, w: number, h: number): [number, number][] {
  const r = h / 2, cxL = x + r, cxR = x + w - r, cy = y + r, n = 6;
  const pts: [number, number][] = [[cxL, y], [cxR, y]];
  for (let i = 1; i < n; i++) { const a = -Math.PI / 2 + Math.PI * (i / n); pts.push([cxR + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  pts.push([cxR, y + h], [cxL, y + h]);
  for (let i = 1; i < n; i++) { const a = Math.PI / 2 + Math.PI * (i / n); pts.push([cxL + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return pts;
}
function capsuleClip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + r, r, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
}

function drawMenu(ctx: CanvasRenderingContext2D, lay: Layout) {
  const s = lay.s, cx = lay.W / 2;
  text(ctx, 'doodle runner', cx, lay.H * 0.3, 46 * s, INK, 'center');
  inkLine(ctx, cx - 150 * s, lay.H * 0.32, cx + 150 * s, lay.H * 0.32, { color: RED, width: 3, amp: 2.5 });
  const b = menuButtons(lay);
  drawBtn(ctx, lay, b.levels, 'levler', INK);
  drawBtn(ctx, lay, b.free, 'free · rekord', RED);
  drawBtn(ctx, lay, b.lab, 'speedrun-lab', INK);
}

function drawLevelSelect(ctx: CanvasRenderingContext2D, lay: Layout, g: GameState) {
  const s = lay.s, cx = lay.W / 2;
  text(ctx, 'velg level', cx, lay.H * 0.2, 34 * s, INK, 'center');
  const { cells, back } = levelButtons(lay);
  cells.forEach((r, i) => {
    const unlocked = i < g.unlocked;
    const col = unlocked ? INK : PENCIL;
    inkPath(ctx, [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]], { color: col, width: 2.6, close: true, passes: 2, amp: 2 });
    if (unlocked) text(ctx, String(i + 1), r.x + r.w / 2, r.y + r.h / 2 + 12 * s, 34 * s, col, 'center');
    else {
      const lx = r.x + r.w / 2, ly = r.y + r.h / 2;
      inkPath(ctx, [[lx - 11 * s, ly + 2 * s], [lx + 11 * s, ly + 2 * s], [lx + 11 * s, ly + 17 * s], [lx - 11 * s, ly + 17 * s]], { color: PENCIL, width: 2.4, close: true });
      inkPath(ctx, [[lx - 6 * s, ly + 2 * s], [lx - 6 * s, ly - 8 * s], [lx + 6 * s, ly - 8 * s], [lx + 6 * s, ly + 2 * s]], { color: PENCIL, width: 2.4 });
    }
  });
  drawBtn(ctx, lay, back, 'tilbake', INK, 15);
}

function drawProgressBar(ctx: CanvasRenderingContext2D, lay: Layout, g: GameState) {
  const s = lay.s;
  const w = Math.min(220 * s, lay.W * 0.5), h = 22 * s, x = (lay.W - w) / 2, y = 14 * s;
  const p = levelProgress(g);
  // blå skravering-fyll opp til progress (klippet til pillen)
  const fw = w * p;
  if (fw > 3) {
    ctx.save();
    capsuleClip(ctx, x, y, w, h); ctx.clip();
    ctx.beginPath(); ctx.rect(x - 2, y - 2, fw, h + 4); ctx.clip();
    hatch(ctx, x - 2, y, fw + 6, h, { color: '#5b8def', width: 1.8, gap: 7 * s, alpha: 0.95 });
    ctx.restore();
  }
  // pille-omriss + mini-helt som rir på fyll-fronten
  inkPath(ctx, capsulePoints(x, y, w, h), { color: INK, width: 2.6, close: true, passes: 2, amp: 1.3 });
  drawMiniHero(ctx, lay, x + Math.max(h * 0.5, fw), y + h / 2, h * 0.42);
}

function drawDead(ctx: CanvasRenderingContext2D, lay: Layout, g: GameState) {
  const s = lay.s, cx = lay.W / 2;
  if (g.mode === 'level') {
    text(ctx, 'au!', cx, lay.H * 0.38, 44 * s, RED, 'center');
    if (g.deathT > 0.5) text(ctx, 'trykk for å prøve igjen', cx, lay.H * 0.47, 20 * s, PENCIL, 'center');
  } else {
    const m = meters(g, lay);
    text(ctx, m >= g.best && m > 0 ? 'ny rekord!' : 'au!', cx, lay.H * 0.34, 44 * s, RED, 'center');
    text(ctx, `du klarte ${m} m`, cx, lay.H * 0.43, 26 * s, INK, 'center');
    if (g.deathT > 0.6) text(ctx, 'trykk for å prøve igjen', cx, lay.H * 0.52, 20 * s, PENCIL, 'center');
  }
  drawBtn(ctx, lay, backButton(lay), 'meny', INK, 15);
}

function drawComplete(ctx: CanvasRenderingContext2D, lay: Layout, g: GameState) {
  const s = lay.s, cx = lay.W / 2;
  text(ctx, 'level klart!', cx, lay.H * 0.36, 44 * s, INK, 'center');
  inkLine(ctx, cx - 150 * s, lay.H * 0.38, cx + 150 * s, lay.H * 0.38, { color: RED, width: 3, amp: 2.5 });
  const more = g.levelIdx < LEVELS.length - 1;
  text(ctx, more ? 'trykk for å fortsette' : 'alle levler klart!', cx, lay.H * 0.47, 22 * s, RED, 'center');
  drawBtn(ctx, lay, backButton(lay), 'meny', INK, 15);
}

export function render(ctx: CanvasRenderingContext2D, lay: Layout, g: GameState) {
  beginFrame();
  if (g.phase === 'menu') { drawPaper(ctx, lay); drawParallax(ctx, lay, g); drawMenu(ctx, lay); return; }
  if (g.phase === 'levels') { drawPaper(ctx, lay); drawLevelSelect(ctx, lay, g); return; }

  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  drawPaper(ctx, lay);
  drawParallax(ctx, lay, g);
  drawGround(ctx, lay, g);
  for (const o of g.obstacles) drawObstacle(ctx, lay, o, g);
  drawChar(ctx, lay, g);
  drawParticles(ctx, lay, g);
  ctx.restore();

  if (g.mode === 'level') drawProgressBar(ctx, lay, g); else drawHud(ctx, lay, g);
  if (g.phase === 'dead') drawDead(ctx, lay, g);
  else if (g.phase === 'complete') drawComplete(ctx, lay, g);
}
