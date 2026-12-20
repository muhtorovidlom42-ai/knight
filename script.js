'use strict';
/* ================= КОНФИГ ================= */
const C = { W: 320, H: 180, WW: 480, WH: 270 };
const PAL = { s0: '#1b1e28', s1: '#434b5d', s2: '#7a869b', s3: '#c9d4e6', gold: '#d4a73a', red: '#c8283a', red2: '#8e1a2b', red3: '#ee5a6c' };
const ET = {
  skel:   { hp: 30, sp: 42, dmg: 10, wu: .5,  rng: 16,  r: 5, cd: .9,  kb: 1 },
  cult:   { hp: 20, sp: 34, dmg: 9,  wu: .75, rng: 110, r: 5, cd: 1.8, kb: 1.2 },
  knight: { hp: 75, sp: 28, dmg: 24, wu: .8,  rng: 22,  r: 7, cd: 1.3, kb: .35 }
};
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
cv.width = C.W; cv.height = C.H; ctx.imageSmoothingEnabled = false;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angd = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const R = (x, y, w, h, c, g = ctx) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
function fit() {
  let s = Math.min(innerWidth / C.W, (innerHeight - 8) / C.H);
  if (s >= 2) s = Math.floor(s);
  cv.style.width = C.W * s + 'px'; cv.style.height = C.H * s + 'px';
}
addEventListener('resize', fit); fit();
let ac;
function sfx(f, d, type = 'square', v = .04) {
  try {
    ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(30, f * .35), n + d);
    g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + d);
    o.connect(g).connect(ac.destination); o.start(); o.stop(n + d);
  } catch (e) {}
}

/* ============ ПРОЦЕДУРНАЯ КАРТА (offscreen) ============ */
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
const [mapC, mg] = mk(C.WW, C.WH), [dcC, dg] = mk(C.WW, C.WH), [lc, lg] = mk(C.W, C.H);
let seed = 1337; const rn = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const rgb = (r, g, b, v) => `rgb(${r + v | 0},${g + v | 0},${b + v | 0})`;
function buildMap() {
  for (let ty = 0; ty < 17; ty++) for (let tx = 0; tx < 30; tx++) {
    const x = tx * 16, y = ty * 16, wall = ty < 2, road = !wall && ((ty >= 7 && ty <= 9) || (tx >= 13 && tx <= 16));
    const b = wall ? [58, 52, 68] : road ? [96, 90, 98] : [66, 64, 74], v = rn() * 14 - 7;
    R(x, y, 16, 16, rgb(...b, v), mg);
    const ln = rgb(...b, -26), hi = rgb(...b, 14);
    if (wall) { R(x, y + 7, 16, 1, ln, mg); R(x + (ty & 1 ? 4 : 11), y, 1, 7, ln, mg); R(x + (ty & 1 ? 12 : 3), y + 8, 1, 8, ln, mg); R(x, y, 16, 1, hi, mg); }
    else {
      R(x, y + 15, 16, 1, ln, mg); R(x + 15, y, 1, 16, ln, mg); R(x, y, 16, 1, hi, mg); R(x, y, 1, 16, hi, mg);
      if (road) { R(x + 7, y, 1, 8, ln, mg); R(x, y + 8, 16, 1, ln, mg); }
    }
    for (let i = 0; i < 7; i++) R(x + rn() * 16 | 0, y + rn() * 16 | 0, 1, 1, rgb(...b, rn() * 30 - 15), mg);
    if (!wall && !road && rn() < .2) { const mx = x + rn() * 10 | 0, my = y + rn() * 10 | 0; for (let i = 0; i < 9; i++) R(mx + rn() * 5 | 0, my + rn() * 5 | 0, 1, 1, rn() < .5 ? '#3d5a34' : '#587a46', mg); }
    if (!wall && rn() < .14) { let cx = x + 4 + rn() * 8 | 0, cy = y + 4 + rn() * 8 | 0; for (let i = 0; i < 8; i++) { R(cx, cy, 1, 1, '#1c1b25', mg); cx += rn() * 3 - 1 | 0; cy += rn() * 3 - 1 | 0; } }
  }
  R(0, 32, C.WW, 3, 'rgba(0,0,0,.35)', mg); R(0, 35, C.WW, 3, 'rgba(0,0,0,.18)', mg);
  for (let i = 0; i < 14; i++) { const x = 30 + rn() * 420 | 0, y = 50 + rn() * 200 | 0; R(x, y, 3, 2, '#5a596e', mg); R(x + 1, y - 1, 2, 1, '#7a7990', mg); R(x + 2, y + 2, 3, 1, '#1d1c26', mg); }
}
buildMap();
const props = [
  { k: 'col', x: 80, y: 78, h: 34, r: 6 }, { k: 'col', x: 400, y: 78, h: 34, r: 6 },
  { k: 'col', x: 80, y: 205, h: 22, broken: 1, r: 6 }, { k: 'col', x: 400, y: 205, h: 34, r: 6 },
  { k: 'bar', x: 30, y: 52, r: 5 }, { k: 'bar', x: 44, y: 56, r: 5 }, { k: 'bar', x: 452, y: 250, r: 5 }, { k: 'bar', x: 436, y: 256, r: 5 },
  { k: 'torch', x: 60, y: 26, light: 78 }, { k: 'torch', x: 180, y: 26, light: 78 }, { k: 'torch', x: 300, y: 26, light: 78 }, { k: 'torch', x: 420, y: 26, light: 78 },
  { k: 'brazier', x: 160, y: 150, light: 70, r: 5 }, { k: 'brazier', x: 320, y: 150, light: 70, r: 5 }
];
const solids = props.filter(p => p.r);

