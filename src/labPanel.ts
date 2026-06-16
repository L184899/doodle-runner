// Live tuning-panel for speedrun-lab'en: ekte HTML-slidere du drar med musen.
// Endrer LabTuning-objektet på direkten (samme referanse som fysikken bruker)
// og lagrer i localStorage så verdiene overlever reload.
import { LabTuning, LAB_DEFAULTS } from './lab';

const STORE = 'doodle-lab-tuning';

interface Field { key: keyof LabTuning; label: string; min: number; max: number; step: number; dec: number; }

const FIELDS: Field[] = [
  { key: 'runSpeed', label: 'løpefart', min: 100, max: 900, step: 10, dec: 0 },
  { key: 'accel', label: 'akselerasjon', min: 500, max: 8000, step: 100, dec: 0 },
  { key: 'friction', label: 'friksjon', min: 200, max: 6000, step: 100, dec: 0 },
  { key: 'jumpV', label: 'hopphøyde', min: 400, max: 2000, step: 20, dec: 0 },
  { key: 'gravity', label: 'gravitasjon', min: 1000, max: 6000, step: 50, dec: 0 },
  { key: 'fastFall', label: 'dash-ned (×)', min: 0, max: 5, step: 0.1, dec: 1 },
  { key: 'dashSpeed', label: 'dash-fart', min: 400, max: 2500, step: 50, dec: 0 },
  { key: 'dashTime', label: 'dash-tid (s)', min: 0.05, max: 0.5, step: 0.01, dec: 2 },
  { key: 'dashCooldown', label: 'dash-pause (s)', min: 0, max: 1.5, step: 0.05, dec: 2 },
  { key: 'coyote', label: 'coyote (s)', min: 0, max: 0.3, step: 0.01, dec: 2 },
  { key: 'jumpBuffer', label: 'hopp-buffer (s)', min: 0, max: 0.3, step: 0.01, dec: 2 },
];

function load(t: LabTuning) {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return;
    const saved = JSON.parse(raw) as Partial<LabTuning>;
    for (const f of FIELDS) if (typeof saved[f.key] === 'number') t[f.key] = saved[f.key] as number;
  } catch { /* ignore */ }
}
function save(t: LabTuning) { try { localStorage.setItem(STORE, JSON.stringify(t)); } catch { /* ignore */ } }

export function createLabPanel(tuning: LabTuning): { show(): void; hide(): void } {
  load(tuning);

  const wrap = document.createElement('div');
  wrap.style.cssText = [
    'position:fixed', 'top:12px', 'right:12px', 'width:230px', 'max-height:86vh',
    'overflow:auto', 'padding:10px 12px', 'box-sizing:border-box', 'z-index:10',
    'background:#faf8ee', 'border:2.5px solid #284f9e', 'border-radius:10px',
    'font-family:"Comic Sans MS","Comic Sans","Chalkboard SE",cursive', 'color:#284f9e',
    'box-shadow:2px 3px 0 rgba(40,79,158,0.25)', 'display:none', 'user-select:none',
  ].join(';');

  const title = document.createElement('div');
  title.textContent = 'lab · skrueknapper';
  title.style.cssText = 'font-size:16px;font-weight:bold;margin-bottom:8px;text-align:center';
  wrap.appendChild(title);

  const valueEls: Partial<Record<keyof LabTuning, HTMLSpanElement>> = {};
  const inputEls: Partial<Record<keyof LabTuning, HTMLInputElement>> = {};

  for (const f of FIELDS) {
    const row = document.createElement('label');
    row.style.cssText = 'display:block;margin:7px 0;font-size:12px';

    const head = document.createElement('div');
    head.style.cssText = 'display:flex;justify-content:space-between;align-items:baseline';
    const name = document.createElement('span'); name.textContent = f.label;
    const val = document.createElement('span'); val.style.cssText = 'color:#d6453f;font-weight:bold';
    val.textContent = tuning[f.key].toFixed(f.dec);
    head.appendChild(name); head.appendChild(val);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(f.min); input.max = String(f.max); input.step = String(f.step);
    input.value = String(tuning[f.key]);
    input.style.cssText = 'width:100%;margin-top:2px;accent-color:#284f9e;cursor:pointer';

    input.addEventListener('input', () => {
      const v = Number(input.value);
      tuning[f.key] = v; val.textContent = v.toFixed(f.dec); save(tuning);
    });
    // blur etter bruk → piltastene styrer helten, ikke slideren
    const blur = () => input.blur();
    input.addEventListener('pointerup', blur);
    input.addEventListener('change', blur);

    row.appendChild(head); row.appendChild(input); wrap.appendChild(row);
    valueEls[f.key] = val; inputEls[f.key] = input;
  }

  const reset = document.createElement('button');
  reset.textContent = 'nullstill';
  reset.style.cssText = [
    'width:100%', 'margin-top:8px', 'padding:6px', 'cursor:pointer',
    'font-family:inherit', 'font-size:13px', 'color:#284f9e',
    'background:#fff', 'border:2px solid #284f9e', 'border-radius:7px',
  ].join(';');
  reset.addEventListener('click', () => {
    for (const f of FIELDS) {
      tuning[f.key] = LAB_DEFAULTS[f.key];
      inputEls[f.key]!.value = String(LAB_DEFAULTS[f.key]);
      valueEls[f.key]!.textContent = LAB_DEFAULTS[f.key].toFixed(f.dec);
    }
    save(tuning); reset.blur();
  });
  wrap.appendChild(reset);

  document.body.appendChild(wrap);
  return {
    show() { wrap.style.display = 'block'; },
    hide() { wrap.style.display = 'none'; },
  };
}
