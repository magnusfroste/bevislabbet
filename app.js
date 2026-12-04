'use strict';
// Bevislabbet – the content. core.js (stations, stars, sound, result) is Skolappar's engine and stays as it is.
// Five stations and a mixed test. Every station: explore a model first, then a round of tasks that climbs
// from level 1 (åk 7–8) to level 2 (åk 9) and Kluring, with hints in three steps and a "why" after each answer.

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const T = (n) => n * (n + 1) / 2;
const isPrime = (n) => { if (!Number.isInteger(n) || n < 2) return false; if (n % 2 === 0) return n === 2; for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false; return true; };
const factor = (n) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return [d, n / d]; return null; };
const N = (x) => (Number.isInteger(x) ? fmt(x) : fmt(x, 2).replace(/0+$/, '').replace(/,$/, '')).replace('-', '−');
const parseNum = (s) => { const t = String(s).replace(/\s/g, '').replace('−', '-').replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const LV = { 1: ['Nivå 1', 'åk 7–8'], 2: ['Nivå 2', 'åk 9'], 3: ['Kluring', 'gymnasiesmak'] };
const COL = ['#e0663a', '#4f6fd8', '#23907f', '#c98a00', '#9a4fc0'];
const PLAIN = '#6a58cf';

/* ---------- Growing patterns (Figurtal and Formelbyggaren) ---------- */
// A pattern: f(n) counts, els(n) the pieces (tiles {x,y} or sticks {s:[x1,y1,x2,y2]}), routes = ways of seeing it,
// each with a formula, a sentence and a colouring g(piece). Linear patterns also carry d and b: f(n) = d·n + b.
const PATTERNS = {
  L: { name: 'L-formen', unit: 'plattor', lvl: 1, d: 2, b: 1, fx: '2n + 1', f: (n) => 2 * n + 1,
    els(n) { const e = [{ x: 0, y: n, p: 'c' }]; for (let i = 0; i < n; i++) e.push({ x: 0, y: i, p: 'u' }, { x: i + 1, y: n, p: 's' }); return e; },
    routes: [
      { f: '2n + 1', say: 'två armar med n plattor var, plus hörnet', g: (e) => ({ c: 0, u: 1, s: 2 })[e.p] },
      { f: '(n + 1) + n', say: 'en stapel med n + 1 plattor och en rad med n', g: (e) => (e.p === 's' ? 2 : 1) },
    ],
    method: 'Varje ny figur får en platta till på varje arm: +2. Figur n har två armar med n plattor och ett hörn.',
    step: 'Två armar med n plattor ger 2·n. Lägg till hörnet.' },
  sq: { name: 'Tändsticksrutor', unit: 'stickor', lvl: 1, d: 3, b: 1, fx: '3n + 1', f: (n) => 3 * n + 1,
    els(n) { const e = []; for (let x = 0; x <= n; x++) e.push({ s: [x, 0, x, 1], p: 'w', i: x }); for (let i = 0; i < n; i++) e.push({ s: [i, 0, i + 1, 0], p: 't', i }, { s: [i, 1, i + 1, 1], p: 'b', i }); return e; },
    routes: [
      { f: '3n + 1', say: 'en första vägg, sedan 3 nya stickor för varje ruta', g: (e) => (e.p === 'w' && e.i === 0 ? 0 : 1 + ((e.p === 'w' ? e.i - 1 : e.i) % 2)) },
      { f: 'n + n + (n + 1)', say: 'n stickor i taket, n i golvet och n + 1 väggar', g: (e) => ({ t: 1, b: 2, w: 3 })[e.p] },
      { f: '4 + 3(n − 1)', say: 'den första rutan har 4, varje ny ruta 3 till', g: (e) => ((e.p === 'w' ? e.i <= 1 : e.i === 0) ? 0 : 1 + ((e.p === 'w' ? e.i - 1 : e.i) % 2)) },
    ],
    method: 'En ny ruta delar vägg med grannen, så den kräver bara 3 nya stickor. Figur n: en första vägg och 3 stickor per ruta.',
    step: '3 stickor för var och en av de n rutorna ger 3·n. Hur många stickor är då inte räknade?' },
  tri: { name: 'Tändstickstrianglar', unit: 'stickor', lvl: 1, d: 2, b: 1, fx: '2n + 1', f: (n) => 2 * n + 1,
    els(n) { const P = (k) => [k * 0.5, k % 2 === 0 ? 0.87 : 0]; const e = [];
      for (let k = 0; k <= n; k++) e.push({ s: [...P(k), ...P(k + 1)], p: 'd', i: k });
      for (let i = 0; i < n; i++) e.push({ s: [...P(i), ...P(i + 2)], p: 'h', i }); return e; },
    routes: [
      { f: '2n + 1', say: 'en första sticka, sedan 2 nya för varje triangel', g: (e) => (e.p === 'd' && e.i === 0 ? 0 : 1 + ((e.p === 'd' ? e.i - 1 : e.i) % 2)) },
      { f: 'n + (n + 1)', say: 'n vågräta stickor och n + 1 sneda', g: (e) => (e.p === 'h' ? 1 : 2) },
    ],
    method: 'Varje ny triangel lånar en sida av grannen och behöver 2 nya stickor. Figur n: en första sticka och 2 per triangel.',
    step: '2 stickor för var och en av de n trianglarna ger 2·n. Vilken sticka saknas?' },
  plus: { name: 'Korset', unit: 'plattor', lvl: 2, d: 4, b: 1, fx: '4n + 1', f: (n) => 4 * n + 1,
    els(n) { const e = [{ x: n, y: n, p: 'c' }]; for (let k = 1; k <= n; k++) e.push({ x: n, y: n - k, p: 'u' }, { x: n + k, y: n, p: 'r' }, { x: n, y: n + k, p: 'd' }, { x: n - k, y: n, p: 'l' }); return e; },
    routes: [
      { f: '4n + 1', say: 'fyra armar med n plattor, plus mitten', g: (e) => ({ c: 0, u: 1, r: 2, d: 3, l: 4 })[e.p] },
      { f: '(2n + 1) + 2n', say: 'en lodrät stapel med 2n + 1 plattor och två vågräta armar med n', g: (e) => (e.p === 'l' || e.p === 'r' ? 2 : 1) },
    ],
    method: 'Varje arm växer med en platta, och det finns fyra armar: +4 per figur. Mitten finns bara en gång.',
    step: 'Fyra armar med n plattor ger 4·n. Glöm inte mitten.' },
  ram: { name: 'Ramen', unit: 'plattor', lvl: 2, d: 4, b: 4, fx: '4n + 4', f: (n) => 4 * n + 4,
    els(n) { const e = []; const m = n + 1; for (let y = 0; y <= m; y++) for (let x = 0; x <= m; x++) if (x === 0 || y === 0 || x === m || y === m) e.push({ x, y, m }); return e; },
    routes: [
      { f: '4n + 4', say: 'fyra sidor med n plattor, plus fyra hörn', g: (e) => { const { x, y, m } = e; if ((x === 0 || x === m) && (y === 0 || y === m)) return 0; return y === 0 ? 1 : x === m ? 2 : y === m ? 3 : 4; } },
      { f: '4(n + 1)', say: 'fyra lika delar med n + 1 plattor, som en snurra', g: (e) => { const { x, y, m } = e; if (y === 0 && x < m) return 1; if (x === m && y < m) return 2; if (y === m && x > 0) return 3; return 4; } },
      { f: '2(n + 2) + 2n', say: 'två långa rader med n + 2 och två korta kolumner med n', g: (e) => (e.y === 0 || e.y === e.m ? 1 : 2) },
      { f: '(n + 2)² − n²', say: 'en stor kvadrat (n + 2)² minus hålet n²', g: () => 1, ghost(n) { const g = []; for (let y = 1; y <= n; y++) for (let x = 1; x <= n; x++) g.push({ x, y }); return g; } },
    ],
    method: 'Hålet är n · n, så varje sida har n plattor mellan hörnen. Fyra sidor och fyra hörn.',
    step: 'Fyra sidor med n plattor ger 4·n. Hur många hörn finns det?' },
  hus: { name: 'Husraden', unit: 'stickor', lvl: 2, d: 5, b: 1, fx: '5n + 1', f: (n) => 5 * n + 1,
    els(n) { const e = []; for (let x = 0; x <= n; x++) e.push({ s: [x, 1, x, 2], p: 'w', i: x });
      for (let i = 0; i < n; i++) e.push({ s: [i, 2, i + 1, 2], p: 'f', i }, { s: [i, 1, i + 1, 1], p: 'c', i }, { s: [i, 1, i + 0.5, 0.3], p: 'r', i }, { s: [i + 0.5, 0.3, i + 1, 1], p: 'r', i }); return e; },
    routes: [
      { f: '5n + 1', say: 'en första vägg, sedan 5 nya stickor för varje hus', g: (e) => (e.p === 'w' && e.i === 0 ? 0 : 1 + ((e.p === 'w' ? e.i - 1 : e.i) % 2)) },
      { f: '(n + 1) + n + n + 2n', say: 'n + 1 väggar, n golv, n tak och 2n takstickor', g: (e) => ({ w: 1, f: 2, c: 3, r: 4 })[e.p] },
      { f: '6 + 5(n − 1)', say: 'det första huset har 6, varje nytt hus 5 till', g: (e) => ((e.p === 'w' ? e.i <= 1 : e.i === 0) ? 0 : 1 + ((e.p === 'w' ? e.i - 1 : e.i) % 2)) },
    ],
    method: 'Ett nytt hus delar vägg med grannen: golv, tak, två takstickor och en vägg – 5 nya stickor.',
    step: '5 stickor per hus ger 5·n. Vilken sticka har inte räknats?' },
  rekt: { name: 'Rektangeln', unit: 'plattor', lvl: 3, fx: 'n(n + 1)', f: (n) => n * (n + 1),
    els(n) { const e = []; for (let y = 0; y <= n; y++) for (let x = 0; x < n; x++) e.push({ x, y, n }); return e; },
    routes: [
      { f: 'n(n + 1)', say: 'n kolumner med n + 1 plattor', g: (e) => 1 + (e.x % 2) },
      { f: 'n² + n', say: 'en kvadrat n · n och en extra rad med n', g: (e) => (e.y < e.n ? 1 : 0) },
    ],
    method: 'Figuren är en rektangel. Hur bred är figur n, och hur hög? Jämför med figurnumret.',
    step: 'Figur n är n plattor bred och n + 1 hög. Area = bredd · höjd.' },
  nat: { name: 'Stickrutnätet', unit: 'stickor', lvl: 3, fx: '2n(n + 1)', f: (n) => 2 * n * (n + 1),
    els(n) { const e = []; for (let y = 0; y <= n; y++) for (let x = 0; x < n; x++) e.push({ s: [x, y, x + 1, y], p: 'h', x, y, n });
      for (let x = 0; x <= n; x++) for (let y = 0; y < n; y++) e.push({ s: [x, y, x, y + 1], p: 'v', x, y, n }); return e; },
    routes: [
      { f: '2n(n + 1)', say: 'n + 1 vågräta rader med n stickor, och lika många lodräta', g: (e) => (e.p === 'h' ? 1 : 2) },
      { f: '2n² + 2n', say: 'varje ruta har ett tak och en vänstervägg (2n²), plus högerkanten och golvet (2n)', g: (e) => (e.p === 'v' && e.x === e.n ? 2 : e.p === 'h' && e.y === e.n ? 3 : (e.x + e.y) % 2 ? 1 : 4) },
    ],
    method: 'Räkna de vågräta och de lodräta stickorna var för sig. Hur många rader med vågräta stickor finns det, och hur långa är de?',
    step: 'Vågrätt: n + 1 rader med n stickor = n(n + 1). Lodrätt lika många.' },
  trapp: { name: 'Trappan', unit: 'plattor', lvl: 3, fx: 'n(n + 1)/2', f: (n) => T(n),
    els(n) { const e = []; for (let x = 0; x < n; x++) for (let y = n - x; y <= n; y++) e.push({ x, y }); return e; },
    routes: [
      { f: 'n(n + 1)/2', say: 'två trappor bildar en rektangel n · (n + 1) – en trappa är hälften', g: () => 1, ghost(n) { const g = []; for (let x = 0; x < n; x++) for (let y = 0; y < n - x; y++) g.push({ x, y }); return g; } },
      { f: '1 + 2 + … + n', say: 'kolumnerna har 1, 2, 3, …, n plattor', g: (e) => 1 + (e.x % 2) },
    ],
    method: 'Lägg en likadan trappa upp och ner ovanpå: tillsammans blir de en rektangel. Hur stor?',
    step: 'Två trappor = en rektangel n · (n + 1). En trappa är hälften av den.' },
};
const PKEYS = Object.keys(PATTERNS);

function bbox(list) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const grow = (a, b, c, d) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d); };
  for (const e of list) e.s ? grow(Math.min(e.s[0], e.s[2]), Math.min(e.s[1], e.s[3]), Math.max(e.s[0], e.s[2]), Math.max(e.s[1], e.s[3])) : grow(e.x, e.y, e.x + 1, e.y + 1);
  return { x0, y0, x1, y1 };
}
// fitN: draw figure n on the scale of figure fitN (so figures 1, 2, 3 side by side have the same size of piece)
function figSVG(p, n, route, cls = 'fig', fitN = n) {
  const els = p.els(n); const ghost = route?.ghost ? route.ghost(n) : [];
  const B = bbox([...els, ...ghost]); const F = fitN === n ? B : bbox(p.els(fitN));
  const pad = 0.25; const w = F.x1 - F.x0 + 2 * pad; const h = F.y1 - F.y0 + 2 * pad;
  const x0 = B.x0 - ((F.x1 - F.x0) - (B.x1 - B.x0)) / 2; const y0 = B.y1 - (F.y1 - F.y0);
  const col = (e) => (route ? COL[route.g(e) % COL.length] : PLAIN);
  let body = '';
  for (const g of ghost) body += `<rect x="${g.x + 0.08}" y="${g.y + 0.08}" width=".84" height=".84" rx=".12" fill="none" stroke="#8a80b8" stroke-width=".05" stroke-dasharray=".14 .1"/>`;
  for (const e of els) body += e.s ? `<line x1="${e.s[0]}" y1="${e.s[1]}" x2="${e.s[2]}" y2="${e.s[3]}" stroke="${col(e)}" stroke-width=".13" stroke-linecap="round"/>`
    : `<rect x="${e.x + 0.06}" y="${e.y + 0.06}" width=".88" height=".88" rx=".14" fill="${col(e)}"/>`;
  return `<svg class="${cls}" viewBox="${x0 - pad} ${y0 - pad} ${w} ${h}" role="img" aria-label="Figur ${n}: ${p.f(n)} ${p.unit}">${body}</svg>`;
}