/* ============ СОСТОЯНИЕ ============ */
let state = 'menu', t = 0, hs = 0, shake = 0, kills = 0, wave = 0, spawnQ = 0, spawnT = 0, bannerT = 0;
const cam = { x: 0, y: 0 }, keys = {}, mouse = { x: 0, y: 0, sx: 0, sy: 0, l: false }, want = { dash: false };
let ens = [], parts = [], projs = [], slashes = [];
const P = {};
function reset() {
  Object.assign(P, { x: 240, y: 140, vx: 0, vy: 0, hp: 100, mhp: 100, st: 100, stD: 0, ang: 0, atkT: 0, atkD: .26, combo: 0, comboT: 0, hitDone: true,
    dash: 0, dx: 1, dy: 0, inv: 0, hurt: 0, step: 0, trail: [], sc: Array.from({ length: 11 }, () => ({ x: 240, y: 126, ox: 240, oy: 126 })) });
  ens = []; parts = []; projs = []; slashes = []; kills = 0; wave = 0; dg.clearRect(0, 0, C.WW, C.WH); startWave();
}
function startWave() {
  wave++; spawnQ = 3 + wave * 2; spawnT = 1.2; bannerT = 2.2; P.hp = Math.min(P.mhp, P.hp + 15);
  banner(`Волна ${wave}`, wave > 1 ? 'Рыцарь переводит дух' : 'Руины ждут'); 
}
function banner(a, b) { const el = $('banner'); el.innerHTML = a + (b ? `<small>${b}</small>` : ''); el.classList.add('show'); }
function spawn() {
  const side = Math.random() * 4 | 0, r = Math.random();
  const x = side === 0 ? 14 : side === 1 ? C.WW - 14 : rand(30, C.WW - 30), y = side === 2 ? C.WH - 12 : side === 3 ? 38 : rand(50, C.WH - 20);
  const k = wave < 2 ? 'skel' : wave < 3 ? (r < .7 ? 'skel' : 'cult') : (r < .45 ? 'skel' : r < .75 ? 'cult' : 'knight');
  ens.push({ k, x, y, hp: ET[k].hp, kx: 0, ky: 0, st: 'chase', t: 0, cd: 1, face: 0, dir: 0, flash: 0, step: 0 });
  burst(x, y - 6, 10, ['#6b4e9a', '#2a1a3a'], 40, 0, .5);
}

/* ============ ЧАСТИЦЫ / ДЕКАЛИ ============ */
function burst(x, y, n, cols, sp, g = 0, life = .5, s = 1) {
  for (let i = 0; i < n; i++) { const a = rand(0, 6.283), v = rand(sp * .3, sp); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .2, g, life: rand(life * .6, life), m: life, c: cols[i % cols.length], s }); }
}
function decal(x, y, c, n, rad) { for (let i = 0; i < n; i++) R(x + rand(-rad, rad), y + rand(-rad, rad) * .6, 1 + (Math.random() < .3), 1, c, dg); }
function push(o, r) {
  for (const s of solids) { const dx = o.x - s.x, dy = o.y - s.y, d = Math.hypot(dx, dy), m = r + s.r; if (d < m && d > 0) { o.x = s.x + dx / d * m; o.y = s.y + dy / d * m; } }
  o.x = clamp(o.x, 14, C.WW - 14); o.y = clamp(o.y, 40, C.WH - 8);
}

