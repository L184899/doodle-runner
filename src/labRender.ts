// Tegner speedrun-lab-scenen: papir, langt flatt brett m/ hull, kamera-følging,
// avstandsmerker og den frie blob-helten. Bruker sketch.ts-primitivene.
import type { Layout } from './game';
import { LabState, LAB_MAP, labGround } from './lab';
import { beginFrame, inkLine, inkPath, inkEllipse, inkFillEllipse } from './sketch';
import { drawPaper } from './render';
import type { Rect } from './render';

const INK = '#284f9e';
const PAPER = '#faf8ee';
const PENCIL = '#9aa6b0';
const GROUND = '#2b3a4a';
const FONT = '"Comic Sans MS","Comic Sans","Chalkboard SE","Bradley Hand",cursive';

function txt(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left', alpha = 1) {
  ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(str, x, y); ctx.globalAlpha = 1;
}

function drawLabGround(ctx: CanvasRenderingContext2D, lay: Layout, st: LabState) {
  const s = lay.s, gy = lay.groundY;
  const x0 = st.camX, x1 = st.camX + lay.W;
  const g0 = LAB_MAP.gapStart * s, g1 = (LAB_MAP.gapStart + LAB_MAP.gapWidth) * s;
  const maxX = LAB_MAP.len * s;

  // synlige bakke-segmenter (verden minus hullet), klippet til brettet
  const segs: [number, number][] = [];
  const addSeg = (a: number, b: number) => { a = Math.max(a, 0); b = Math.min(b, maxX); if (b - a > 1) segs.push([a, b]); };
  addSeg(Math.max(x0 - 40 * s, 0), Math.min(g0, x1 + 40 * s));
  addSeg(Math.max(g1, x0 - 40 * s), Math.min(maxX, x1 + 40 * s));

  for (const [a, b] of segs) {
    inkLine(ctx, a, gy, b, gy, { color: GROUND, width: 2.6 * s, segments: Math.max(2, Math.round((b - a) / (60 * s))), amp: 2 });
    ctx.globalAlpha = 0.8;
    for (let hx = a + 14 * s; hx < b; hx += 30 * s) inkLine(ctx, hx, gy + 3 * s, hx - 8 * s, gy + 13 * s, { color: PENCIL, width: 1 });
    ctx.globalAlpha = 1;
  }
  // taggete kanter på hver side av hullet
  for (const ex of [g0, g1]) {
    if (ex < x0 - 20 * s || ex > x1 + 20 * s) continue;
    inkPath(ctx, [[ex, gy], [ex - 5 * s, gy + 12 * s], [ex + 4 * s, gy + 20 * s], [ex - 3 * s, gy + 30 * s]], { color: GROUND, width: 2 });
  }
  // avstandsmerker hver 500 px (så man ser at man beveger seg)
  ctx.globalAlpha = 0.5;
  const step = 500 * s;
  for (let mx = Math.ceil(x0 / step) * step; mx < x1 && mx <= maxX; mx += step) {
    if (!labGround(mx, s)) continue;
    inkLine(ctx, mx, gy - 10 * s, mx, gy, { color: PENCIL, width: 1.5 });
    txt(ctx, `${Math.round(mx / s / 100)}`, mx, gy - 14 * s, 12 * s, PENCIL, 'center', 0.7);
  }
  ctx.globalAlpha = 1;
}