/* ---------- Answer pads: a number pad and a formula pad (no phone keyboard covering the task) ---------- */
let KEYS = null; // the physical keyboard goes to the pad on screen
document.addEventListener('keydown', (e) => { if (KEYS && !e.ctrlKey && !e.metaKey && !e.altKey) KEYS(e); });

function pad(host, { label, formula = false, extra = ['−', ','], onEnter }) {
  const box = document.createElement('div'); box.className = 'answer';
  const keys = formula ? ['1', '2', '3', '4', '5', '6', '⌫', '7', '8', '9', '0', 'n', '(', ')', '+', '−', '·', '/', '²', 'C']
    : ['1', '2', '3', '4', '5', '6', '⌫', '7', '8', '9', '0', ...extra, 'C'];
  box.innerHTML = `<div class="readout"><span class="lbl">${label}</span><output class="display${formula ? ' formula' : ''}" aria-live="polite"></output></div><div class="keys${formula ? ' f' : ''}"></div>`;
  const out = box.querySelector('output'); let v = ''; let locked = false;
  const show = () => { out.textContent = v || '?'; out.classList.toggle('empty', !v); };
  const press = (k) => { if (locked) return; if (k === '⌫') v = v.slice(0, -1); else if (k === 'C') v = ''; else if (v.length < 24) v += k; show(); };
  for (const k of keys) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = k;
    b.setAttribute('aria-label', { '⌫': 'Sudda', C: 'Rensa', '−': 'minus', '·': 'gånger', '/': 'delat med', '²': 'i kvadrat', ',': 'komma' }[k] || k);
    if (k === 'C' || k === '⌫') b.className = 'k-fn'; b.onclick = () => press(k); box.querySelector('.keys').append(b);
  }
  show(); host.append(box);
  const map = { '-': '−', '*': '·', x: '·', '^': '²', '.': ',', N: 'n' };
  KEYS = (e) => {
    if (e.key === 'Enter') { if (!(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); onEnter?.(); } return; }
    if (e.key === 'Backspace') { e.preventDefault(); press('⌫'); return; }
    const k = map[e.key] || e.key; if (keys.includes(k) && k.length === 1) { e.preventDefault(); press(k); }
  };
  return { get value() { return v; }, set value(s) { v = s; show(); }, lock() { locked = true; box.classList.add('locked'); } };
}

// formulas: numbers, n, + − · / ( ) ² and "2n" or "3(n + 1)" without a times sign
function parseFormula(s) {
  const t = [];
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (/[0-9]/.test(c)) { let j = i; while (j < s.length && /[0-9,]/.test(s[j])) j++; t.push({ k: 'num', v: parseFloat(s.slice(i, j).replace(',', '.')) }); i = j; }
    else if (c === 'n' || '+−·/()²'.includes(c)) { t.push({ k: c }); i++; }
    else if (c === ' ') i++;
    else throw new Error('token');
  }
  let p = 0; const peek = () => t[p]?.k;
  const atom = () => { const tk = t[p++]; if (!tk) throw new Error('end');
    if (tk.k === 'num') { const v = tk.v; return () => v; } if (tk.k === 'n') return (n) => n;
    if (tk.k === '(') { const f = expr(); if (t[p++]?.k !== ')') throw new Error('paren'); return f; } throw new Error('atom'); };
  const power = () => { let f = atom(); while (peek() === '²') { p++; const a = f; f = (n) => a(n) * a(n); } return f; };
  const unary = () => { if (peek() === '−') { p++; const a = unary(); return (n) => -a(n); } return power(); };
  const term = () => { let f = unary();
    for (;;) { const k = peek();
      if (k === '·' || k === '/') { p++; const a = f; const b = unary(); f = k === '·' ? (n) => a(n) * b(n) : (n) => a(n) / b(n); }
      else if (k === 'num' || k === 'n' || k === '(') { const a = f; const b = power(); f = (n) => a(n) * b(n); }
      else return f; } };
  const expr = () => { let f = term(); while (peek() === '+' || peek() === '−') { const op = t[p++].k; const a = f; const b = term(); f = op === '+' ? (n) => a(n) + b(n) : (n) => a(n) - b(n); } return f; };
  const f = expr(); if (p !== t.length) throw new Error('rest'); return f;
}
const norm = (s) => s.replace(/[\s·]/g, '');

/* ---------- The round: levels, hints in steps, retries, scoring ---------- */
const AGAIN = {};
const G = game({ id: 'bevislabbet', stations: [
  { id: 'figur', max: 12, start: () => open('figur', FIGUR) },
  { id: 'formel', max: 10, start: () => open('formel', FORMEL) },
  { id: 'bevis', max: 10, start: () => open('bevis', BEVIS) },
  { id: 'motex', max: 10, start: () => open('motex', MOTEX) },
  { id: 'bild', max: 12, start: () => open('bild', BILD) },
  { id: 'quiz', max: 16, start: () => open('quiz', QUIZ) },
] });
const { feedback, finish, store } = G;
G.cleanups.push(() => { KEYS = null; });
const levels = store.get('levels', {});
function showLevels() { for (const sid of Object.keys(levels)) { const el = $('lvl-' + sid); if (el) el.textContent = `Nådde: ${LV[levels[sid]][0]}`; } }
showLevels();

for (const sid of ['figur', 'formel', 'bevis', 'motex', 'bild', 'quiz']) {
  $(sid + '-play').innerHTML = `<div class="ladder" id="${sid}-ladder"></div><div class="task-host" id="${sid}-task"></div>
    <div class="hints" id="${sid}-hints" aria-live="polite"></div><p class="feedback" id="${sid}-fb" aria-live="assertive"></p>
    <div class="row actions"><button class="secondary" id="${sid}-hint" type="button">Ledtråd</button><button class="primary" id="${sid}-check" type="button">Svara</button><button class="primary" id="${sid}-next" type="button" hidden>Nästa</button></div>`;
}

function open(sid, cfg) {
  const intro = $(sid + '-intro'); const play = $(sid + '-play'); $(sid + '-result').innerHTML = '';
  const begin = () => { intro.hidden = true; play.hidden = false; round(sid, cfg); };
  if (AGAIN[sid] || cfg.noIntro) { AGAIN[sid] = false; begin(); return; }
  intro.hidden = false; play.hidden = true; $(sid + '-count').textContent = '';
  cfg.explore?.(); $(sid + '-go').onclick = () => { G.audio(); begin(); };
}

function round(sid, cfg) {
  const S = { level: levels[sid] === 3 ? 2 : 1, i: 0, got: 0, streak: 0, reached: 0, retries: [], marks: [], seen: new Set() };
  const host = $(sid + '-task'); const fb = $(sid + '-fb'); const hintBtn = $(sid + '-hint'); const checkBtn = $(sid + '-check'); const nextBtn = $(sid + '-next'); const hintsBox = $(sid + '-hints');
  let task; let misses; let hints; let closed;
  const ladder = () => {
    const rung = (l) => `<span class="rung${l === S.level ? ' on' : ''}${l === 3 ? ' k' : ''}" aria-hidden="true">${l === 3 ? 'K' : l}</span>`;
    const dots = Array.from({ length: cfg.n }, (_, k) => (S.marks[k] === 'ok' ? '✓' : S.marks[k] === 'late' ? '◐' : S.marks[k] === 'miss' ? '✗' : k === S.i ? '●' : '○')).join(' ');
    $(sid + '-ladder').innerHTML = `${rung(1)}${rung(2)}${rung(3)}<b>${LV[S.level][0]} · ${LV[S.level][1]}</b><span class="dots" aria-label="Uppgift ${S.i + 1} av ${cfg.n}">${dots}</span>`;
  };
  const setHintBtn = () => { const k = task.hints.length; hintBtn.textContent = hints < k ? `Ledtråd ${hints + 1}/${k}` : 'Inga fler ledtrådar'; hintBtn.disabled = hints >= k; };
  function show() {
    KEYS = null;
    const due = S.retries.findIndex((r) => r.at <= S.i);
    if (due >= 0) { task = S.retries.splice(due, 1)[0].task; task.again = true; } else task = cfg.make(S.level, S);
    window.__task = task; // read by the automated play-through test
    misses = 0; hints = 0; closed = false;
    host.innerHTML = task.again ? '<p class="tag">Igen – en uppgift du missade tidigare i omgången</p>' : '';
    fb.className = 'feedback'; fb.innerHTML = ''; hintsBox.innerHTML = '';
    task.render(host, { submit, check: () => checkBtn.click() });
    checkBtn.hidden = !task.check; checkBtn.textContent = task.checkLabel || 'Svara';
    nextBtn.hidden = true; hintBtn.hidden = false; setHintBtn(); ladder();
    $(sid + '-count').textContent = `${S.i + 1}/${cfg.n}`;
  }
  function submit(res) {
    if (closed || !res) return;
    if (res.ok === undefined) { fb.className = 'feedback'; fb.innerHTML = res.msg; return; }
    if (res.ok) {
      closed = true; const first = misses === 0; const pts = (first ? 1 : 0) + (hints === 0 ? 1 : 0);
      S.got += pts; S.reached = Math.max(S.reached, task.level); S.marks[S.i] = first ? 'ok' : 'late';
      let up = '';
      if (first) { S.streak++; if (S.streak >= 2 && S.level < 3) { S.level++; S.streak = 0; up = `<br><b class="up">▲ Nivå upp: ${LV[S.level][0]} (${LV[S.level][1]})</b>`; } } else S.streak = 0;
      const stars = pts ? ` <span class="pts">${'⭐'.repeat(pts)}</span>` : '';
      feedback(fb, true, `<b>✓ Rätt!</b>${stars} ${res.msg || ''} <span class="why">${task.why}</span>${up}`);
      task.done?.(true); end();
    } else {
      misses++; sk('hint'); S.streak = 0;
      if (misses < 2) { feedback(fb, false, `<b>✗ Inte riktigt.</b> ${res.msg || ''} Prova igen – eller ta en ledtråd.`); }
      else {
        closed = true; S.marks[S.i] = 'miss'; let down = '';
        if (S.level > 1) { S.level--; down = `<br><b>▼ Vi tar ett steg ner: ${LV[S.level][0]}.</b>`; }
        const back = !task.again && S.i < cfg.n - 1; if (back) S.retries.push({ task, at: Math.min(S.i + 2, cfg.n - 1) });
        feedback(fb, false, `<b>✗ ${res.msg || 'Inte riktigt.'}</b><br><b>Så här:</b> <span class="why">${task.why}</span>${down}${back ? '<br><i>Uppgiften kommer tillbaka senare i omgången.</i>' : ''}`);
        task.done?.(false); end();
      }
    }
    (closed ? nextBtn : fb).scrollIntoView?.({ block: 'nearest' });
  }
  function end() { KEYS = null; checkBtn.hidden = true; hintBtn.hidden = true; nextBtn.hidden = false; nextBtn.textContent = S.i < cfg.n - 1 ? 'Nästa' : 'Se resultatet'; ladder(); }
  checkBtn.onclick = () => { if (!closed && task.check) submit(task.check()); };
  hintBtn.onclick = () => {
    if (closed || hints >= task.hints.length) return; hints++; sk('hint');
    hintsBox.insertAdjacentHTML('beforeend', `<p class="hint"><b>${['Knuff', 'Metod', 'Ett steg på vägen'][hints - 1]}:</b> ${task.hints[hints - 1]}</p>`);
    setHintBtn(); task.onHint?.(hints);
  };
  nextBtn.onclick = () => {
    S.i++; if (S.i < cfg.n) { show(); window.scrollTo(0, 0); return; }
    KEYS = null; $(sid + '-play').hidden = true; $(sid + '-count').textContent = '';
    if (S.reached && S.reached > (levels[sid] || 0)) { levels[sid] = S.reached; store.set('levels', levels); showLevels(); }
    AGAIN[sid] = true; const max = cfg.n * 2;
    const lv = S.reached ? `Högsta nivå du klarade: <b>${LV[S.reached][0]}</b> (${LV[S.reached][1]}).` : 'Kör igen – ledtrådarna hjälper dig in.';
    finish(sid, S.got, max, $(sid + '-result'), `stjärnor. ${lv}<p class="learned"><b>Det här kan du nu:</b> ${cfg.learned}</p>`);
    window.scrollTo(0, 0);
  };
  show();
}

// choice buttons: answers[0] is right; others are [text, why it is wrong]
function choiceTask(host, answers, submit) {
  const box = document.createElement('div'); box.className = 'choices';
  const all = shuffle(answers.map((a, k) => (k === 0 ? { t: a, ok: true } : { t: a[0], why: a[1] })));
  for (const a of all) {
    const b = document.createElement('button'); b.type = 'button'; b.innerHTML = a.t; a.b = b;
    b.onclick = () => { if (b.classList.contains('wrong') || box.classList.contains('locked')) return;
      if (a.ok) { b.classList.add('right'); b.innerHTML = '✓ ' + a.t; submit({ ok: true }); } else { b.classList.add('wrong'); b.innerHTML = '✗ ' + a.t; submit({ ok: false, msg: a.why }); } };
    box.append(b);
  }
  host.append(box);
  return { right: answers[0], lock(showRight) { box.classList.add('locked'); const r = all.find((a) => a.ok); if (showRight && !r.b.classList.contains('right')) { r.b.classList.add('right'); r.b.innerHTML = '✓ ' + r.t; } } };
}
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
// pick a key from a pool, avoiding the ones used this round when possible
const fresh = (S, pool, key = (x) => x) => { const left = pool.filter((x) => !S.seen.has(key(x))); const c = pick(left.length ? left : pool); S.seen.add(key(c)); return c; };