/* ============ ИГРОК И БОЙ ============ */
function hurtPlayer(d, fx, fy) {
  if (P.inv > 0 || state !== 'play') return;
  P.hp -= d; P.inv = .6; P.hurt = .25; shake = 4; hs = .05;
  const a = Math.atan2(P.y - fy, P.x - fx); P.vx += Math.cos(a) * 130; P.vy += Math.sin(a) * 130;
  burst(P.x, P.y - 10, 12, ['#c8283a', '#8e1a2b', '#e8485a'], 90, 220, .5); decal(P.x, P.y, '#6a1020', 6, 6); sfx(120, .2, 'sawtooth', .06);
  if (P.hp <= 0) { P.hp = 0; state = 'dead'; banner('Вы пали', 'Нажмите R, чтобы начать заново. Убито: ' + kills); burst(P.x, P.y - 10, 40, [PAL.s2, PAL.s3, PAL.red], 120, 200, 1); }
}
function hitEnemy(e, dmg, a, kb) {
  const T = ET[e.k]; e.hp -= dmg; e.flash = .1; e.kx += Math.cos(a) * kb * T.kb; e.ky += Math.sin(a) * kb * T.kb;
  if (e.st === 'wind' && e.k !== 'knight') { e.st = 'rec'; e.t = .35; }
  burst(e.x, e.y - 8, 8, ['#fff', '#ffd36a', '#ff9a2e'], 110, 120, .3);
  if (e.hp <= 0) {
    const cols = e.k === 'skel' ? ['#e4dcc4', '#a89f88', '#6b644f'] : e.k === 'cult' ? ['#2a1a3a', '#6b4e9a', '#c46bff'] : ['#1a1722', '#5a3a8a', '#9b6bff'];
    burst(e.x, e.y - 8, 34, cols, 130, 180, .9, 2); decal(e.x, e.y, e.k === 'skel' ? '#7a735f' : '#2a1a3a', 14, 9);
    kills++; ens.splice(ens.indexOf(e), 1); sfx(220, .25, 'sawtooth', .05);
  }
}
function swingHit() {
  const c = P.combo, arc = [1.9, 1.9, 2.6][c], reach = [30, 30, 38][c], dmg = [10, 12, 20][c];
  let hit = 0;
  for (const e of ens.slice()) {
    const a = Math.atan2(e.y - P.y, e.x - P.x);
    if (dist(e, P) < reach + ET[e.k].r && angd(a, P.ang) < arc / 2) { hitEnemy(e, dmg, a, [140, 140, 260][c]); hit++; }
  }
  if (hit) { hs = c === 2 ? .06 : .045; shake = c === 2 ? 4 : 2; sfx(300, .1, 'square', .05); } else sfx(520, .08, 'triangle', .03);
  slashes.push({ a: P.ang, c, reach, arc, t: .16, d: c % 2 ? 1 : -1, x: P.x, y: P.y });
  burst(P.x + Math.cos(P.ang) * reach, P.y - 8 + Math.sin(P.ang) * reach * .8, 6, ['#fff', '#c9d4e6'], 80, 60, .25);
}
function updPlayer(dt) {
  const p = P, k = keys;
  let ix = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), iy = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
  const il = Math.hypot(ix, iy) || 1; ix /= il; iy /= il;
  p.ang = Math.atan2(mouse.y - (p.y - 9), mouse.x - p.x);
  p.inv -= dt; p.hurt -= dt; p.comboT -= dt; p.stD -= dt;
  if (want.dash && p.dash <= 0 && p.st >= 25) {
    p.dash = .18; p.inv = Math.max(p.inv, .3); p.st -= 25; p.stD = .6;
    p.dx = ix || iy ? ix : Math.cos(p.ang); p.dy = ix || iy ? iy : Math.sin(p.ang) * .8; sfx(400, .15, 'triangle', .04);
    burst(p.x, p.y - 2, 10, ['#8a8498', '#5a566a'], 60, 0, .4);
  }
  want.dash = false;
  if (p.dash > 0) { p.dash -= dt; p.vx = p.dx * 250; p.vy = p.dy * 250; p.trail.push({ x: p.x, y: p.y, a: .35 }); }
  else {
    const sp = p.atkT > 0 ? 28 : 72, f = Math.min(1, dt * 14);
    p.vx += (ix * sp - p.vx) * f; p.vy += (iy * sp * .9 - p.vy) * f;
  }
  if (mouse.l && p.atkT <= 0 && p.dash <= 0 && p.st >= 10) {
    p.combo = p.comboT > 0 ? (p.combo + 1) % 3 : 0; p.atkD = p.combo === 2 ? .36 : .26; p.atkT = p.atkD; p.comboT = p.atkD + .35;
    p.st -= 10; p.stD = .5; p.hitDone = false; p.vx += Math.cos(p.ang) * (p.combo === 2 ? 130 : 80); p.vy += Math.sin(p.ang) * (p.combo === 2 ? 130 : 80);
  }
  if (p.atkT > 0) { p.atkT -= dt; if (!p.hitDone && 1 - p.atkT / p.atkD > .35) { p.hitDone = true; swingHit(); } }
  if (p.stD <= 0) p.st = Math.min(100, p.st + 30 * dt);
  p.x += p.vx * dt; p.y += p.vy * dt; push(p, 5);
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > 20 && p.dash <= 0) { p.step += dt * sp * .12; if (Math.random() < dt * 14) burst(p.x, p.y, 1, ['#7a788a', '#55536a'], 18, 0, .4); }
  for (const g of p.trail) g.a -= dt * 1.6; p.trail = p.trail.filter(g => g.a > 0);
}
function updScarf(dt) {
  const s = P.sc, fx = Math.cos(P.ang), fy = Math.sin(P.ang), dash = P.dash > 0, L = dash ? 5.2 : 3.2;
  s[0].x = P.x - fx * 2; s[0].y = P.y - 14 - fy; s[0].ox = s[0].x; s[0].oy = s[0].y;
  const wx = Math.sin(t * 1.7) * .1 + .06, wy = Math.cos(t * 2.3) * .05;
  let gx = -fx * .16 + wx, gy = -fy * .1 + .04 + wy;
  if (dash) { gx -= P.dx * .9; gy -= P.dy * .9; }
  for (let i = 1; i < s.length; i++) {
    const q = s[i], vx = (q.x - q.ox) * .9, vy = (q.y - q.oy) * .9; q.ox = q.x; q.oy = q.y; q.x += vx + gx; q.y += vy + gy;
  }
  for (let it = 0; it < 4; it++) for (let i = 1; i < s.length; i++) {
    const a = s[i - 1], b = s[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - L) / d; b.x -= dx * f; b.y -= dy * f;
  }
}
function drawScarf() {
  const s = P.sc;
  for (let i = s.length - 1; i > 0; i--) {
    const a = s[i], b = s[i - 1], w = i < 4 ? 4 : i < 8 ? 3 : 2;
    for (let k = 0; k < 4; k++) {
      const f = k / 4, x = b.x + (a.x - b.x) * f, y = b.y + (a.y - b.y) * f;
      R(x - 1, y - 1, w, w, (i + k) & 1 ? PAL.red : PAL.red2);
      if ((i * 4 + k) % 5 === 0) R(x - 1, y - 1, 1, 1, PAL.red3);
    }
  }
  const e = s[s.length - 1]; R(e.x - 2, e.y + 1, 2, 2, PAL.red2); R(e.x + 1, e.y, 2, 2, PAL.red);
}
function lineSword(hx, hy, a, len, sq) {
  const ca = Math.cos(a), sa = Math.sin(a) * sq;
  for (let i = 3; i < len; i++) {
    const px = hx + ca * i, py = hy + sa * i;
    if (i < 5) R(px, py, 2, 2, '#4a2e1c');
    else if (i === 5) { R(px - Math.sin(a) * 2, py + Math.cos(a) * 2 * sq, 2, 2, PAL.gold); R(px + Math.sin(a) * 2, py - Math.cos(a) * 2 * sq, 2, 2, PAL.gold); }
    else { R(px, py, 2, 2, PAL.s3); R(px + 1, py + 1, 1, 1, PAL.s2); if (i % 6 === 0) R(px, py, 1, 1, '#fff'); }
  }
}
function drawKnight() {
  const p = P, fl = p.hurt > 0 && ((t * 40 | 0) & 1), c = k => fl ? '#fff' : k;
  const x = Math.round(p.x), y = Math.round(p.y), fx = Math.cos(p.ang), fy = Math.sin(p.ang);
  const back = fy < -.35, front = fy > .35, dir = fx < 0 ? -1 : 1;
  const mv = Math.hypot(p.vx, p.vy) > 14, ph = Math.sin(p.step), bob = mv ? (Math.abs(ph) > .6 ? 1 : 0) : (Math.sin(t * 2.4) > .2 ? 1 : 0);
  for (const g of p.trail) R(g.x - 6, g.y - 24, 12, 24, `rgba(150,190,255,${g.a * .5})`);
  R(x - 6, y - 1, 12, 3, 'rgba(0,0,0,.35)');
  if (!back) drawScarf();
  const la = mv ? Math.round(Math.max(0, ph * 2)) : 0, lb = mv ? Math.round(Math.max(0, -ph * 2)) : 0;
  R(x - 4, y - 7 - la, 3, 7, c(PAL.s1)); R(x - 4, y - 7 - la, 1, 6, c(PAL.s2)); R(x - 4, y - 2 - la, 3, 2 + la, c(PAL.s0));
  R(x + 1, y - 7 - lb, 3, 7, c(PAL.s1)); R(x + 3, y - 6 - lb, 1, 5, c(PAL.s0)); R(x + 1, y - 2 - lb, 3, 2 + lb, c(PAL.s0));
  R(x - 5, y - 15 + bob, 10, 9, c(back ? PAL.s0 : PAL.s1)); R(x - 5, y - 15 + bob, 10, 1, c(PAL.s3));
  R(x - 5, y - 14 + bob, 2, 7, c(PAL.s2)); R(x + 3, y - 14 + bob, 2, 7, c(PAL.s0));
  if (!back) { R(x - 1, y - 13 + bob, 2, 4, c(PAL.s3)); R(x - 5, y - 7 + bob, 10, 2, c('#3a2a22')); R(x - 1, y - 7 + bob, 2, 2, c(PAL.gold)); R(x - 2, y - 5, 4, 5, c(PAL.red2)); }
  else R(x, y - 14 + bob, 1, 7, c(PAL.s0));
  for (const sx of [-9, 4]) {
    R(x + sx, y - 17 + bob, 5, 5, c(sx < 0 ? PAL.s2 : PAL.s1)); R(x + sx, y - 17 + bob, 5, 1, c(PAL.s3)); R(x + sx, y - 13 + bob, 5, 1, c(PAL.s0)); R(x + sx + 2, y - 15 + bob, 1, 1, c(PAL.gold));
  }
  R(x - 4, y - 25 + bob, 8, 9, c(PAL.s2)); R(x - 3, y - 26 + bob, 6, 1, c(PAL.s3)); R(x - 4, y - 24 + bob, 1, 7, c(PAL.s3)); R(x + 3, y - 24 + bob, 1, 8, c(PAL.s0));
  if (front) { R(x - 3 + (fx * 1.5 | 0), y - 21 + bob, 6, 2, '#07070b'); R(x - 1 + (fx * 1.5 | 0), y - 23 + bob, 2, 6, c(PAL.s1)); }
  else if (!back) R(x + (dir > 0 ? 0 : -4), y - 21 + bob, 4, 2, '#07070b');
  else R(x - 1, y - 25 + bob, 2, 9, c(PAL.s1));
  R(x - 1, y - 30 + bob, 2, 5, c(PAL.red)); R(x - 1 - (mv ? dir : 0) * 1, y - 31 + bob, 2, 2, c(PAL.red3));
  const sw = p.atkT > 0 ? (1 - p.atkT / p.atkD) : 0, d = p.combo % 2 ? 1 : -1;
  const sa = p.atkT > 0 ? p.ang + d * (-(1.2 + (p.combo === 2 ? .5 : 0)) + sw * 2.6) : p.ang + .9;
  const hx = x + fx * 5, hy = y - 9 + fy * 3 + bob; R(hx - 1, hy - 1, 3, 3, c(PAL.s2));
  lineSword(hx, hy, sa, 19, .8);
  if (back) drawScarf();
}
function drawSlashes() {
  for (const s of slashes) {
    const pr = 1 - s.t / .16, n = 18;
    for (let i = 0; i < n; i++) {
      const f = i / n; if (f > pr * 1.15) break;
      const a = s.a + s.d * (-s.arc / 2 + s.arc * f), r = s.reach - 3 + (1 - f) * 2;
      const fade = 1 - Math.abs(f - pr) * 1.2; if (fade <= 0) continue;
      ctx.globalAlpha = clamp(fade, 0, 1);
      R(s.x + Math.cos(a) * r, s.y - 8 + Math.sin(a) * r * .8, 3, 2, f > pr - .25 ? '#fff' : PAL.s3);
      R(s.x + Math.cos(a) * (r - 3), s.y - 8 + Math.sin(a) * (r - 3) * .8, 2, 1, PAL.s2);
    }
    ctx.globalAlpha = 1;
  }
}

