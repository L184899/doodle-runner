// Speedrun-lab: fri 2D-plattformer (helten beveger seg, kamera følger).
// Helt adskilt fra runner-logikken i game.ts. Alle skrueknapper i LabTuning
// justeres live fra HTML-panelet (labPanel.ts).
import type { Layout } from './game';

export interface LabTuning {
  runSpeed: number;     // maks horisontal fart (px/s ved s=1)
  accel: number;        // hvor raskt man når maks fart (px/s²)
  friction: number;     // nedbremsing uten input (px/s²)
  jumpV: number;        // hopp-hastighet (px/s)
  gravity: number;      // tyngdekraft (px/s²)
  fastFall: number;     // dash-ned: ekstra gravitasjon (multiplikator)
  dashSpeed: number;    // horisontal dash-fart (px/s)
  dashTime: number;     // dash-varighet (s)
  dashCooldown: number; // dash-nedkjøling (s)
  coyote: number;       // coyote-time: hoppe like etter kant (s)
  jumpBuffer: number;   // bufre hopp-trykk like før landing (s)
}

export const LAB_DEFAULTS: LabTuning = {
  runSpeed: 430, accel: 2800, friction: 2400,
  jumpV: 1180, gravity: 3000, fastFall: 2.2,
  dashSpeed: 1150, dashTime: 0.16, dashCooldown: 0.45,
  coyote: 0.09, jumpBuffer: 0.10,
};

// Brett-geometri (px ved s=1). Flatt, ett hull et stykke utpå, ufarlig ellers.
export const LAB_MAP = { len: 8000, startX: 240, gapStart: 3200, gapWidth: 260, fallReset: 700 };

export interface LabInput {
  left: boolean; right: boolean; down: boolean;
  jumpPressed: boolean;  // edge: true bare i frame'en hoppet trykkes
  dashPressed: boolean;  // edge: true bare i frame'en dash trykkes
}

export interface LabState {
  x: number; y: number;        // verdens-posisjon (y = høyde over bakken, opp = +)
  vx: number; vy: number;
  onGround: boolean; facing: number;
  dashT: number; dashCd: number;
  coyoteT: number; bufferT: number;
  legPhase: number; sx: number; sy: number; blink: number; t: number; camX: number;
}

export function createLab(lay: Layout): LabState {
  const st: LabState = {
    x: 0, y: 0, vx: 0, vy: 0, onGround: true, facing: 1,
    dashT: 0, dashCd: 0, coyoteT: 0, bufferT: 0,
    legPhase: 0, sx: 1, sy: 1, blink: 0, t: 0, camX: 0,
  };
  resetLab(st, lay);
  return st;
}

export function resetLab(st: LabState, lay: Layout) {
  st.x = LAB_MAP.startX * lay.s; st.y = 0; st.vx = 0; st.vy = 0;
  st.onGround = true; st.facing = 1; st.dashT = 0; st.dashCd = 0;
  st.coyoteT = 0; st.bufferT = 0; st.sx = 1; st.sy = 1;
}

/** Er det fast bakke under denne verdens-x-en? (false = over hullet) */
export function labGround(xW: number, s: number): boolean {
  const g0 = LAB_MAP.gapStart * s, g1 = (LAB_MAP.gapStart + LAB_MAP.gapWidth) * s;
  return !(xW > g0 && xW < g1);
}

export function updateLab(st: LabState, lay: Layout, dtRaw: number, input: LabInput, T: LabTuning) {
  const s = lay.s, dt = Math.min(dtRaw, 1 / 30);
  st.t += dt; st.blink += dt;
  st.dashCd = Math.max(0, st.dashCd - dt);
  st.dashT = Math.max(0, st.dashT - dt);

  // start horisontal dash
  if (input.dashPressed && st.dashCd <= 0) {
    st.dashT = T.dashTime; st.dashCd = T.dashCooldown;
    st.vx = st.facing * T.dashSpeed * s; st.vy = 0;
  }
  const dashing = st.dashT > 0;

  // horisontal bevegelse (akselerasjon + friksjon)
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0) st.facing = dir;
  if (dashing) {
    st.vx = st.facing * T.dashSpeed * s;            // hold dash-fart
  } else if (dir !== 0) {
    st.vx += dir * T.accel * s * dt;
    const mx = T.runSpeed * s;
    st.vx = Math.max(-mx, Math.min(mx, st.vx));
  } else {
    const sgn = Math.sign(st.vx);
    st.vx -= sgn * T.friction * s * dt;
    if (Math.sign(st.vx) !== sgn) st.vx = 0;
  }

  // hopp: buffer + coyote-time
  if (input.jumpPressed) st.bufferT = T.jumpBuffer;
  st.bufferT = Math.max(0, st.bufferT - dt);
  st.coyoteT = st.onGround ? T.coyote : Math.max(0, st.coyoteT - dt);
  if (st.bufferT > 0 && st.coyoteT > 0 && !dashing) {
    st.vy = T.jumpV * s; st.onGround = false; st.coyoteT = 0; st.bufferT = 0;
    st.sx = 0.78; st.sy = 1.28;
  }

  // vertikal (tyngdekraft + dash-ned)
  if (!dashing) {
    let g = T.gravity * s;
    if (input.down && !st.onGround) g *= (1 + T.fastFall);
    st.vy -= g * dt;
  }
  st.x += st.vx * dt;
  st.y += st.vy * dt;

  // brett-grenser i x
  const maxX = LAB_MAP.len * s;
  if (st.x < 0) { st.x = 0; if (st.vx < 0) st.vx = 0; }
  if (st.x > maxX) { st.x = maxX; if (st.vx > 0) st.vx = 0; }

  // bakke-kollisjon (ufarlig: over hullet finnes ingen bakke)
  if (st.y <= 0 && st.vy <= 0 && labGround(st.x, s)) {
    if (!st.onGround) { st.sx = 1.3; st.sy = 0.72; } // landings-klask
    st.y = 0; st.vy = 0; st.onGround = true;
  } else {
    st.onGround = false;
  }

  // falt ned i hullet → mykt respawn ved start (ingen død)
  if (st.y < -LAB_MAP.fallReset * s) resetLab(st, lay);

  // animasjon + kamera
  st.legPhase += dt * (Math.abs(st.vx) / (60 * s));
  st.sx += (1 - st.sx) * Math.min(1, dt * 12);
  st.sy += (1 - st.sy) * Math.min(1, dt * 12);
  st.camX = Math.max(0, Math.min(maxX - lay.W, st.x - lay.W * 0.35));
}
