// Håndtegnet "blekk"-tegning med line-boil.
//
// Line-boil: strekene jitres litt, og jitteret oppdateres bare et par ganger i
// sekundet (ikke hver frame) — det er det som gjør at alt ser LEVENDE håndtegnet
// ut i stedet for stille. Hver tegnekall får en stabil id pr frame, kombinert med
// en "boil-seed" som bumpes med jevne mellomrom.

let boilSeed = 1;
let callId = 0;

/** Kalles når boil-bildet skal endre seg (typisk ~8 ganger i sekundet). */
export function setBoilSeed(s: number) { boilSeed = s | 0; }
/** Kalles helt i starten av hver render-frame. */
export function beginFrame() { callId = 0; }

function mulberry32(a: number) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Frisk, deterministisk tilfeldighetsstrøm for ett tegnekall i denne boil-fasen. */
function frng() {
  const seed = (boilSeed * 374761393 + (callId++) * 668265263) | 0;
  return mulberry32(seed ^ 0x9e3779b9);
}

export interface InkOpts {
  color?: string; width?: number; amp?: number; segments?: number; passes?: number; alpha?: number;
}

function applyStroke(ctx: CanvasRenderingContext2D, o: InkOpts) {
  ctx.strokeStyle = o.color ?? '#284f9e';
  ctx.lineWidth = o.width ?? 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = o.alpha ?? 1;
}

/** Skjelven linje fra (x1,y1) til (x2,y2). */
export function inkLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, o: InkOpts = {}) {
  applyStroke(ctx, o);
  const amp = o.amp ?? 1.8;
  const segs = Math.max(2, o.segments ?? 2);
  const passes = o.passes ?? 1;
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  for (let p = 0; p < passes; p++) {
    const r = frng();
    ctx.beginPath();
    ctx.moveTo(x1 + (r() - 0.5) * amp, y1 + (r() - 0.5) * amp);
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const j = (r() - 0.5) * amp * 2;
      ctx.lineTo(x1 + dx * t + nx * j, y1 + dy * t + ny * j);
    }
    ctx.lineTo(x2 + (r() - 0.5) * amp, y2 + (r() - 0.5) * amp);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Skjelven, lukket eller åpen bane gjennom punkter (glattet). */
export function inkPath(ctx: CanvasRenderingContext2D, pts: [number, number][], o: InkOpts & { close?: boolean } = {}) {
  applyStroke(ctx, o);
  const amp = o.amp ?? 1.8;
  const passes = o.passes ?? 1;
  for (let p = 0; p < passes; p++) {
    const r = frng();
    const jp = pts.map(([x, y]) => [x + (r() - 0.5) * amp * 2, y + (r() - 0.5) * amp * 2] as [number, number]);
    ctx.beginPath();
    ctx.moveTo(jp[0][0], jp[0][1]);
    for (let i = 0; i < jp.length - 1; i++) {
      const [x0, y0] = jp[i];
      const [x1, y1] = jp[i + 1];
      ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
    }
    const last = jp[jp.length - 1];
    if (o.close) {
      ctx.quadraticCurveTo(last[0], last[1], (last[0] + jp[0][0]) / 2, (last[1] + jp[0][1]) / 2);
      ctx.quadraticCurveTo(jp[0][0], jp[0][1], jp[0][0], jp[0][1]);
    } else {
      ctx.lineTo(last[0], last[1]);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Skjelven sirkel/ellipse. */
export function inkEllipse(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, o: InkOpts = {}) {
  const n = 14;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  inkPath(ctx, pts, { ...o, close: true });
}

/** Fyll en skjelven, lukket bane (for "fargelagt" blekk). */
export function inkFill(ctx: CanvasRenderingContext2D, pts: [number, number][], color: string, amp = 1.6) {
  const r = frng();
  const jp = pts.map(([x, y]) => [x + (r() - 0.5) * amp, y + (r() - 0.5) * amp] as [number, number]);
  ctx.beginPath();
  ctx.moveTo(jp[0][0], jp[0][1]);
  for (let i = 0; i < jp.length - 1; i++) {
    const [x0, y0] = jp[i];
    const [x1, y1] = jp[i + 1];
    ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
  }
  const last = jp[jp.length - 1];
  ctx.quadraticCurveTo(last[0], last[1], jp[0][0], jp[0][1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** Fyll en skjelven ellipse. */
export function inkFillEllipse(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string, amp = 1.4) {
  const n = 14;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  inkFill(ctx, pts, color, amp);
}

/** Skravering (hatching) innenfor et rektangel — for skygge. */
export function hatch(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, o: InkOpts & { gap?: number } = {}) {
  const gap = o.gap ?? 7;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let d = -h; d < w; d += gap) inkLine(ctx, x + d, y + h, x + d + h, y, { ...o, amp: o.amp ?? 1 });
  ctx.restore();
}