/* ============ ВРАГИ ============ */
function updEnemy(e, dt) {
  const T = ET[e.k], d = dist(e, P), a = Math.atan2(P.y - e.y, P.x - e.x);
  e.flash -= dt; e.cd -= dt;
  e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= Math.pow(.02, dt); e.ky *= Math.pow(.02, dt);
  if (e.st === 'chase') {
    const m = e.k === 'cult' ? (d < 70 ? -1 : d > 105 ? 1 : 0) : 1;
    e.face = a; e.x += Math.cos(a) * T.sp * m * dt; e.y += Math.sin(a) * T.sp * m * dt * .9; e.step += dt * 8;
    if (d < T.rng && e.cd <= 0) { e.st = 'wind'; e.t = T.wu; e.dir = a; }
  } else if (e.st === 'wind') {
    e.t -= dt; if (e.k === 'cult') e.dir = a; e.face = e.dir;
    if (e.t <= 0) {
      if (e.k === 'cult') { projs.push({ x: e.x, y: e.y - 10, vx: Math.cos(a) * 95, vy: Math.sin(a) * 95, dmg: T.dmg, life: 3 }); sfx(700, .2, 'sine', .04); }
      else {
        if (d < T.rng + 8 && angd(e.dir, a) < 1) hurtPlayer(T.dmg, e.x, e.y);
        e.kx += Math.cos(e.dir) * 150; e.ky += Math.sin(e.dir) * 150; sfx(180, .15, 'sawtooth', .04);
        burst(e.x + Math.cos(e.dir) * 12, e.y - 8 + Math.sin(e.dir) * 10, 5, ['#fff', '#ff9a2e'], 70, 0, .2);
      }
      e.st = 'rec'; e.t = .45;
    }
  } else { e.t -= dt; if (e.t <= 0) { e.st = 'chase'; e.cd = T.cd; } }
  push(e, T.r);
}
function drawEnemy(e) {
  const x = Math.round(e.x), y = Math.round(e.y), fl = e.flash > 0, c = k => fl ? '#fff' : k, wd = e.st === 'wind';
  const sh = wd && ((t * 20 | 0) & 1) ? 1 : 0, bob = Math.sin(e.step) > .3 ? 1 : 0, fx = Math.cos(e.face);
  R(x - 6, y - 1, 12, 3, 'rgba(0,0,0,.35)');
  if (e.k === 'skel') {
    R(x - 2, y - 6, 1, 6 - bob, c('#cfc6ae')); R(x + 1, y - 6, 1, 5 + bob, c('#cfc6ae'));
    R(x - 3, y - 13 + bob, 6, 7, c('#e4dcc4')); for (let i = 0; i < 3; i++) R(x - 3, y - 12 + bob + i * 2, 6, 1, c('#7a735f')); R(x, y - 13 + bob, 1, 7, c('#a89f88'));
    R(x - 3, y - 19 + bob, 6, 6, c('#efe8d2')); R(x - 3, y - 19 + bob, 1, 5, c('#fff')); R(x - 2, y - 17 + bob, 2, 2, '#1a1410'); R(x + 1, y - 17 + bob, 2, 2, '#1a1410'); R(x - 2, y - 14 + bob, 4, 1, '#7a735f');
    if (wd) R(x - 1, y - 19, 2, 2, '#f33');
    const a = wd ? e.dir + 1.2 - (1 - e.t / ET.skel.wu) * 0 : e.face + .8; lineSword(x + fx * 3, y - 10 + bob, wd ? e.dir - 1.4 : a, 15, .8);
  } else if (e.k === 'cult') {
    for (let r = 0; r < 13; r++) R(x - 3 - (r >> 2), y - 13 + r, 6 + 2 * (r >> 2), 1, c(r & 1 ? '#2a1a3a' : '#35224a'));
    R(x - 3, y - 13, 1, 12, c('#4c3470')); R(x - 3, y - 20 + bob, 6, 7, c('#2a1a3a')); R(x - 2, y - 18 + bob, 4, 4, '#09050f');
    R(x - 2, y - 17 + bob, 1, 1, wd ? '#ff4' : '#c46bff'); R(x + 1, y - 17 + bob, 1, 1, wd ? '#ff4' : '#c46bff');
    R(x + 5, y - 24, 1, 24, c('#4a3320')); R(x + 4, y - 27 + (Math.sin(t * 6) > 0 ? 0 : 1), 3, 3, wd ? '#ff6bd6' : '#c46bff');
  } else {
    R(x - 5, y - 8, 4, 8 - bob, c('#1a1722')); R(x + 1, y - 8, 4, 7 + bob, c('#1a1722'));
    R(x - 7, y - 20 + bob, 14, 13, c('#211d2c')); R(x - 7, y - 20 + bob, 2, 12, c('#4a3a6a')); R(x + 5, y - 20 + bob, 2, 12, c('#0e0c14')); R(x - 7, y - 20 + bob, 14, 1, c('#5a3a8a'));
    R(x - 10, y - 23 + bob, 6, 5, c('#2a2438')); R(x + 4, y - 23 + bob, 6, 5, c('#2a2438')); R(x - 10, y - 23 + bob, 6, 1, c('#5a3a8a')); R(x + 4, y - 23 + bob, 6, 1, c('#5a3a8a'));
    R(x - 4, y - 30 + bob, 8, 9, c('#26212f')); R(x - 4, y - 30 + bob, 1, 8, c('#5a3a8a')); R(x - 6, y - 33 + bob, 2, 4, c('#3a3248')); R(x + 4, y - 33 + bob, 2, 4, c('#3a3248'));
    R(x - 3, y - 26 + bob, 6, 1, wd ? '#ff4' : '#a86bff'); R(x - 3, y - 25 + bob, 6, 1, '#4a2a8a');
    lineSword(x + fx * 5, y - 14 + bob, wd ? e.dir - 1.5 : e.face + .8, 24, .8);
  }
  if (wd) {
    const T = ET[e.k]; R(x - 1, y - 40 + (e.k === 'knight' ? -3 : 0), 2, 5, '#f33'); R(x - 1, y - 34 + (e.k === 'knight' ? -3 : 0), 2, 2, '#f33');
    ctx.globalAlpha = .3 + .3 * sh;
    const L = e.k === 'cult' ? 60 : T.rng + 14;
    for (let i = 8; i < L; i += 3) R(x + Math.cos(e.dir) * i, y - 6 + Math.sin(e.dir) * i * .8, 2, 2, '#ff3b3b');
    ctx.globalAlpha = 1;
  }
}