function drawLabHero(ctx: CanvasRenderingContext2D, lay: Layout, st: LabState) {
  const s = lay.s;
  const standH = 86 * s, charW = 46 * s;
  const feetX = st.x, feetY = lay.groundY - st.y;
  const moving = st.onGround && Math.abs(st.vx) > 30 * s;
  const dashing = st.dashT > 0;
  const swing = Math.sin(st.legPhase * Math.PI * 2);
  const bw = charW;

  ctx.save();
  ctx.translate(feetX, feetY);
  ctx.scale(st.facing, 1);          // speil etter løperetning
  ctx.scale(st.sx, st.sy);

  // bakke-skygge (bare når på bakken)
  if (st.onGround) { ctx.globalAlpha = 0.18; inkFillEllipse(ctx, 0, 2 * s, bw * 0.7, 6 * s, INK); ctx.globalAlpha = 1; }

  const bodyCy = -standH * 0.52, hipY = -standH * 0.18;
  // ben
  if (!st.onGround) {
    const tuck = dashing ? 0.16 : 0.26;
    inkLine(ctx, -bw * 0.16, hipY, -bw * 0.18, hipY + standH * tuck, { color: INK, width: 3.2 });
    inkLine(ctx, bw * 0.16, hipY, bw * 0.20, hipY + standH * tuck, { color: INK, width: 3.2 });
  } else {
    const a = moving ? swing * bw * 0.3 : bw * 0.16;
    inkLine(ctx, -bw * 0.16, hipY, -bw * 0.10 - a, 0, { color: INK, width: 3.2 });
    inkLine(ctx, bw * 0.16, hipY, bw * 0.10 + a, 0, { color: INK, width: 3.2 });
  }
  // kropp
  inkFillEllipse(ctx, 0, bodyCy, bw * 0.56, standH * 0.44, PAPER, 1.6);
  inkEllipse(ctx, 0, bodyCy, bw * 0.56, standH * 0.44, { color: INK, width: 2.8, amp: 1.6 });
  // armer (strukket framover ved dash, ellers svingende)
  const armY = bodyCy + standH * 0.02;
  if (dashing) {
    inkLine(ctx, bw * 0.4, armY, bw * 0.78, armY - standH * 0.06, { color: INK, width: 3 });
    inkLine(ctx, -bw * 0.4, armY, -bw * 0.66, armY + standH * 0.12, { color: INK, width: 3 });
  } else if (!st.onGround) {
    inkLine(ctx, -bw * 0.5, armY, -bw * 0.64, armY - standH * 0.14, { color: INK, width: 3 });
    inkLine(ctx, bw * 0.5, armY, bw * 0.64, armY - standH * 0.14, { color: INK, width: 3 });
  } else {
    inkLine(ctx, -bw * 0.5, armY, -bw * 0.6 + swing * 4 * s, armY + standH * 0.12, { color: INK, width: 3 });
    inkLine(ctx, bw * 0.5, armY, bw * 0.62 - swing * 4 * s, armY + standH * 0.12, { color: INK, width: 3 });
  }
  // øye (peker framover) + munn
  const eyeX = bw * 0.14, eyeY = bodyCy - standH * 0.06, eR = bw * 0.26;
  inkFillEllipse(ctx, eyeX, eyeY, eR, eR, '#fff', 1.2);
  inkEllipse(ctx, eyeX, eyeY, eR, eR, { color: INK, width: 2 });
  const blinking = (st.blink % 3.2) < 0.12;
  if (blinking) inkLine(ctx, eyeX - eR * 0.6, eyeY, eyeX + eR * 0.6, eyeY, { color: INK, width: 2.4 });
  else { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(eyeX + eR * 0.35, eyeY, eR * 0.42, 0, Math.PI * 2); ctx.fill(); }
  const mY = bodyCy + standH * 0.18;
  inkPath(ctx, [[-bw * 0.16, mY - 2 * s], [0, mY + 5 * s], [bw * 0.18, mY - 2 * s]], { color: INK, width: 2 });
  ctx.restore();

  // fartslinjer bak når man dasher / løper fort
  const fast = dashing || Math.abs(st.vx) > 300 * s;
  if (fast) {
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 3; i++) {
      const yy = feetY - standH * (0.3 + i * 0.22);
      const back = -st.facing;
      inkLine(ctx, feetX + back * bw * 0.7, yy, feetX + back * (bw * 1.4 + i * 6 * s), yy, { color: PENCIL, width: 2 });
    }
    ctx.globalAlpha = 1;
  }
}

export function renderLab(ctx: CanvasRenderingContext2D, lay: Layout, st: LabState, back: Rect) {
  const s = lay.s;
  beginFrame();
  drawPaper(ctx, lay);

  ctx.save();
  ctx.translate(-st.camX, 0);   // kamera følger helten
  drawLabGround(ctx, lay, st);
  drawLabHero(ctx, lay, st);
  ctx.restore();

  // HUD (skjerm-rom): kontroller + live fart-avlesning (nyttig for tuning)
  txt(ctx, '← → løp · ↑ hopp · ↓ dash-ned · shift dash · R nullstill', lay.W / 2, lay.H - 18 * s, 16 * s, PENCIL, 'center');
  const spd = Math.round(Math.abs(st.vx) / s);
  txt(ctx, `fart ${spd}`, lay.W - 16 * s, 36 * s, 18 * s, INK, 'right');
  txt(ctx, st.onGround ? 'bakke' : 'luft', lay.W - 16 * s, 58 * s, 14 * s, PENCIL, 'right');

  // tilbake-knapp
  inkPath(ctx, [[back.x, back.y], [back.x + back.w, back.y], [back.x + back.w, back.y + back.h], [back.x, back.y + back.h]], { color: INK, width: 2.8, close: true, passes: 2, amp: 2 });
  txt(ctx, 'meny', back.x + back.w / 2, back.y + back.h / 2 + 15 * 0.35 * s, 15 * s, INK, 'center');
}