/* ---------- Station 1: Figurtal ---------- */
let fxK = 0; let fxN = 3;
const FIGUR = { n: 6, learned: 'beskriva ett växande mönster generellt och använda det för att förutsäga figurer långt bort – och arbeta baklänges (MA.7-9.2.4).',
  explore() {
    const draw = () => { const p = PATTERNS[PKEYS[fxK]];
      $('fx-name').textContent = `${p.name} (${fxK + 1}/${PKEYS.length})`;
      $('fx-fig').innerHTML = figSVG(p, fxN, null);
      $('fx-n').innerHTML = `Figur <b>${fxN}</b>: ${p.f(fxN)} ${p.unit}`;
      const cols = [1, 2, 3, 4, 5].map((k) => `<span><small>Figur ${k}</small><b>${p.f(k)}</b></span>`).join('');
      const diffs = [2, 3, 4, 5].map((k) => p.f(k) - p.f(k - 1)); const same = diffs.every((d) => d === diffs[0]);
      $('fx-table').innerHTML = `<div class="cols">${cols}</div><p>${same ? `Ökar med ${diffs[0]} varje gång.` : `Ökar med ${diffs.join(', ')} … – ökningen växer själv.`}</p>`;
    };
    $('fx-prev').onclick = () => { fxK = (fxK + PKEYS.length - 1) % PKEYS.length; draw(); };
    $('fx-next').onclick = () => { fxK = (fxK + 1) % PKEYS.length; draw(); };
    $('fx-minus').onclick = () => { if (fxN > 1) fxN--; draw(); };
    $('fx-plus').onclick = () => { if (fxN < 8) fxN++; draw(); };
    draw();
  },
  make(level, S) {
    const p = PATTERNS[fresh(S, PKEYS.filter((k) => PATTERNS[k].lvl === level))]; const lin = !!p.d;
    const kind = level === 1 ? pick(['far', 'far', 'back']) : pick(['far', 'back', 'can']);
    const k = level === 1 ? rnd(8, 20) : lin ? rnd(25, 99) : rnd(8, 16);
    const target = p.f(k); const yes = Math.random() < 0.5; const Nn = kind === 'can' && !yes ? target + 1 : target;
    const root = { rekt: `√${N(Nn)}`, nat: `√(${N(Nn)}/2)`, trapp: `√${N(2 * Nn)}` }[p.key];
    const solveHint = lin ? `${p.fx} = ${N(Nn)}  →  ${p.d}n = ${N(Nn - p.b)}  →  n = ${N(Nn - p.b)}/${p.d}` : `${p.fx} = ${N(Nn)}. Pröva dig fram med n nära ${root}.`;
    const t = { level, hints: ['Jämför figur 1, 2 och 3. Vad händer från en figur till nästa – och vad finns i varje figur?', p.method,
      kind === 'far' ? `${p.step} Sätt in n = ${k}.` : solveHint] };
    const figs = () => `<div class="figs">${[1, 2, 3].map((m) => `<figure>${figSVG(p, m, null, 'fig small', 3)}<figcaption>Figur ${m}: ${p.f(m)}</figcaption></figure>`).join('')}</div>`;
    t.kind = kind;
    if (kind === 'far') {
      t.answer = target;
      t.why = `Figur n har <b>${p.fx}</b> ${p.unit}. Sätt in n = ${k}: ${N(target)}.`;
      t.render = (h, api) => { h.insertAdjacentHTML('beforeend', `<p class="lbl-top">${p.name}</p>${figs()}<p class="question">Hur många ${p.unit} har figur ${k}?</p>`); t.pad = pad(h, { label: `Figur ${k}:`, extra: [], onEnter: api.check }); };
      t.check = () => { const a = parseNum(t.pad.value); if (Number.isNaN(a)) return { msg: 'Skriv ett tal med knapparna.' };
        if (a === target) return { ok: true };
        let msg = 'Testa din metod på figur 3 – ger den ' + p.f(3) + '?';
        if (a === p.f(1) * k) msg = `Du tog figur 1 gånger ${k}. Men grannar delar ${p.unit} – allt i figur 1 upprepas inte.`;
        else if (lin && a === p.d * k) msg = `${p.d} · ${k} räknar bara det som växer. Det som finns i varje figur saknas.`;
        else if (a === p.f(k - 1) || a === p.f(k + 1)) msg = `Det är antalet i figur ${a === p.f(k - 1) ? k - 1 : k + 1}. Kolla vilket n du satte in.`;
        return { ok: false, msg };
      };
      t.done = () => t.pad.lock();
    } else if (kind === 'back') {
      t.answer = k;
      t.why = `${p.fx} = ${N(target)} ger n = ${k}. Kontroll: figur ${k} har ${N(p.f(k))} ${p.unit}.`;
      t.render = (h, api) => { h.insertAdjacentHTML('beforeend', `<p class="lbl-top">${p.name}</p>${figs()}<p class="question">Vilken figur har exakt ${N(target)} ${p.unit}?</p>`); t.pad = pad(h, { label: 'Figur', extra: [], onEnter: api.check }); };
      t.check = () => { const a = parseNum(t.pad.value); if (Number.isNaN(a)) return { msg: 'Skriv figurens nummer.' };
        if (a === k) return { ok: true };
        if (lin && a === Math.round(target / p.d)) return { ok: false, msg: `Du delade ${N(target)} med ${p.d}. Men det som finns i varje figur (${p.b}) ska bort först.` };
        if (a > 0 && Number.isInteger(a)) return { ok: false, msg: `Figur ${a} har ${N(p.f(a))} ${p.unit}, inte ${N(target)}.` };
        return { ok: false, msg: 'Figurnumret är ett positivt heltal.' };
      };
      t.done = () => t.pad.lock();
    } else {
      t.why = yes ? `${p.fx} = ${N(Nn)} har lösningen n = ${k}, ett heltal – figur ${k}.` : `Figur ${k} har ${N(p.f(k))} och figur ${k + 1} har ${N(p.f(k + 1))}. ${N(Nn)} hamnar mellan – n blir inget heltal, så ingen figur.`;
      const wrongFig = (m) => [`Ja, figur ${m}`, `Figur ${m} har ${N(p.f(m))} ${p.unit}.`];
      const no = 'Nej, ingen figur har exakt det';
      const answers = yes ? [`Ja, figur ${k}`, wrongFig(k + 1), [no, 'Det finns en – lös ekvationen formeln = ' + N(Nn) + '.']] : [no, wrongFig(k), wrongFig(k + 1)];
      t.render = (h, api) => { h.insertAdjacentHTML('beforeend', `<p class="lbl-top">${p.name}</p>${figs()}<p class="question">Finns det en figur med exakt ${N(Nn)} ${p.unit}?</p>`); t.ch = choiceTask(h, answers, api.submit); };
      t.done = (ok) => t.ch.lock(!ok);
    }
    return t;
  } };
for (const k of PKEYS) PATTERNS[k].key = k;

/* ---------- Station 2: Formelbyggaren ---------- */
let feN = 3; let feR = 0;
function routesBox(box, p, getN, figBox, cur) {
  let r = cur;
  const draw = () => { figBox.innerHTML = figSVG(p, getN(), p.routes[r]); box.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === r))); };
  box.innerHTML = p.routes.map((ro, k) => `<button type="button" class="route" aria-pressed="false" data-r="${k}"><b>${ro.f}</b><small>${ro.say}</small></button>`).join('');
  box.querySelectorAll('button').forEach((b) => { b.onclick = () => { r = Number(b.dataset.r); draw(); }; });
  draw(); return { redraw: draw };
}
const FORMEL = { n: 5, learned: 'uttrycka ett geometriskt mönster med en algebraisk formel och se att olika sätt att tänka ger formler som är lika (MA.7-9.2.2, MA.7-9.2.4).',
  explore() {
    const p = PATTERNS.ram; let rb = null;
    const draw = () => { $('fe-n').innerHTML = `Figur <b>${feN}</b>: ${p.f(feN)} plattor`; rb?.redraw(); };
    $('fe-minus').onclick = () => { if (feN > 1) feN--; draw(); };
    $('fe-plus').onclick = () => { if (feN < 7) feN++; draw(); };
    rb = routesBox($('fe-routes'), p, () => feN, $('fe-fig'), feR); draw();
  },
  make(level, S) {
    const p = PATTERNS[fresh(S, PKEYS.filter((k) => PATTERNS[k].lvl === level), (k) => 'F' + k)]; let n = 3; let routes = null;
    const t = { level, formula: p.fx, checkLabel: 'Testa formeln',
      hints: ['Räkna figur 1, 2 och 3. Vad ökar det med varje gång – och vad blir kvar om du tar bort det som växer?', p.method, p.step],
      why: `Ett sätt: <b>${p.routes[0].f}</b> – ${p.routes[0].say}.` };
    t.render = (h, api) => {
      n = 3; routes = null;
      h.insertAdjacentHTML('beforeend', `<p class="lbl-top">${p.name}</p><div class="model"></div>
        <div class="stepper"><button type="button" class="icon" aria-label="Mindre figur">−</button><span></span><button type="button" class="icon" aria-label="Större figur">+</button></div>
        <p class="question">Skriv en formel för antalet ${p.unit} i figur n.</p>`);
      const fig = h.querySelector('.model'); const lab = h.querySelector('.stepper span'); const [mi, pl] = h.querySelectorAll('.stepper button');
      const draw = () => { lab.innerHTML = `Figur <b>${n}</b>: ${p.f(n)} ${p.unit}`; if (routes) routes.redraw(); else fig.innerHTML = figSVG(p, n, null); };
      mi.onclick = () => { if (n > 1) n--; draw(); }; pl.onclick = () => { if (n < 7) n++; draw(); };
      draw(); t.pad = pad(h, { label: 'Figur n =', formula: true, onEnter: api.check });
      t.showRoutes = (mine) => {
        const box = el('div', 'routes'); h.append(el('p', 'task', mine)); h.append(box);
        routes = routesBox(box, p, () => n, fig, 0); draw();
      };
    };
    t.onHint = (k) => { if (k === 2) { const fig = document.querySelector('#formel-task .model'); const n0 = Number(document.querySelector('#formel-task .stepper b').textContent); fig.innerHTML = figSVG(p, n0, p.routes[0]); } };
    t.check = () => {
      const s = t.pad.value; if (!s) return { msg: 'Bygg en formel med knapparna, till exempel 2n + 1.' };
      if (!s.includes('n')) return { msg: 'Formeln behöver innehålla n – annars blir alla figurer lika stora.' };
      let f; try { f = parseFormula(s); } catch { return { msg: 'Formeln går inte att läsa. Kolla parenteserna och att varje + och − har något på båda sidor.' }; }
      for (let m = 1; m <= 8; m++) {
        const v = f(m); if (Math.abs(v - p.f(m)) > 1e-9) {
          const grow = p.f(2) - p.f(1); const mine = f(2) - f(1);
          let extra = '';
          if (Math.abs(mine - grow) > 1e-9) extra = ` Från figur 1 till 2 ökar figuren med ${grow}, men din formel ökar med ${N(Math.round(mine * 1000) / 1000)}.`;
          else if (p.d && Math.abs(mine - grow) < 1e-9) extra = ` Ökningen stämmer (${grow} per figur) – det är det som finns i varje figur som inte stämmer.`;
          return { ok: false, msg: `För figur ${m} ger din formel ${N(Math.round(v * 1000) / 1000)}, men figuren har ${p.f(m)}.${extra}` };
        }
      }
      const r = p.routes.findIndex((ro) => norm(ro.f) === norm(s));
      t.mine = r >= 0 ? `Din formel <b>${esc(s)}</b> ser figuren som ${p.routes[r].say}. Tryck på sätten nedan och jämför – alla ger samma antal.`
        : `Din formel <b>${esc(s)}</b> stämmer för figur 1–8 – ett eget sätt! Jämför med sätten nedan: alla ger samma antal.`;
      return { ok: true, msg: 'Formeln stämmer för alla figurer 1–8.' };
    };
    t.done = (ok) => { t.pad.lock(); t.showRoutes(ok ? t.mine : 'Så här kan man se figuren – tryck på sätten och se färgerna:'); };
    return t;
  } };