/* ============ ПРОПЫ ============ */
function flame(x, y) {
  const f = Math.sin(t * 25 + x) > 0 ? 1 : 0;
  R(x - 2, y - 6, 4, 5, '#e8571a'); R(x - 1, y - 8 - f, 2, 3, '#ff9a2e'); R(x - 1, y - 5, 2, 3, '#ffd36a'); R(x, y - 10 - f, 1, 2, '#ff7a1e');
}
function drawProp(p) {
  const x = p.x, y = p.y;
  if (p.k === 'col') {
    const h = p.h; R(x - 7, y - 3, 14, 3, '#2c2b36'); R(x - 6, y - 6, 12, 3, '#55546a');
    R(x - 4, y - h, 8, h - 6, '#6a6980'); R(x - 4, y - h, 2, h - 6, '#8d8ca4'); R(x + 2, y - h, 2, h - 6, '#3d3c50'); R(x - 1, y - h, 1, h - 6, '#58576d');
    if (p.broken) { R(x - 4, y - h, 8, 2, '#3d3c50'); R(x - 3, y - h - 1, 3, 1, '#6a6980'); } else { R(x - 6, y - h - 3, 12, 3, '#8d8ca4'); R(x - 6, y - h, 12, 1, '#2c2b36'); }
    R(x - 4, y - 8, 3, 2, '#4f7040'); R(x - 2, y - 10, 2, 1, '#3d5a34');
  } else if (p.k === 'bar') {
    R(x - 5, y - 11, 10, 11, '#6b4426'); R(x - 5, y - 11, 2, 11, '#8a5a32'); R(x + 3, y - 11, 2, 11, '#472c18');
    R(x - 5, y - 8, 10, 1, '#2a2a30'); R(x - 5, y - 3, 10, 1, '#2a2a30'); R(x - 4, y - 12, 8, 2, '#8a5a32');
  } else if (p.k === 'torch') { R(x - 1, y - 4, 3, 7, '#3a2a1e'); R(x - 3, y - 4, 7, 2, '#2a2a30'); flame(x, y - 4); }
  else { R(x - 5, y - 4, 10, 4, '#2a2a30'); R(x - 4, y - 8, 8, 4, '#4a4a56'); R(x - 4, y - 8, 8, 1, '#7a7a8a'); flame(x, y - 8); }
}

/* ============ ОБНОВЛЕНИЕ ============ */
function update(dt) {
  t += dt;
  mouse.x = mouse.sx + cam.x; mouse.y = mouse.sy + cam.y;
  if (state === 'play') {
    updPlayer(dt);
    if (spawnQ > 0 && ens.length < 12) { spawnT -= dt; if (spawnT <= 0) { spawn(); spawnQ--; spawnT = rand(.5, 1.2); } }
    for (const e of ens.slice()) updEnemy(e, dt);
    for (let i = 0; i < ens.length; i++) for (let j = i + 1; j < ens.length; j++) {
      const a = ens[i], b = ens[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      if (d < 10) { const f = (10 - d) / 2; a.x -= dx / d * f; a.y -= dy / d * f; b.x += dx / d * f; b.y += dy / d * f; }
    }
    if (spawnQ === 0 && ens.length === 0 && bannerT <= 0) startWave();
  }
  if (state !== 'menu') updScarf(dt);
  for (const b of projs) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (Math.random() < .6) burst(b.x, b.y, 1, ['#c46bff', '#ff6bd6'], 14, 0, .3);
    if (state === 'play' && Math.hypot(b.x - P.x, b.y - (P.y - 9)) < 7) { hurtPlayer(b.dmg, b.x - b.vx, b.y - b.vy); b.life = 0; }
    if (b.x < 10 || b.x > C.WW - 10 || b.y < 36 || b.y > C.WH - 4) b.life = 0;
  }
  projs = projs.filter(b => b.life > 0);
  for (const s of slashes) s.t -= dt; slashes = slashes.filter(s => s.t > 0);
  for (const p of parts) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .97; }
  parts = parts.filter(p => p.life > 0);
  if (Math.random() < dt * 30) { const pr = props.filter(q => q.light)[Math.random() * 6 | 0]; if (pr) burst(pr.x, pr.y - 10, 1, ['#ffb347', '#ff7a1e'], 14, -30, .8); }
  cam.x += (clamp(P.x - C.W / 2, 0, C.WW - C.W) - cam.x) * Math.min(1, dt * 8);
  cam.y += (clamp(P.y - 14 - C.H / 2, 0, C.WH - C.H) - cam.y) * Math.min(1, dt * 8);
  shake = Math.max(0, shake - dt * 18);
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0 && state === 'play') $('banner').classList.remove('show'); }
  $('hp').style.width = P.hp / P.mhp * 100 + '%'; $('st').style.width = P.st + '%'; $('wave').textContent = wave; $('kills').textContent = kills;
}