/* ---------- Station 3: Bevisbyggaren ---------- */
const SAME = (a) => `Då har du bara visat det för två <i>lika</i> tal. Två olika tal behöver olika bokstäver, till exempel ${a}.`;
const EXAMPLE = 'Ett exempel visar bara att det stämmer en gång. Ett bevis måste gälla alla tal – därför används bokstäver.';
const PROOFS = [
  { lvl: 1, claim: 'Summan av två udda tal är alltid jämn.', nudge: 'Hur skriver man ett udda tal med en bokstav? Ett udda tal är ett jämnt tal plus 1.',
    steps: ['Ett udda tal är ett jämnt tal plus 1. Kalla talen 2a + 1 och 2b + 1.', 'Summan blir (2a + 1) + (2b + 1) = 2a + 2b + 2.', 'Bryt ut 2: 2a + 2b + 2 = 2(a + b + 1).', 'a + b + 1 är ett heltal, så summan är 2 gånger ett heltal – alltså jämn.'],
    bad: [['Kalla talen 2a + 1 och 2a + 1.', SAME('2a + 1 och 2b + 1')], ['Ett udda tal kan skrivas 2a.', '2a är alltid jämnt. Ett udda tal är ett jämnt tal plus 1: 2a + 1.']] },
  { lvl: 1, claim: 'Summan av ett jämnt och ett udda tal är alltid udda.', nudge: 'Ge det jämna och det udda talet var sin bokstav.',
    steps: ['Kalla det jämna talet 2a och det udda talet 2b + 1.', 'Summan blir 2a + 2b + 1.', 'Skriv om: 2a + 2b + 1 = 2(a + b) + 1.', '2(a + b) är jämnt, och ett jämnt tal plus 1 är udda.'],
    bad: [['Exempel: 2 + 3 = 5, som är udda. Alltså gäller det alltid.', EXAMPLE], ['Summan blir 2a + 2b, som är jämn.', 'Du tappade 1:an från det udda talet. Summan är 2a + 2b + 1.']] },
  { lvl: 1, claim: 'Summan av två heltal i följd är alltid udda.', nudge: 'Om det första talet heter n – vad heter nästa tal?',
    steps: ['Kalla det första talet n. Nästa tal är då n + 1.', 'Summan blir n + (n + 1) = 2n + 1.', '2n är jämnt, eftersom det är 2 gånger ett heltal.', 'Ett jämnt tal plus 1 är udda – alltså är summan udda.'],
    bad: [['Kalla talen n och m.', 'Talen ligger i följd, så de hänger ihop: nästa tal är n + 1. Med n och m vet du inget om hur de hänger ihop.'], ['Summan blir n + n + 1 = 3n.', 'n + n + 1 = 2n + 1. Bara termer med n kan slås ihop: n + n = 2n.']] },
  { lvl: 1, claim: 'Summan av fem heltal i följd är alltid delbar med 5.', nudge: 'Det blir enklast om du kallar talet i mitten för n.',
    steps: ['Kalla mittentalet n. Talen är n − 2, n − 1, n, n + 1 och n + 2.', 'Lägg ihop: (n − 2) + (n − 1) + n + (n + 1) + (n + 2).', 'Minus och plus tar ut varandra: summan blir 5n.', '5n är 5 gånger ett heltal, alltså delbart med 5.'],
    bad: [['Talen är n, n + 1, n + 2, n + 3 och n + 5.', 'Efter n + 3 kommer n + 4. Tal i följd ökar med 1 i taget.'], ['Exempel: 1 + 2 + 3 + 4 + 5 = 15, som är delbart med 5.', EXAMPLE]] },
  { lvl: 1, claim: 'Om man adderar ett jämnt tal till sig självt blir summan delbar med 4.', nudge: 'Ett jämnt tal är 2a. Vad blir 2a + 2a?',
    steps: ['Kalla det jämna talet 2a, där a är ett heltal.', 'Talet plus sig självt: 2a + 2a = 4a.', '4a är 4 gånger ett heltal, alltså delbart med 4.'],
    bad: [['Kalla talen 2a och 2b.', 'Här är det samma tal två gånger – då ska det ha samma namn: 2a + 2a.'], ['2a + 2a = 4a², som är delbart med 4.', 'Vid addition läggs termerna ihop: 2a + 2a = 4a. Kvadrat blir det bara vid multiplikation.']] },
  { lvl: 2, claim: 'Summan av tre heltal i följd är alltid delbar med 3.', nudge: 'Kalla det minsta talet n. Skriv de tre talen och lägg ihop.',
    steps: ['Kalla det minsta talet n. Talen är n, n + 1 och n + 2.', 'Summan blir n + (n + 1) + (n + 2) = 3n + 3.', 'Bryt ut 3: 3n + 3 = 3(n + 1).', 'n + 1 är ett heltal, så summan är 3 gånger ett heltal – delbar med 3.'],
    bad: [['1 + 2 + 3 = 6 och 4 + 5 + 6 = 15 är båda delbara med 3. Alltså gäller det alltid.', 'Två exempel visar inte att det gäller alla tal. Bokstäverna täcker alla fall på en gång.'], ['3n + 3 är delbart med 3 eftersom det slutar på 3.', 'Att ett tal slutar på 3 säger inget om delbarhet (13 är inte delbart med 3). Bryt i stället ut 3: 3(n + 1).']] },
  { lvl: 2, claim: 'Ett udda tal gånger ett udda tal är alltid udda.', nudge: 'Skriv talen som 2a + 1 och 2b + 1 och multiplicera parenteserna.',
    steps: ['Kalla talen 2a + 1 och 2b + 1.', 'Multiplicera: (2a + 1)(2b + 1) = 4ab + 2a + 2b + 1.', 'Bryt ut 2 ur de tre första termerna: 2(2ab + a + b) + 1.', '2(2ab + a + b) är jämnt, och jämnt plus 1 är udda.'],
    bad: [['(2a + 1)(2b + 1) = 4ab + 1.', 'Varje term i den första parentesen ska gånger varje term i den andra: 2a·2b + 2a·1 + 1·2b + 1·1.'], ['Kalla talen 2a + 1 och 2a + 1.', SAME('2a + 1 och 2b + 1')]] },
  { lvl: 2, claim: 'Skillnaden mellan kvadraterna av två heltal i följd är alltid udda.', nudge: 'Talen är n och n + 1. Vad är (n + 1)² utvecklat?',
    steps: ['Kalla talen n och n + 1.', 'Skillnaden är (n + 1)² − n².', '(n + 1)² = n² + 2n + 1, så skillnaden blir 2n + 1.', '2n + 1 är ett jämnt tal plus 1 – alltså udda.'],
    bad: [['(n + 1)² = n² + 1, så skillnaden är 1.', '(n + 1)² = (n + 1)(n + 1) = n² + 2n + 1. Prova n = 3: 4² = 16, men 3² + 1 = 10.'], ['Exempel: 5² − 4² = 9, som är udda. Det stämmer.', EXAMPLE]] },
  { lvl: 2, claim: 'Ett tvåsiffrigt tal plus samma tal baklänges är alltid delbart med 11. (Till exempel 47 + 74 = 121.)', nudge: 'Siffrorna är a och b. Vad är 47 skrivet med tiotal och ental?',
    steps: ['Kalla siffrorna a och b. Talet är 10a + b.', 'Baklänges blir talet 10b + a.', 'Summan är 10a + b + 10b + a = 11a + 11b.', '11a + 11b = 11(a + b), alltså delbart med 11.'],
    bad: [['Talet är ab, alltså a gånger b.', 'I algebra betyder ab att a och b multipliceras. Ett tal med tiotalssiffran a och entalssiffran b är 10a + b – som 47 = 10·4 + 7.'], ['Summan är 10a + b + 10b + a = 20ab.', 'Bara lika termer kan läggas ihop: 10a + a = 11a och b + 10b = 11b.']] },
  { lvl: 2, claim: 'Kvadraten av ett udda tal är alltid udda.', nudge: 'Skriv det udda talet som 2a + 1 och kvadrera.',
    steps: ['Kalla det udda talet 2a + 1.', 'Kvadrera: (2a + 1)² = 4a² + 4a + 1.', 'Bryt ut 2: 4a² + 4a + 1 = 2(2a² + 2a) + 1.', 'Det är ett jämnt tal plus 1 – alltså udda.'],
    bad: [['(2a + 1)² = 4a² + 1.', 'Mittentermen saknas: (2a + 1)² = (2a + 1)(2a + 1) = 4a² + 2a + 2a + 1 = 4a² + 4a + 1.'], ['Kalla det udda talet 2a − 2.', '2a − 2 = 2(a − 1) är jämnt. Ett udda tal är 2a + 1.']] },
  { lvl: 3, claim: 'Ett tvåsiffrigt tal minus samma tal baklänges är alltid delbart med 9. (Till exempel 72 − 27 = 45.)', nudge: 'Talet är 10a + b. Var försiktig med minustecknet framför parentesen.',
    steps: ['Talet är 10a + b och baklänges 10b + a.', 'Skillnaden: (10a + b) − (10b + a) = 10a + b − 10b − a.', 'Förenkla: 9a − 9b = 9(a − b).', 'a − b är ett heltal, så skillnaden är delbar med 9.'],
    bad: [['(10a + b) − (10b + a) = 10a + b − 10b + a = 11a − 9b.', 'Minustecknet före parentesen gäller båda termerna: −(10b + a) = −10b − a.'], ['Skillnaden är alltid 9.', 'Skillnaden är 9(a − b) – en multipel av 9, inte alltid 9: 72 − 27 = 45 = 9·5.']] },
  { lvl: 3, claim: 'Summan av fyra heltal i följd är aldrig delbar med 4.', nudge: 'Lägg ihop n, n + 1, n + 2 och n + 3. Vad blir resten vid division med 4?',
    steps: ['Talen är n, n + 1, n + 2 och n + 3.', 'Summan blir 4n + 6.', 'Skriv om: 4n + 6 = 4(n + 1) + 2.', 'Summan är en multipel av 4 plus 2: resten vid division med 4 är alltid 2 – aldrig 0.'],
    bad: [['4n + 6 är jämnt, alltså inte delbart med 4.', 'Jämna tal kan vara delbara med 4 (som 8). Det som avgör är resten: 4(n + 1) + 2 ger alltid resten 2.'], ['Summan blir 4n + 4 = 4(n + 1).', 'Konstanterna är 0 + 1 + 2 + 3 = 6, inte 4.']] },
  { lvl: 3, claim: 'Kvadraten av ett udda tal minus 1 är alltid delbar med 8.', nudge: '(2a + 1)² − 1 = 4a² + 4a. Bryt ut så mycket du kan. Vad vet du om a(a + 1)?',
    steps: ['Kalla det udda talet 2a + 1. Då är (2a + 1)² − 1 = 4a² + 4a.', 'Bryt ut 4a: 4a² + 4a = 4a(a + 1).', 'a och a + 1 är tal i följd, så ett av dem är jämnt – a(a + 1) är jämnt.', 'Ett jämnt tal är 2k, så 4a(a + 1) = 4 · 2k = 8k, delbart med 8.'],
    bad: [['4a(a + 1) är delbart med 4, och 4 + 4 = 8.', 'Delbart med 4 räcker inte (12 är inte delbart med 8). Den andra faktorn 2 kommer från att a(a + 1) är jämnt.'], ['(2a + 1)² − 1 = 4a².', 'Mittentermen saknas: (2a + 1)² = 4a² + 4a + 1, så minus 1 ger 4a² + 4a.']] },
  { lvl: 3, claim: 'n³ − n är alltid delbart med 6 för heltal n.', nudge: 'Bryt ut n. Känner du igen n² − 1?',
    steps: ['Bryt ut n: n³ − n = n(n² − 1).', 'Konjugatregeln: n² − 1 = (n − 1)(n + 1), så n³ − n = (n − 1)n(n + 1).', 'Det är tre heltal i följd: ett av dem är jämnt och ett av dem är delbart med 3.', 'Produkten är delbar med både 2 och 3, alltså med 6.'],
    bad: [['n³ − n = n².', 'Exponenten minskar inte när man drar bort n. Bryt ut n i stället: n³ − n = n(n² − 1).'], ['2³ − 2 = 6 och 3³ − 3 = 24. Alltså gäller det alltid.', EXAMPLE]] },
  { lvl: 3, claim: '(n + 1)² − (n − 1)² är alltid delbart med 4.', nudge: 'Utveckla båda kvadraterna och dra bort.',
    steps: ['Utveckla: (n + 1)² = n² + 2n + 1 och (n − 1)² = n² − 2n + 1.', 'Skillnaden: (n² + 2n + 1) − (n² − 2n + 1) = 4n.', '4n är 4 gånger ett heltal, alltså delbart med 4.'],
    bad: [['(n − 1)² = n² − 1.', '(n − 1)² = n² − 2n + 1. Prova n = 3: 2² = 4, men 3² − 1 = 8.'], ['(n + 1) − (n − 1) = 2, och 2² = 4.', 'En skillnad mellan kvadrater är inte kvadraten av skillnaden. Prova n = 3: 16 − 4 = 12, inte 4.']] },
];
const BEVIS = { n: 5, learned: 'bevisa påståenden om udda, jämna och delbara tal med variabler – och skilja ett bevis från exempel (MA.7-9.1.1, MA.7-9.2.2).',
  make(level, S) {
    const q = fresh(S, PROOFS.filter((x) => x.lvl === level), (x) => x.claim);
    const t = { level, steps: q.steps, checkLabel: 'Kontrollera beviset',
      hints: [q.nudge, 'Ett bevis går ofta så här: ge talen namn med bokstäver → räkna → skriv om (bryt ut) → säg varför slutsatsen följer.', `Första steget: ”${q.steps[0]}”`],
      why: 'Beviset står nu i rätt ordning ovanför. Läs det en gång till: varje steg följer av det förra, och bokstäverna gör att det gäller alla tal.' };
    let placed = []; let tray = []; let proofBox; let trayBox; let locked = false;
    const cards = [...q.steps.map((s, k) => ({ s, k })), ...q.bad.map(([s, why]) => ({ s, why }))];
    const draw = () => {
      proofBox.innerHTML = placed.length ? '' : '<li class="empty">Tryck på stegen nedan i den ordning de ska stå.</li>';
      for (const c of placed) { const li = el('li'); const b = el('button', 'step placed', esc(c.s)); b.type = 'button'; b.setAttribute('aria-label', 'Ta bort: ' + c.s);
        b.onclick = () => { if (locked) return; placed = placed.filter((x) => x !== c); tray.push(c); draw(); }; li.append(b); proofBox.append(li); }
      trayBox.innerHTML = '';
      for (const c of tray) { const b = el('button', 'step', esc(c.s)); b.type = 'button';
        b.onclick = () => { if (locked) return; tray = tray.filter((x) => x !== c); placed.push(c); draw(); }; trayBox.append(b); }
    };
    t.render = (h) => {
      placed = []; tray = shuffle(cards); locked = false;
      h.insertAdjacentHTML('beforeend', `<p class="claim">Påstående: ”${q.claim}”</p><p class="lbl-top">Ditt bevis</p><ol class="proof"></ol><p class="lbl-top">Steg att välja bland (${q.steps.length} hör till beviset)</p><div class="tray"></div>`);
      proofBox = h.querySelector('.proof'); trayBox = h.querySelector('.tray'); draw();
    };
    t.check = () => {
      if (!placed.length) return { msg: 'Tryck på stegen i den ordning de ska stå i beviset.' };
      const bad = placed.find((c) => c.why); if (bad) return { ok: false, msg: `”${esc(bad.s)}” – ${bad.why}` };
      const wrongAt = placed.findIndex((c, k) => c.k !== k);
      if (wrongAt >= 0) return { ok: false, msg: `Steg ${wrongAt + 1} står på fel plats: varje steg ska bygga på det som redan står ovanför.` };
      if (placed.length < q.steps.length) return { ok: false, msg: `Bra början, men beviset är inte klart: det saknas ${q.steps.length - placed.length === 1 ? 'ett steg' : 'steg'} innan slutsatsen följer.` };
      return { ok: true };
    };
    t.done = () => { locked = true; placed = q.steps.map((s, k) => ({ s, k })); tray = []; draw(); trayBox.previousElementSibling.hidden = true; proofBox.classList.add('solved'); };
    return t;
  } };