/* ============ ОТРИСОВКА ============ */
function render() {
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, C.W, C.H);
  const cx = Math.round(cam.x + (shake ? rand(-shake, shake) : 0)), cy = Math.round(cam.y + (shake ? rand(-shake, shake) : 0));
  ctx.save(); ctx.translate(-cx, -cy);
  ctx.drawImage(mapC, 0, 0); ctx.drawImage(dcC, 0, 0);
  const list = [...props.map(p => ({ y: p.y, f: () => drawProp(p) })), ...ens.map(e => ({ y: e.y, f: () => drawEnemy(e) })), { y: P.y, f: drawKnight }];
  list.sort((a, b) => a.y - b.y); for (const o of list) o.f();
  drawSlashes();
  for (const b of projs) { R(b.x - 2, b.y - 2, 4, 4, '#c46bff'); R(b.x - 1, b.y - 1, 2, 2, '#fff'); }
  for (const p of parts) { const a = p.life / p.m; ctx.globalAlpha = a < .3 ? a / .3 : 1; R(p.x, p.y, p.s, p.s, p.c); }
  ctx.globalAlpha = 1; ctx.restore();
  lg.globalCompositeOperation = 'source-over'; lg.fillStyle = 'rgba(6,5,16,.84)'; lg.fillRect(0, 0, C.W, C.H); lg.globalCompositeOperation = 'destination-out';
  const L = [];
  for (const p of props) if (p.light) L.push([p.x, p.y - 8, p.light + Math.sin(t * 13 + p.x) * 4 + Math.random() * 3, 1]);
  L.push([P.x, P.y - 10, 48, .85]); for (const s of slashes) L.push([s.x + Math.cos(s.a) * 20, s.y - 8 + Math.sin(s.a) * 16, 40, .8]);
  for (const b of projs) L.push([b.x, b.y, 30, .8]);
  for (const l of L) { const g = lg.createRadialGradient(l[0] - cx, l[1] - cy, 2, l[0] - cx, l[1] - cy, l[2]); g.addColorStop(0, `rgba(0,0,0,${l[3]})`); g.addColorStop(1, 'rgba(0,0,0,0)'); lg.fillStyle = g; lg.fillRect(0, 0, C.W, C.H); }
  ctx.drawImage(lc, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  for (const l of L.slice(0, 6)) { const g = ctx.createRadialGradient(l[0] - cx, l[1] - cy, 2, l[0] - cx, l[1] - cy, l[2]); g.addColorStop(0, 'rgba(255,140,50,.16)'); g.addColorStop(1, 'rgba(255,140,50,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, C.W, C.H); }
  ctx.globalCompositeOperation = 'source-over';
  if (P.hurt > 0) { ctx.fillStyle = `rgba(200,20,40,${P.hurt * .6})`; ctx.fillRect(0, 0, C.W, C.H); }
  const vg = ctx.createRadialGradient(C.W / 2, C.H / 2, 60, C.W / 2, C.H / 2, 200); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, C.W, C.H);
}

/* ============ ВВОД И ЦИКЛ ============ */
function begin() { if (state === 'menu' || state === 'dead') { $('menu').classList.remove('on'); reset(); state = 'play'; } else if (state === 'pause') setPause(false); }
function setPause(on) {
  if (on && state === 'play') { state = 'pause'; const m = $('menu'); m.classList.add('on'); m.querySelector('.go').textContent = 'Пауза. Нажмите, чтобы продолжить'; }
  else if (!on && state === 'pause') { state = 'play'; $('menu').classList.remove('on'); }
}
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return; keys[e.code] = true;
  if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') want.dash = true;
  if (e.code === 'KeyR' && state === 'dead') begin();
  if ((e.code === 'KeyP' || e.code === 'Escape') && (state === 'play' || state === 'pause')) setPause(state === 'play');
  if (e.code === 'Enter') begin();
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.l = false; setPause(true); });
addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); mouse.sx = (e.clientX - r.left) * C.W / r.width; mouse.sy = (e.clientY - r.top) * C.H / r.height; });
cv.addEventListener('mousedown', e => { if (e.button === 0) mouse.l = true; if (e.button === 2) want.dash = true; });
addEventListener('mouseup', e => { if (e.button === 0) mouse.l = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
$('menu').addEventListener('click', begin);

reset(); state = 'menu'; $('menu').classList.add('on'); $('banner').classList.remove('show');
let last = performance.now();
function loop(n) {
  const dt = Math.min(.033, (n - last) / 1000); last = n;
  if (state === 'play' || state === 'dead') { if (hs > 0) hs -= dt; else update(dt); }
  else if (state === 'menu') { t += dt; updScarf(dt); }
  render(); requestAnimationFrame(loop);
}
requestAnimationFrame(loop);