/* ---------- Station 4: Motexempeljakten ---------- */
const v1 = (name, opt = {}) => [{ v: name, int: true, ...opt }];
const CLAIMS = [
  { lvl: 1, text: 'Alla primtal är udda.', ce: { n: 2 }, vars: v1('n'), truth: false,
    test: ({ n }) => (!isPrime(n) ? [null, `${N(n)} är inget primtal – påståendet säger inget om det. Testa ett primtal.`] : n % 2 ? [true, `${N(n)} är ett primtal och udda`] : [false, `${N(n)} är ett primtal – och jämnt!`]),
    why: '2 är ett primtal (bara delbart med 1 och 2) och jämnt. Alla andra primtal är udda – men ett enda motexempel räcker.',
    hints: ['Gå igenom de minsta primtalen ett i taget.', 'Ett primtal har exakt två delare: 1 och sig självt. Vilket är det minsta?', 'Testa n = 2.'] },
  { lvl: 1, text: 'Ett heltal som slutar på siffran 3 är alltid delbart med 3.', ce: { n: 13 }, vars: v1('n', { min: 1 }), truth: false,
    test: ({ n }) => (n % 10 !== 3 ? [null, `${N(n)} slutar inte på 3 – testa ett tal som gör det.`] : n % 3 === 0 ? [true, `${N(n)} = 3 · ${N(n / 3)}, delbart med 3`] : [false, `${N(n)} slutar på 3 men är inte delbart med 3`]),
    why: '13 slutar på 3 men 13 / 3 är inget heltal. Delbarhet med 3 beror på siffersumman, inte på sista siffran.',
    hints: ['3 och 33 fungerar. Testa fler tal som slutar på 3.', 'Gå uppåt: 3, 13, 23, 33 … Är alla delbara med 3?', 'Testa n = 13.'] },
  { lvl: 1, text: 'Om du dubblar ett tal blir det alltid större.', ce: { x: 0 }, vars: [{ v: 'x' }], truth: false,
    test: ({ x }) => (2 * x > x ? [true, `2 · ${N(x)} = ${N(2 * x)}, som är större än ${N(x)}`] : [false, `2 · ${N(x)} = ${N(2 * x)}, som inte är större än ${N(x)}`]),
    why: '0 · 2 = 0 är inte större än 0, och 2 · (−3) = −6 är mindre än −3. ”Alla tal” betyder också noll och negativa tal.',
    hints: ['Tänk utanför de positiva talen.', 'Vad händer med noll? Med ett negativt tal?', 'Testa x = 0 eller x = −3.'] },
  { lvl: 1, text: 'Summan av två udda tal är alltid udda.', ce: { a: 1, b: 3 }, vars: [{ v: 'a', int: true }, { v: 'b', int: true }], truth: false,
    test: ({ a, b }) => (Math.abs(a % 2) !== 1 || Math.abs(b % 2) !== 1 ? [null, 'Båda talen ska vara udda.'] : (a + b) % 2 ? [true, `${N(a)} + ${N(b)} = ${N(a + b)}, udda`] : [false, `${N(a)} + ${N(b)} = ${N(a + b)}, jämnt`]),
    why: '1 + 3 = 4 är jämnt. Faktiskt är summan av två udda tal alltid jämn: (2a + 1) + (2b + 1) = 2(a + b + 1).',
    hints: ['Testa två små udda tal.', 'Varje udda tal har en ”1 över”. Vad blir två sådana tillsammans?', 'Testa a = 1 och b = 3.'] },
  { lvl: 1, text: 'När du multiplicerar två tal blir svaret alltid större än båda talen.', ce: { a: 0.5, b: 4 }, vars: [{ v: 'a' }, { v: 'b' }], truth: false,
    test: ({ a, b }) => (a * b > a && a * b > b ? [true, `${N(a)} · ${N(b)} = ${N(a * b)}, större än båda`] : [false, `${N(a)} · ${N(b)} = ${N(a * b)}, inte större än båda`]),
    why: '1 · 5 = 5 är inte större än 5, och 0,5 · 4 = 2 är mindre än 4. Multiplikation med tal mellan 0 och 1 gör mindre.',
    hints: ['Vilka tal gör inte något större när man multiplicerar med dem?', 'Testa med 1, med 0 eller med ett tal mellan 0 och 1.', 'Testa a = 0,5 och b = 4.'] },
  { lvl: 1, text: 'Summan av två jämna tal är alltid jämn.', vars: [{ v: 'a', int: true }, { v: 'b', int: true }], truth: true,
    test: ({ a, b }) => (a % 2 || b % 2 ? [null, 'Båda talen ska vara jämna.'] : [true, `${N(a)} + ${N(b)} = ${N(a + b)}, jämnt`]),
    reasons: ['Jämna tal är 2a och 2b, och 2a + 2b = 2(a + b) är 2 gånger ett heltal.', ['Jag har testat många par och alla blev jämna.', 'Många exempel är fortfarande inte alla tal.'], ['Det stämmer eftersom 2 + 2 = 4.', 'Ett exempel bevisar inget om alla tal.']],
    why: '2a + 2b = 2(a + b): summan är 2 gånger ett heltal, alltså jämn – för alla jämna tal.',
    hints: ['Får du något motexempel? Om inte – kanske det alltid stämmer.', 'Skriv jämna tal med bokstäver: 2a och 2b.', 'Lägg ihop: 2a + 2b = 2(a + b).'] },
  { lvl: 1, text: 'Produkten av två heltal i följd är alltid jämn.', vars: v1('n'), truth: true,
    test: ({ n }) => [true, `${N(n)} · ${N(n + 1)} = ${N(n * (n + 1))}, jämnt`],
    reasons: ['Av två tal i följd är ett jämnt, och ett jämnt tal gånger ett heltal är jämnt.', ['Udda gånger jämnt kan bli vad som helst.', 'Udda gånger jämnt är alltid jämnt: 2a · b = 2(ab).'], ['n(n + 1) = n² + 1, som är jämnt.', 'n(n + 1) = n² + n. Och n² + 1 är inte alltid jämnt (2² + 1 = 5).']],
    why: 'Ett av talen n och n + 1 är jämnt, alltså 2k. Då är produkten 2k gånger ett heltal – jämn.',
    hints: ['Testa några n. Hittar du något udda svar?', 'Två tal i följd: det ena är udda – och det andra?', 'Ett jämnt tal gånger vad som helst …'] },
  { lvl: 2, text: 'Kvadraten av ett tal är alltid större än talet.', ce: { x: 0.5 }, vars: [{ v: 'x' }], truth: false,
    test: ({ x }) => (x * x > x ? [true, `${N(x)}² = ${N(x * x)}, större än ${N(x)}`] : [false, `${N(x)}² = ${N(x * x)}, inte större än ${N(x)}`]),
    why: '1² = 1 är inte större än 1, och 0,5² = 0,25 är mindre än 0,5. För alla tal mellan 0 och 1 blir kvadraten mindre.',
    hints: ['Stora tal fungerar. Testa små.', 'Vad händer med 1, med 0 och med tal mellan 0 och 1?', 'Testa x = 0,5.'] },
  { lvl: 2, text: 'Summan av tre heltal i följd är alltid delbar med 6.', ce: { n: 2 }, vars: v1('n'), truth: false,
    test: ({ n }) => { const s = 3 * n + 3; return s % 6 === 0 ? [true, `${N(n)} + ${N(n + 1)} + ${N(n + 2)} = ${N(s)}, delbart med 6`] : [false, `${N(n)} + ${N(n + 1)} + ${N(n + 2)} = ${N(s)}, inte delbart med 6`]; },
    why: '2 + 3 + 4 = 9 är inte delbart med 6. Summan är 3(n + 1): delbar med 3 alltid, med 6 bara när n + 1 är jämnt.',
    hints: ['1 + 2 + 3 = 6 fungerar. Testa nästa start.', 'Summan är 3n + 3 = 3(n + 1). När är den delbar med 6?', 'Testa n = 2.'] },
  { lvl: 2, text: 'Om a² = b² så är a = b.', ce: { a: 3, b: -3 }, vars: [{ v: 'a' }, { v: 'b' }], truth: false,
    test: ({ a, b }) => (a * a !== b * b ? [null, `${N(a)}² = ${N(a * a)} och ${N(b)}² = ${N(b * b)} är olika – välj a och b med samma kvadrat.`] : a === b ? [true, `a = b = ${N(a)}`] : [false, `${N(a)}² = ${N(b)}² = ${N(a * a)}, men ${N(a)} ≠ ${N(b)}`]),
    why: '3² = 9 och (−3)² = 9, men 3 ≠ −3. Två tal kan ha samma kvadrat utan att vara lika.',
    hints: ['Vilka tal har kvadraten 9?', 'Ett negativt tal gånger sig självt blir positivt.', 'Testa a = 3 och b = −3.'] },
  { lvl: 2, text: 'Ett tal som är delbart med både 4 och 6 är delbart med 24.', ce: { n: 12 }, vars: v1('n', { min: 1 }), truth: false,
    test: ({ n }) => (n % 4 || n % 6 ? [null, `${N(n)} är inte delbart med både 4 och 6 – testa ett som är det.`] : n % 24 ? [false, `${N(n)} är delbart med 4 och 6 men inte med 24`] : [true, `${N(n)} = 24 · ${N(n / 24)}`]),
    why: '12 är delbart med 4 och med 6 men inte med 24. 4 och 6 har den gemensamma faktorn 2 – man får inte bara multiplicera dem.',
    hints: ['Vilket är det minsta talet som är delbart med både 4 och 6?', 'Lista: 4, 8, 12 … och 6, 12 … Vilket kommer först i båda?', 'Testa n = 12.'] },
  { lvl: 2, text: 'Summan av tre heltal i följd är alltid delbar med 3.', vars: v1('n'), truth: true,
    test: ({ n }) => [true, `${N(n)} + ${N(n + 1)} + ${N(n + 2)} = ${N(3 * n + 3)} = 3 · ${N(n + 1)}`],
    reasons: ['n + (n + 1) + (n + 2) = 3n + 3 = 3(n + 1), alltid 3 gånger ett heltal.', ['Ett av de tre talen är alltid delbart med 3, därför är summan det också.', 'Att ett tal i summan är delbart med 3 räcker inte: 3 + 4 + 7 = 14. Det som avgör är summan 3(n + 1).'], ['1 + 2 + 3 = 6 och 6 är delbart med 3.', 'Ett exempel bevisar inget om alla tal.']],
    why: 'Summan är 3n + 3 = 3(n + 1) – alltid 3 gånger ett heltal.',
    hints: ['Hittar du något motexempel?', 'Skriv talen n, n + 1, n + 2 och lägg ihop.', '3n + 3 – kan du bryta ut något?'] },
  { lvl: 2, text: 'n² − n är alltid jämnt för heltal n.', vars: v1('n'), truth: true,
    test: ({ n }) => [true, `${N(n)}² − ${N(n)} = ${N(n * n - n)}, jämnt`],
    reasons: ['n² − n = n(n − 1): två tal i följd, och ett av dem är jämnt.', ['n² och n är alltid båda jämna.', 'Inte för udda n: 3² = 9 och 3 är udda. Men skillnaden av två udda tal är jämn – och n(n − 1) visar det för alla n.'], ['Kvadrattal är alltid jämna.', '9 och 25 är kvadrattal och udda.']],
    why: 'n² − n = n(n − 1), produkten av två tal i följd – ett av dem är jämnt.',
    hints: ['Testa några udda och jämna n.', 'Bryt ut n ur n² − n.', 'n(n − 1) – vad vet du om två tal i följd?'] },
  { lvl: 2, text: '6k + 1 är ett primtal för alla positiva heltal k.', ce: { k: 4 }, vars: v1('k', { min: 1, max: 100000 }), truth: false,
    test: ({ k }) => { const v = 6 * k + 1; const f = factor(v); return f ? [false, `6 · ${N(k)} + 1 = ${N(v)} = ${f[0]} · ${N(f[1])}, inget primtal`] : [true, `6 · ${N(k)} + 1 = ${N(v)}, ett primtal`]; },
    why: 'k = 4 ger 25 = 5 · 5. Alla primtal över 3 har formen 6k ± 1 – men alla sådana tal är inte primtal.',
    hints: ['k = 1, 2, 3 ger primtal. Fortsätt.', 'Gå uppåt ett k i taget och kontrollera med små delare: 5, 7 …', 'Testa k = 4.'] },
  { lvl: 2, text: 'Summan av fyra heltal i följd är alltid delbar med 4.', ce: { n: 1 }, vars: v1('n'), truth: false,
    test: ({ n }) => { const s = 4 * n + 6; return s % 4 === 0 ? [true, `summan ${N(s)} är delbar med 4`] : [false, `${N(n)} + ${N(n + 1)} + ${N(n + 2)} + ${N(n + 3)} = ${N(s)}, inte delbart med 4`]; },
    why: '1 + 2 + 3 + 4 = 10. Summan är alltid 4n + 6 = 4(n + 1) + 2 – resten är alltid 2, så det stämmer aldrig.',
    hints: ['Testa vilket n som helst.', 'Vad blir n + (n + 1) + (n + 2) + (n + 3)?', 'Testa n = 1.'] },
  { lvl: 2, text: '2ⁿ + 1 är ett primtal för alla positiva heltal n.', ce: { n: 3 }, vars: v1('n', { min: 1, max: 40 }), truth: false,
    test: ({ n }) => { const v = 2 ** n + 1; const f = factor(v); return f ? [false, `2^${n} + 1 = ${N(v)} = ${N(f[0])} · ${N(f[1])}, inget primtal`] : [true, `2^${n} + 1 = ${N(v)}, ett primtal`]; },
    why: 'n = 3 ger 2³ + 1 = 9 = 3 · 3. (Faktiskt: när n är udda är 2ⁿ + 1 delbart med 3.)',
    hints: ['n = 1 och n = 2 ger primtal. Fortsätt.', 'Räkna 2ⁿ: 2, 4, 8, 16 … och lägg till 1.', 'Testa n = 3.'] },
  { lvl: 2, text: 'Ett tal är delbart med 8 om summan av dess siffror är delbar med 8.', ce: { n: 17 }, vars: v1('n', { min: 1 }), truth: false,
    test: ({ n }) => { const ds = String(Math.abs(n)).split('').reduce((a, c) => a + Number(c), 0); return ds % 8 ? [null, `Siffersumman av ${N(n)} är ${ds} – inte delbar med 8. Testa ett tal vars siffersumma är det.`] : n % 8 ? [false, `Siffersumman är ${ds}, men ${N(n)} är inte delbart med 8`] : [true, `Siffersumman är ${ds} och ${N(n)} = 8 · ${N(n / 8)}`]; },
    why: '17 har siffersumman 8 men är inte delbart med 8. Siffersumman fungerar för 3 och 9 – inte för 8.',
    hints: ['Vilka tvåsiffriga tal har siffersumman 8?', '8 + 0, 7 + 1, 6 + 2, 1 + 7 … Är 17 delbart med 8?', 'Testa n = 17.'] },
  { lvl: 3, text: 'n² + n + 41 är ett primtal för alla positiva heltal n.', ce: { n: 40 }, vars: v1('n', { min: 1, max: 10000 }), truth: false,
    test: ({ n }) => { const v = n * n + n + 41; const f = factor(v); return f ? [false, `${N(n)}² + ${N(n)} + 41 = ${N(v)} = ${N(f[0])} · ${N(f[1])}, inget primtal`] : [true, `${N(n)}² + ${N(n)} + 41 = ${N(v)}, ett primtal`]; },
    why: 'n = 40 ger 40² + 40 + 41 = 40 · 41 + 41 = 41 · 41 = 1 681. Formeln ger primtal för n = 1 till 39 – därför är den så lurig. (n = 41 fungerar också.)',
    hints: ['Små tal ger primtal. Leta inte på måfå – tänk.', 'Om alla tre termerna är delbara med 41, är summan det också. Vilket n gör det?', 'Testa n = 40: 40² + 40 = 40 · 41.'] },
  { lvl: 3, text: 'n² − n + 11 är ett primtal för alla positiva heltal n.', ce: { n: 11 }, vars: v1('n', { min: 1, max: 10000 }), truth: false,
    test: ({ n }) => { const v = n * n - n + 11; const f = factor(v); return f ? [false, `${N(n)}² − ${N(n)} + 11 = ${N(v)} = ${N(f[0])} · ${N(f[1])}, inget primtal`] : [true, `${N(n)}² − ${N(n)} + 11 = ${N(v)}, ett primtal`]; },
    why: 'n = 11 ger 121 − 11 + 11 = 121 = 11 · 11. Formeln ger primtal för n = 1 till 10.',
    hints: ['n = 1 till 10 ger primtal. Leta efter ett n som gör alla termer delbara med samma tal.', 'Termen 11 är delbar med 11. När är n² − n det också?', 'Testa n = 11.'] },
  { lvl: 3, text: '2ⁿ − 1 är ett primtal när n är ett primtal.', ce: { n: 11 }, vars: v1('n', { min: 2, max: 31 }), truth: false,
    test: ({ n }) => { if (!isPrime(n)) return [null, `${n} är inget primtal – påståendet gäller bara primtal n.`]; const v = 2 ** n - 1; const f = factor(v); return f ? [false, `2^${n} − 1 = ${N(v)} = ${N(f[0])} · ${N(f[1])}, inget primtal`] : [true, `2^${n} − 1 = ${N(v)}, ett primtal`]; },
    why: 'n = 11 ger 2¹¹ − 1 = 2 047 = 23 · 89. För n = 2, 3, 5 och 7 blir det primtal (3, 7, 31, 127) – mönstret håller inte.',
    hints: ['Testa primtalen i ordning: 2, 3, 5, 7 …', 'Ge inte upp efter fyra lyckade test – fortsätt med nästa primtal.', 'Testa n = 11.'] },
  { lvl: 3, text: 'Produkten av fyra heltal i följd plus 1 är alltid ett kvadrattal.', vars: v1('n', { min: -1000, max: 1000 }), truth: true,
    test: ({ n }) => { const v = n * (n + 1) * (n + 2) * (n + 3) + 1; const r = Math.round(Math.sqrt(v)); return [r * r === v, `${N(n)} · ${N(n + 1)} · ${N(n + 2)} · ${N(n + 3)} + 1 = ${N(v)}${r * r === v ? ` = ${N(r)}²` : ''}`]; },
    reasons: ['n(n + 3) och (n + 1)(n + 2) skiljer sig med 2. Kalla dem m − 1 och m + 1: (m − 1)(m + 1) + 1 = m².', ['Jag testade n = 1, 2 och 3 och fick 25, 121 och 361.', 'Tre exempel är inget bevis.'], ['Produkten av fyra tal i följd är ett kvadrattal, och plus 1 ändrar inget.', '1 · 2 · 3 · 4 = 24 är inget kvadrattal.']],
    why: 'n(n + 3) = n² + 3n och (n + 1)(n + 2) = n² + 3n + 2. Med m = n² + 3n + 1 är produkten (m − 1)(m + 1) = m² − 1, så plus 1 ger m².',
    hints: ['Testa några n – vilket tal kvadreras?', 'Para ihop det yttersta och det innersta paret: n(n + 3) och (n + 1)(n + 2).', 'De två produkterna skiljer sig med 2 – kalla dem m − 1 och m + 1.'] },
  { lvl: 3, text: 'n³ − n är alltid delbart med 6.', vars: v1('n', { min: -10000, max: 10000 }), truth: true,
    test: ({ n }) => [true, `${N(n)}³ − ${N(n)} = ${N(n ** 3 - n)} = 6 · ${N((n ** 3 - n) / 6)}`],
    reasons: ['n³ − n = (n − 1)n(n + 1): tre tal i följd, där ett är jämnt och ett är delbart med 3.', ['n³ − n = n², och n² är delbart med 6.', 'n³ − n är inte n², och 4 är inte delbart med 6.'], ['n³ och n är båda delbara med 6.', 'Inte för n = 1: 1 är inte delbart med 6.']],
    why: 'n³ − n = n(n² − 1) = (n − 1)n(n + 1). Bland tre tal i följd finns ett jämnt och ett delbart med 3 – produkten är delbar med 6.',
    hints: ['Hittar du något motexempel?', 'Bryt ut n och använd konjugatregeln.', '(n − 1)n(n + 1) – vad vet du om tre tal i följd?'] },
  { lvl: 3, text: 'Om p är ett primtal större än 3 så är p² − 1 delbart med 24.', vars: v1('p', { min: 1, max: 100000 }), truth: true,
    test: ({ p }) => (!isPrime(p) || p <= 3 ? [null, `${N(p)} är inget primtal större än 3 – testa ett som är det.`] : [true, `${N(p)}² − 1 = ${N(p * p - 1)} = 24 · ${N((p * p - 1) / 24)}`]),
    reasons: ['p² − 1 = (p − 1)(p + 1): två jämna tal i följd ger faktorn 8, och ett av p − 1, p, p + 1 är delbart med 3 – inte p.', ['p² − 1 = (p − 1)², och det är delbart med 24.', 'p² − 1 = (p − 1)(p + 1), inte (p − 1)². Prova p = 5: 24, men 4² = 16.'], ['5² − 1 = 24, så det stämmer.', 'Ett exempel bevisar inget om alla primtal.']],
    why: '(p − 1)(p + 1) är två jämna tal i följd – det ena delbart med 4 – så produkten har faktorn 8. Bland p − 1, p, p + 1 är ett delbart med 3, och det är inte primtalet p. 8 · 3 = 24.',
    hints: ['Testa 5, 7, 11, 13 …', 'Skriv p² − 1 som en produkt (konjugatregeln).', 'p − 1 och p + 1 är båda jämna – och ett av tre tal i följd är delbart med 3.'] },
  { lvl: 3, text: 'n² + 1 är aldrig delbart med 3, för heltal n.', vars: v1('n', { min: -100000, max: 100000 }), truth: true,
    test: ({ n }) => [true, `${N(n)}² + 1 = ${N(n * n + 1)}, ger resten ${(n * n + 1) % 3} vid division med 3`],
    reasons: ['Ett heltal är 3k, 3k + 1 eller 3k + 2. Kvadraten ger resten 0, 1 eller 1 vid division med 3, så n² + 1 ger resten 1 eller 2.', ['n² + 1 är alltid udda.', 'Inte för udda n: 3² + 1 = 10. Och udda tal kan vara delbara med 3.'], ['Jag testade n = 1 till 10.', 'Tio exempel är inget bevis.']],
    why: 'Dela upp i fall efter resten vid division med 3: (3k)² ger resten 0, (3k + 1)² och (3k + 2)² ger resten 1. Plus 1 blir resten 1 eller 2 – aldrig 0.',
    hints: ['Hittar du något motexempel?', 'Titta på resten vid division med 3. Vilka rester kan en kvadrat ha?', 'Gå igenom n = 3k, 3k + 1 och 3k + 2.'] },
];
const MOTEX = { n: 5, learned: 'pröva ett påstående med exempel, fälla det med ett motexempel och förklara varför ett påstående alltid gäller (MA.7-9.1.1, MA.7-9.6.1).',
  make(level, S) {
    const c = fresh(S, CLAIMS.filter((x) => x.lvl === level), (x) => x.text);
    const t = { level, claim: c, hints: c.hints, why: c.why };
    t.render = (h, api) => {
      const vals = Object.fromEntries(c.vars.map((v) => [v.v, ''])); let act = c.vars[0].v; let found = null; let tests = 0; let stage = 'test';
      const log = []; const names = c.vars.map((v) => v.v).join(' och '); const rule = c.vars[0].int ? `${names} ${c.vars.length > 1 ? 'är heltal' : 'är ett heltal'}` : 'decimaltal och negativa tal går bra';
      h.insertAdjacentHTML('beforeend', `<p class="claim">”${c.text}”</p><p class="lbl-top">Labbet: välj ${c.vars.length > 1 ? 'tal' : 'ett tal'} och testa (${rule}).</p>
        <div class="vars">${c.vars.map((v) => `<button type="button" class="var" data-v="${v.v}"><span>${v.v} =</span><output></output></button>`).join('')}</div>
        <div class="keys n7"></div><div class="row lab"><button type="button" class="secondary test">Testa</button></div><ul class="log" aria-live="polite"></ul>
        <p class="lbl-top">Ditt beslut</p><div class="row decide"><button type="button" class="primary yes">Det stämmer alltid</button><button type="button" class="primary no">Falskt – jag har ett motexempel</button></div><div class="why-box"></div>`);
      const vb = [...h.querySelectorAll('.var')]; const logBox = h.querySelector('.log');
      const draw = () => vb.forEach((b) => { b.querySelector('output').textContent = vals[b.dataset.v] || '?'; b.setAttribute('aria-pressed', String(b.dataset.v === act)); b.setAttribute('aria-label', `${b.dataset.v} = ${vals[b.dataset.v] || 'inget än'}`); });
      vb.forEach((b) => { b.onclick = () => { act = b.dataset.v; draw(); }; });
      const press = (k) => { if (stage !== 'test') return; let s = vals[act]; if (k === '⌫') s = s.slice(0, -1); else if (k === 'C') s = ''; else if (s.length < 9) s += k; vals[act] = s; draw(); };
      const keys = h.querySelector('.keys');
      for (const k of ['1', '2', '3', '4', '5', '6', '⌫', '7', '8', '9', '0', '−', ',', 'C']) {
        const b = el('button', k === '⌫' || k === 'C' ? 'k-fn' : '', k); b.type = 'button'; b.setAttribute('aria-label', { '⌫': 'Sudda', C: 'Rensa', '−': 'minus', ',': 'komma' }[k] || k); b.onclick = () => press(k); keys.append(b);
      }
      const runTest = () => {
        if (stage !== 'test') return;
        const nums = {};
        for (const v of c.vars) {
          const x = parseNum(vals[v.v]); if (Number.isNaN(x)) { api.submit({ msg: `Skriv ett tal för ${v.v} först.` }); act = v.v; draw(); return; }
          if (v.int && !Number.isInteger(x)) { api.submit({ msg: `${v.v} ska vara ett heltal här.` }); return; }
          if (v.min !== undefined && x < v.min) { api.submit({ msg: `Välj ${v.v} minst ${v.min} här.` }); return; }
          if (Math.abs(x) > (v.max ?? 1000000)) { api.submit({ msg: `Välj ett mindre ${v.v} (högst ${N(v.max ?? 1000000)}).` }); return; }
          nums[v.v] = x;
        }
        const [ok, line] = c.test(nums); tests++;
        const label = c.vars.map((v) => `${v.v} = ${N(nums[v.v])}`).join(', ');
        if (ok === false) found = label;
        log.unshift(`<li class="${ok === false ? 'ce' : ok ? 'holds' : 'void'}">${label}: ${line} – <b>${ok === false ? 'motexempel ✗' : ok ? 'stämmer ✓' : 'gäller inte här'}</b></li>`);
        logBox.innerHTML = log.slice(0, 4).join(''); api.submit({ msg: '' });
      };
      h.querySelector('.test').onclick = runTest;
      KEYS = (e) => { const map = { '-': '−', '.': ',' }; const k = map[e.key] || e.key;
        if (e.key === 'Enter') { if (!(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); runTest(); } return; }
        if (e.key === 'Backspace') { e.preventDefault(); press('⌫'); return; } if (/^[0-9−,]$/.test(k)) { e.preventDefault(); press(k); } };
      const why = h.querySelector('.why-box');
      h.querySelector('.no').onclick = () => {
        if (stage === 'closed') return;
        if (!found) { api.submit({ msg: c.truth ? 'Du har inget motexempel än. Testa fler tal – eller fundera på om det kanske alltid stämmer.' : 'Hitta ett motexempel först: testa tal i labbet tills påståendet inte stämmer.' }); return; }
        api.submit({ ok: true, msg: `Motexemplet ${found} fäller påståendet.` });
      };
      h.querySelector('.yes').onclick = () => {
        if (stage === 'closed') return;
        if (!c.truth) { api.submit({ ok: false, msg: found ? `Du har ju själv hittat ett motexempel (${found}) – ett räcker för att påståendet är falskt.` : `Att det stämmer för ${tests ? 'talen du testat' : 'några tal'} bevisar inte att det alltid stämmer. Det finns ett motexempel – leta vidare.` }); return; }
        if (stage === 'why') return; stage = 'why';
        why.innerHTML = '<p class="question">Bra. Men varför stämmer det alltid? Välj förklaringen som är ett bevis.</p>';
        t.ch = choiceTask(why, c.reasons, api.submit);
      };
      t.lock = () => { stage = 'closed'; h.querySelectorAll('.decide button, .var').forEach((b) => { b.disabled = true; }); h.querySelector('.keys').hidden = true; h.querySelector('.lab').hidden = true; };
      draw();
    };
    t.done = (ok) => { t.lock(); t.ch?.lock(!ok); };
    return t;
  } };

/* ---------- Station 5: Bildbevis ---------- */
function oddSVG(n) {
  let b = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const m = Math.max(x, y); b += `<rect x="${x + 0.05}" y="${n - 1 - y + 0.05}" width=".9" height=".9" rx=".12" fill="${m % 2 ? '#e0663a' : '#4f6fd8'}"/>`; }
  for (let m = 0; m < n; m++) b += `<text x="${m + 0.5}" y="${n - 1 - m + 0.68}" text-anchor="middle" font-size=".5" font-weight="700" fill="#fff">${2 * m + 1}</text>`;
  return `<svg class="fig model-svg" viewBox="-0.2 -0.2 ${n + 0.4} ${n + 0.4}" role="img" aria-label="En kvadrat ${n} gånger ${n} byggd av udda antal rutor: 1, 3, 5 och så vidare">${b}</svg>`;
}
function stairSVG(n, copy) {
  let b = '';
  for (let x = 0; x < n; x++) {
    for (let y = n - x; y <= n; y++) b += `<rect x="${x + 0.05}" y="${y + 0.05}" width=".9" height=".9" rx=".12" fill="#4f6fd8"/>`;
    if (copy) for (let y = 0; y < n - x; y++) b += `<rect x="${x + 0.05}" y="${y + 0.05}" width=".9" height=".9" rx=".12" fill="#e0663a"/>`;
  }
  return `<svg class="fig model-svg" viewBox="-0.2 -0.2 ${n + 0.4} ${n + 1.4}" role="img" aria-label="En trappa med 1 till ${n} rutor${copy ? ' och en kopia upp och ner som tillsammans bildar en rektangel' : ''}">${b}</svg>`;
}
const sumList = (a) => (a.length <= 6 ? a.join(' + ') : `${a.slice(0, 3).join(' + ')} + … + ${a[a.length - 1]}`);
function bildModel(box, kind, n0, onChange) {
  let n = n0; let copy = false; let k = kind || 'odd';
  box.innerHTML = `${kind ? '' : '<div class="tabs" role="tablist"><button type="button" role="tab" data-k="odd">Udda tal</button><button type="button" role="tab" data-k="stair">Trappan</button></div>'}
    <div class="model"></div><div class="stepper"><button type="button" class="icon minus" aria-label="Mindre n">−</button><span class="lab"></span><button type="button" class="icon plus" aria-label="Större n">+</button><button type="button" class="secondary copy">Lägg till en kopia</button></div><p class="eq"></p>`;
  const draw = () => {
    box.querySelectorAll('[data-k]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.k === k)));
    const cb = box.querySelector('.copy'); cb.hidden = k !== 'stair'; cb.textContent = copy ? 'Ta bort kopian' : 'Lägg till en kopia'; cb.setAttribute('aria-pressed', String(copy));
    box.querySelector('.lab').innerHTML = `n = <b>${n}</b>`;
    if (k === 'odd') {
      box.querySelector('.model').innerHTML = oddSVG(n);
      box.querySelector('.eq').innerHTML = `${sumList(Array.from({ length: n }, (_, i) => 2 * i + 1))} = <b>${n * n}</b> = ${n}²`;
    } else {
      box.querySelector('.model').innerHTML = stairSVG(n, copy);
      const s = sumList(Array.from({ length: n }, (_, i) => i + 1));
      box.querySelector('.eq').innerHTML = copy ? `Två trappor = en rektangel ${n} · ${n + 1} = ${n * (n + 1)}.<br>En trappa: ${s} = ${n * (n + 1)}/2 = <b>${T(n)}</b>` : `${s} = <b>${T(n)}</b>`;
    }
    onChange?.();
  };
  box.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { k = b.dataset.k; draw(); }; });
  box.querySelector('.minus').onclick = () => { if (n > 1) n--; draw(); };
  box.querySelector('.plus').onclick = () => { if (n < 10) n++; draw(); };
  box.querySelector('.copy').onclick = () => { copy = !copy; draw(); };
  draw();
}
const odds = (a, b) => `${2 * a + 1} + ${2 * a + 3} + … + ${2 * b - 1}`;
const BILD = { n: 6, learned: 'se och förklara varför 1 + 3 + 5 + … blir en kvadrat och varför 1 + 2 + … + n = n(n + 1)/2 – och använda det för stora summor (MA.7-9.2.4, MA.7-9.6.1).',
  explore() { bildModel($('bild-intro').querySelector('.card'), null, 4); },
  make(level, S) {
    const kinds = { 1: ['oddSum', 'oddCount', 'triSmall'], 2: ['triBig', 'oddLast', 'even'], 3: ['oddWindow', 'triWindow', 'triBack', 'oddMinusEven'] }[level];
    const kind = fresh(S, kinds, (x) => 'B' + x);
    let q; let ans; let model; let why; let h3; let traps = [];
    if (kind === 'oddSum') { const k = rnd(6, 15); q = `1 + 3 + 5 + … + ${2 * k - 1} = ?`; ans = k * k; traps = [[(2 * k - 1) ** 2, `Kvadratens sida är antalet udda tal (${k}), inte det sista talet.`]]; model = 'odd'; why = `Det finns ${k} udda tal (det sista är 2 · ${k} − 1). De bildar en kvadrat ${k} · ${k} = ${k * k}.`; h3 = `Det sista talet ${2 * k - 1} = 2 · ${k} − 1. Hur stor blir kvadraten?`; }
    if (kind === 'oddCount') { const k = rnd(9, 30); q = `Hur många udda tal finns det i summan 1 + 3 + 5 + … + ${2 * k - 1}?`; ans = k; traps = [[2 * k - 1, 'Det är det sista talet, inte hur många tal det finns.'], [k - 1, 'Räkna med det första talet också: 1 är udda tal nummer 1.']]; model = 'odd'; why = `Udda tal nummer m är 2m − 1. 2m − 1 = ${2 * k - 1} ger m = ${k}.`; h3 = `Lös 2m − 1 = ${2 * k - 1}.`; }
    if (kind === 'triSmall') { const k = rnd(8, 15); q = `1 + 2 + 3 + … + ${k} = ?`; ans = T(k); traps = [[k * (k + 1), 'Du räknade hela rektangeln – en trappa är bara hälften.'], [k * k / 2, `Rektangeln är ${k} · ${k + 1}, inte ${k} · ${k}.`]]; model = 'stair'; why = `Två trappor bildar en rektangel ${k} · ${k + 1} = ${k * (k + 1)}. En trappa är hälften: ${T(k)}.`; h3 = `${k} · ${k + 1} / 2 = ?`; }
    if (kind === 'triBig') { const k = pick([20, 24, 30, 40, 50, 60, 80, 100]); q = `1 + 2 + 3 + … + ${k} = ?`; ans = T(k); traps = [[k * (k + 1), 'Du räknade hela rektangeln – en trappa är bara hälften.'], [k * k / 2, `Rektangeln är ${k} · ${k + 1}, inte ${k} · ${k}.`]]; model = 'stair'; why = `n(n + 1)/2 med n = ${k}: ${k} · ${k + 1} / 2 = ${N(T(k))}.`; h3 = `${k} · ${k + 1} / 2 = ?`; }
    if (kind === 'oddLast') { const k = rnd(9, 25); q = `1 + 3 + 5 + … + x = ${k * k}. Vilket är det sista talet x?`; ans = 2 * k - 1; traps = [[k, `${k} är antalet udda tal. Vilket är det ${k}:e udda talet?`]]; model = 'odd'; why = `${k * k} = ${k}², så summan har ${k} udda tal. Det ${k}:e udda talet är 2 · ${k} − 1 = ${2 * k - 1}.`; h3 = `${k * k} = ${k}². Hur många udda tal är det då – och vilket är det sista?`; }
    if (kind === 'even') { const k = rnd(10, 30); q = `2 + 4 + 6 + … + ${2 * k} = ?`; ans = k * (k + 1); traps = [[T(k), 'Det är 1 + 2 + … + ' + k + '. Varje term här är dubbelt så stor.'], [T(2 * k), 'Det är alla tal upp till ' + 2 * k + ', inte bara de jämna.']]; model = 'stair'; why = `Varje term är 2 gånger: 2(1 + 2 + … + ${k}) = 2 · ${k} · ${k + 1} / 2 = ${k} · ${k + 1} = ${N(k * (k + 1))}.`; h3 = `2 + 4 + … + ${2 * k} = 2 · (1 + 2 + … + ${k}).`; }
    if (kind === 'oddWindow') { const a = rnd(4, 9); const b = a + rnd(5, 12); q = `${odds(a, b)} = ?`; ans = b * b - a * a; traps = [[b * b, 'Glöm inte att dra bort de udda talen före det första.'], [b * b - (a + 1) * (a + 1), `Du tog bort ett tal för mycket: före ${2 * a + 1} finns ${a} udda tal.`]]; model = 'odd'; why = `Alla udda tal upp till ${2 * b - 1} ger ${b}² = ${b * b}. Ta bort de ${a} första (upp till ${2 * a - 1}): ${a}² = ${a * a}. ${b * b} − ${a * a} = ${N(ans)}.`; h3 = `1 + 3 + … + ${2 * b - 1} = ${b}². Vilka tal ska bort?`; }
    if (kind === 'triWindow') { const [a, b] = pick([[10, 30], [20, 40], [25, 50], [30, 60], [50, 100], [40, 80]]); q = `${a + 1} + ${a + 2} + ${a + 3} + … + ${b} = ?`; ans = T(b) - T(a); traps = [[T(b), `Det är hela summan från 1. Talen 1 till ${a} ska bort.`], [T(b) - T(a + 1), `Du tog bort ett tal för mycket: ${a + 1} ska vara med.`]]; model = 'stair'; why = `1 + … + ${b} = ${N(T(b))}. Ta bort 1 + … + ${a} = ${N(T(a))}. Kvar: ${N(ans)}.`; h3 = `Räkna 1 + 2 + … + ${b} och dra bort 1 + 2 + … + ${a}.`; }
    if (kind === 'triBack') { const k = rnd(15, 40); q = `1 + 2 + 3 + … + n = ${N(T(k))}. Vad är n?`; ans = k; traps = [[k + 1, `1 + 2 + … + ${k + 1} = ${N(T(k + 1))} – ett steg för långt.`], [k - 1, `1 + 2 + … + ${k - 1} = ${N(T(k - 1))} – ett steg för kort.`]]; model = 'stair'; why = `n(n + 1)/2 = ${N(T(k))} ger n(n + 1) = ${N(2 * T(k))} = ${k} · ${k + 1}, alltså n = ${k}.`; h3 = `n(n + 1) = ${N(2 * T(k))}. Vilka två tal i följd har den produkten? Pröva n nära √${N(2 * T(k))}.`; }
    if (kind === 'oddMinusEven') { const k = pick([10, 20, 25, 50, 100]); q = `(1 + 3 + 5 + … + ${2 * k - 1}) − (2 + 4 + 6 + … + ${2 * k}) = ?`; ans = -k; traps = [[k, 'Kolla tecknet: vilken summa är störst?']]; model = 'odd'; why = `De udda talen ger ${k}² = ${N(k * k)}, de jämna ${k} · ${k + 1} = ${N(k * (k + 1))}. Skillnaden är −${k}. (Eller: varje jämnt tal är 1 större än udda talet före – ${k} par ger −${k}.)`; h3 = `Para ihop: 1 − 2, 3 − 4, 5 − 6 … Vad blir varje par, och hur många par finns det?`; }
    const t = { level, answer: ans, why: `${why}`, hints: [model === 'odd' ? 'Titta på bilden: varje nytt udda tal lägger ett L runt kvadraten.' : 'Titta på bilden: tryck på ”Lägg till en kopia”. Vad bildar de två trapporna?', model === 'odd' ? 'Summan av de n första udda talen är n². Hur många udda tal finns i summan?' : 'Två trappor 1 + 2 + … + n bildar en rektangel n · (n + 1). En trappa är hälften.', h3] };
    t.render = (h, api) => {
      const box = el('div', 'card bild-card'); h.append(box); bildModel(box, model, model === 'odd' ? 5 : 4);
      h.insertAdjacentHTML('beforeend', `<p class="question">${q}</p>`);
      t.pad = pad(h, { label: 'Svar:', extra: ['−'], onEnter: api.check });
    };
    t.check = () => { const a = parseNum(t.pad.value); if (Number.isNaN(a)) return { msg: 'Skriv ett tal med knapparna.' };
      if (a === ans) return { ok: true };
      const trap = traps.find(([v, m]) => m && v === a);
      const msg = trap ? trap[1] : 'Använd bilden och kontrollera med ett litet n först: stämmer din metod för n = 3?';
      return { ok: false, msg };
    };
    t.done = () => t.pad.lock();
    return t;
  } };

/* ---------- The mixed test ---------- */
// [level, question, right answer, [wrong, why it is wrong] × 3, the explanation, a hint]
const BANK = [
  [1, 'Elin testar ett påstående på 20 olika tal och det stämmer varje gång. Vad har hon visat?', 'Att det stämmer för just de 20 talen', ['Att det alltid stämmer', 'Exempel kan inte visa att något gäller alla tal – det tal som fäller påståendet kan vara nummer 21.'], ['Att det aldrig stämmer', 'Det stämde ju 20 gånger.'], ['Ingenting alls – exempel är meningslösa', 'Exempel är bra för att hitta mönster och motexempel. De bevisar bara inget om alla tal.'], 'Exempel kan inte bevisa ett påstående om alla tal, men ett enda motexempel kan fälla det.', 'Vad skulle hända om tal nummer 21 inte stämde?'],
  [1, 'Hur skriver man ett godtyckligt udda tal med algebra (a är ett heltal)?', '2a + 1', ['a + 1', 'Om a är udda blir a + 1 jämnt.'], ['2a', '2a är alltid jämnt.'], ['3a', '3a kan vara både jämnt (3 · 2) och udda (3 · 3).'], 'Ett udda tal är ett jämnt tal plus 1: 2a + 1.', 'Ett udda tal är ett mer än ett jämnt tal.'],
  [1, 'Vilket uttryck beskriver tre heltal i följd?', 'n, n + 1, n + 2', ['n, 2n, 3n', 'Det är multipler av n, som 4, 8, 12.'], ['n, n + 2, n + 4', 'Det är vartannat tal, som 4, 6, 8.'], ['n, m, k', 'Tre olika bokstäver säger inget om att talen ligger i följd.'], 'Tal i följd ökar med 1 i taget: n, n + 1, n + 2.', 'Vad är nästa tal efter n?'],
  [1, 'Mönstret 5, 8, 11, 14, … Vilket uttryck ger tal nummer n?', '3n + 2', ['5n', '5n ger 5, 10, 15 – det ökar med 5.'], ['n + 3', 'n + 3 ger 4, 5, 6 – det ökar med 1.'], ['3n + 5', '3n + 5 ger 8 för n = 1 – ett steg för långt.'], 'Mönstret ökar med 3, så 3n. För n = 1 ska det bli 5: 3 + 2.', 'Hur mycket ökar det varje gång?'],
  [1, 'Hur många motexempel behövs för att visa att ett påstående om alla tal är falskt?', 'Ett', ['Minst två', 'Ett räcker: påståendet sa ”alla”.'], ['Lika många som exemplen där det stämmer', 'Det är ingen omröstning. Ett enda tal där det inte stämmer räcker.'], ['Det går inte att visa', 'Jo – med ett motexempel.'], 'Ett påstående om alla tal är falskt så fort ett enda tal inte stämmer.', 'Vad betyder ”alla”?'],
  [1, 'Vilket tal är ett motexempel till ”alla tal som är delbara med 3 är udda”?', '6', ['9', '9 är delbart med 3 och udda – det stämmer med påståendet.'], ['7', '7 är inte delbart med 3, så påståendet säger inget om det.'], ['15', '15 är delbart med 3 och udda – det stämmer.'], '6 är delbart med 3 men jämnt.', 'Ett motexempel ska uppfylla villkoret men inte slutsatsen.'],
  [1, 'a och b är heltal. 2(a + b) är alltid …', 'jämnt', ['udda', '2 gånger ett heltal är alltid jämnt.'], ['delbart med 4', 'Inte om a + b är udda: 2 · 3 = 6.'], ['större än a + b', 'Inte om a + b är 0 eller negativt.'], '2 gånger ett heltal är jämnt – det är definitionen av ett jämnt tal.', 'Vad betyder ”jämnt”?'],
  [1, 'Tändstickor: figur 1 har 4, figur 2 har 7, figur 3 har 10. Hur många har figur 20?', '61', ['80', '4 · 20 räknar varje ruta som 4 stickor – men grannar delar vägg.'], ['60', '3 · 20 glömmer den första väggen.'], ['58', 'Det är figur 19.'], 'Ökar med 3: 3n + 1. Figur 20: 3 · 20 + 1 = 61.', 'Hur mycket ökar det, och vad finns i figur 0?'],
  [2, 'Vilket påstående är ALLTID sant för heltal n?', 'n(n + 1) är jämnt', ['n² är jämnt', 'Inte för n = 3: 9.'], ['n + 1 är udda', 'Inte för n = 1: 2.'], ['2n + 1 är ett primtal', 'Inte för n = 4: 9.'], 'n och n + 1 ligger i följd – ett av dem är jämnt, så produkten är jämn.', 'Leta motexempel till varje alternativ.'],
  [2, 'Varför är 3n + 3 alltid delbart med 3 (n heltal)?', '3n + 3 = 3(n + 1), och n + 1 är ett heltal', ['Det slutar på 3', 'Sista siffran säger inget om delbarhet med 3: 13 är inte delbart med 3.'], ['3 + 3 = 6, som är delbart med 3', 'Det räknar bara konstanterna, inte 3n + 3 för alla n.'], ['n är alltid delbart med 3', 'n kan vara vilket heltal som helst, som 4.'], 'Att bryta ut 3 visar att talet är 3 gånger ett heltal.', 'Kan du bryta ut något?'],
  [2, '(n + 1)² är lika med …', 'n² + 2n + 1', ['n² + 1', 'Mittentermen saknas: (n + 1)(n + 1) = n² + n + n + 1.'], ['n² + 2n', 'Du tappade 1 · 1 = 1.'], ['2n + 2', 'Det är 2(n + 1), inte (n + 1)².'], '(n + 1)(n + 1) = n² + n + n + 1 = n² + 2n + 1.', 'Skriv det som (n + 1)(n + 1) och multiplicera.'],
  [2, 'Summan av fem heltal i följd, där mittentalet är m, är …', '5m', ['5m + 10', 'Det gäller om m är det minsta talet.'], ['m + 5', 'Det är bara m plus 5, inte fem tal.'], ['5m + 5', 'Talen är m − 2, m − 1, m, m + 1, m + 2 – plus och minus tar ut varandra.'], '(m − 2) + (m − 1) + m + (m + 1) + (m + 2) = 5m.', 'Skriv de fem talen runt m.'],
  [2, 'Ett tvåsiffrigt tal har tiotalssiffran a och entalssiffran b. Hur skrivs talet?', '10a + b', ['ab', 'I algebra betyder ab att a och b multipliceras.'], ['a + b', 'Det är siffersumman.'], ['10b + a', 'Det är talet baklänges.'], 'Som 47 = 10 · 4 + 7.', 'Hur skriver du 47 med tiotal och ental?'],
  [2, 'Figurtalen 1, 4, 9, 16, … Hur många prickar har figur 25?', '625', ['50', '2 · 25 – men mönstret är kvadrattal, inte linjärt.'], ['100', 'Ökningen växer: 3, 5, 7 … Det är n², inte 4n.'], ['49', 'Det är det 25:e udda talet – men summan av dem är 25².'], 'Figur n har n² prickar: 25² = 625.', 'Känner du igen talen?'],
  [2, '1 + 2 + 3 + … + 100 = ?', '5 050', ['5 000', '100 · 100 / 2 – rektangeln är 100 · 101.'], ['10 100', 'Det är två trappor. En trappa är hälften.'], ['5 100', 'Rektangeln är 100 · 101 = 10 100, och hälften är 5 050.'], '100 · 101 / 2 = 5 050.', 'Två trappor bildar en rektangel.'],
  [2, 'Vilken figur i mönstret 3n + 1 har exakt 100 stickor?', 'Figur 33', ['Figur 34', '3 · 34 + 1 = 103.'], ['Ingen figur', '3n + 1 = 100 ger 3n = 99, n = 33 – ett heltal.'], ['Figur 25', '100 / 4 räknar 4 stickor per ruta.'], '3n + 1 = 100 → 3n = 99 → n = 33.', 'Ställ upp en ekvation.'],
  [2, 'Påstående: ”Om a < b så är a² < b².” Vilket par är ett motexempel?', 'a = −3, b = 2', ['a = 2, b = 3', '4 < 9 – det stämmer.'], ['a = 0, b = 1', '0 < 1 – det stämmer.'], ['a = 3, b = −2', 'Här är a inte mindre än b, så påståendet säger inget.'], '−3 < 2 men (−3)² = 9 är större än 2² = 4.', 'Tänk på negativa tal.'],
  [3, 'Vilket är det minsta positiva heltal n som gör n² + n + 41 till ett sammansatt tal (inte primtal)?', '40', ['41', 'n = 41 fungerar, men 40 är mindre: 40² + 40 + 41 = 41².'], ['1', '1 + 1 + 41 = 43 är ett primtal.'], ['Det finns inget', 'Jo: n = 40 ger 40 · 41 + 41 = 41 · 41.'], 'n = 40: 40² + 40 + 41 = 40 · 41 + 41 = 41². För n = 1 till 39 blir det primtal.', 'Gör alla termer delbara med 41.'],
  [3, 'Summan av fyra heltal i följd ger alltid resten … vid division med 4.', '2', ['0', 'Summan är 4n + 6 = 4(n + 1) + 2.'], ['1', 'Konstanterna är 0 + 1 + 2 + 3 = 6, och 6 ger resten 2.'], ['3', 'Prova 1 + 2 + 3 + 4 = 10: resten är 2.'], 'n + (n + 1) + (n + 2) + (n + 3) = 4n + 6 = 4(n + 1) + 2.', 'Lägg ihop och skriv som 4 · något + rest.'],
  [3, 'Vilket uttryck är lika med (n + 1)² − (n − 1)²?', '4n', ['2', 'En skillnad mellan kvadrater är inte kvadraten av skillnaden.'], ['4', 'Prova n = 3: 16 − 4 = 12.'], ['2n', 'n² + 2n + 1 − (n² − 2n + 1) = 4n – minus framför parentesen byter tecken på −2n.'], 'Utveckla båda: (n² + 2n + 1) − (n² − 2n + 1) = 4n.', 'Utveckla båda kvadraterna.'],
  [3, 'Hur många stickor har ett rutnät med 10 · 10 rutor?', '220', ['400', '4 per ruta – men rutorna delar väggar.'], ['200', '2 · 10 · 10 glömmer högerkanten och golvet.'], ['121', 'Det är antalet hörn (11 · 11).'], '11 vågräta rader med 10 stickor och 11 lodräta: 2 · 10 · 11 = 220.', 'Räkna vågräta och lodräta var för sig.'],
  [3, 'Vilket räcker som bevis för att n³ − n alltid är delbart med 3?', 'n³ − n = (n − 1)n(n + 1), och ett av tre tal i följd är delbart med 3', ['1³ − 1 = 0, 2³ − 2 = 6 och 3³ − 3 = 24 är delbara med 3', 'Tre exempel är inget bevis.'], ['n³ och n är båda delbara med 3', 'Inte för n = 2.'], ['n³ − n = n², som är delbart med 3', 'n³ − n är inte n²: 2³ − 2 = 6, 2² = 4.'], 'Faktorisera: n(n² − 1) = (n − 1)n(n + 1). Bland tre tal i följd är ett delbart med 3.', 'Bryt ut n och faktorisera vidare.'],
  [3, '11 + 13 + 15 + … + 29 = ?', '200', ['225', 'Det är alla udda tal upp till 29 (15²). De fem första ska bort.'], ['400', 'Det är 20². Hur många udda tal finns upp till 29?'], ['190', 'Det är 10 · 19. Medelvärdet är (11 + 29)/2 = 20.'], '1 + … + 29 = 15² = 225. Ta bort 1 + … + 9 = 5² = 25. Kvar: 200.', 'Alla udda tal upp till 29 minus de upp till 9.'],
  [3, 'Vilken figur i trappmönstret 1 + 2 + … + n har exakt 78 plattor?', 'Figur 12', ['Figur 13', '13 · 14 / 2 = 91.'], ['Figur 39', '78 / 2 – men trappan är n(n + 1)/2, inte 2n.'], ['Ingen figur', 'n(n + 1) = 156 = 12 · 13.'], 'n(n + 1)/2 = 78 → n(n + 1) = 156 = 12 · 13 → n = 12.', 'n(n + 1) = 156. Vilka två tal i följd?'],
  [3, 'Varför är ett tvåsiffrigt tal 10a + b delbart med 9 när siffersumman a + b är det?', '10a + b = 9a + (a + b), och 9a är delbart med 9', ['Det gäller bara tal under 50', 'Det gäller alla tvåsiffriga tal – och fler.'], ['Alla tal med siffran 9 är delbara med 9', '19 är inte delbart med 9.'], ['18, 27 och 36 visar det', 'Exempel är inget bevis.'], '10a + b = 9a + (a + b). 9a är delbart med 9, så hela talet är det precis när a + b är det.', 'Skriv 10a som 9a + a.'],
];
const QUIZ = { n: 8, noIntro: true, learned: 'växla mellan mönster, algebra, bevis och motexempel – och välja en hållbar förklaring (MA.7-9.2.2, MA.7-9.2.4, MA.7-9.6.1).',
  make(level, S) {
    const q = fresh(S, BANK.filter((x) => x[0] === level), (x) => x[1]);
    const t = { level, why: q[6], hints: [q[7]] };
    t.render = (h, api) => { h.insertAdjacentHTML('beforeend', `<p class="question">${q[1]}</p>`); t.ch = choiceTask(h, [q[2], q[3], q[4], q[5]], api.submit); };
    t.done = (ok) => t.ch.lock(!ok);
    return t;
  } };
