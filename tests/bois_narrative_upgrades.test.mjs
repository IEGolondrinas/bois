import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function makeEl(tag = 'div', byId = null) {
  const attrs = {};
  const cls = new Set();
  const children = [];
  const listeners = {};
  const style = {};
  let _innerHTML = '';
  let _textContent = '';
  const el = {
    tagName: String(tag).toUpperCase(),
    id: '',
    type: '',
    children,
    style,
    dataset: {},
    className: '',
    classList: {
      add: (...a) => a.forEach((c) => cls.add(c)),
      remove: (...a) => a.forEach((c) => cls.delete(c)),
      toggle: (c, f) => (f === undefined ? (cls.has(c) ? cls.delete(c) : cls.add(c)) : f ? cls.add(c) : cls.delete(c)),
      contains: (c) => cls.has(c),
    },
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k]; },
    appendChild(ch) {
      children.push(ch);
      ch.parentNode = el;
      if (byId && ch.id) byId[ch.id] = ch;
      return ch;
    },
    addEventListener(t, f) { (listeners[t] ||= []).push(f); },
    click() { for (const f of (listeners.click || [])) f({ target: el, preventDefault() {}, stopPropagation() {} }); },
    querySelector(sel) {
      if (sel.startsWith('#') && byId && byId[sel.slice(1)]) return byId[sel.slice(1)];
      if (sel.startsWith('.')) {
        const nm = sel.slice(1);
        for (const ch of children) if ((ch.className || '').split(/\s+/).includes(nm)) return ch;
      }
      return null;
    },
    querySelectorAll(sel) {
      if (sel.startsWith('.')) {
        const nm = sel.slice(1);
        return children.filter((c) => (c.className || '').split(/\s+/).includes(nm));
      }
      return [];
    },
    get innerHTML() { return _innerHTML; },
    set innerHTML(v) {
      _innerHTML = String(v);
      children.length = 0;
      if (_innerHTML.includes('cinTxt')) {
        for (const subId of ['cinTxt', 'cinChoices', 'cinHint']) {
          const sub = makeEl('div', byId);
          sub.id = subId;
          children.push(sub);
          if (byId) byId[subId] = sub;
        }
      } else if (el.id === 'cinChoices') {
        const re = /data-choice-idx="(\d+)"[^>]*>[\s\S]*?<span>([^<]*)<\/span><\/button>/g;
        let m;
        while ((m = re.exec(_innerHTML))) {
          const b = makeEl('button', byId);
          b.className = 'cin-choice-btn';
          b.dataset.choiceIdx = m[1];
          b.textContent = m[2];
          b.closest = (s) => (s === '.cin-choice-btn' ? b : null);
          children.push(b);
        }
      }
    },
    get textContent() { return _textContent; },
    set textContent(v) { _textContent = String(v); },
  };
  return el;
}

test('23-cinematics supports interactive choices, blocks Space while choosing, and routes digit/click picks', () => {
  const src = read('js/23-cinematics.js');
  const byId = {};
  const head = makeEl('head', byId);
  const body = makeEl('body', byId);
  const docListeners = [];
  const winListeners = [];
  const doc = {
    head,
    body,
    createElement(tag) { return makeEl(tag, byId); },
    getElementById(id) { return byId[id] || null; },
    exitPointerLock() {},
    addEventListener(t, f, c) { docListeners.push({ t, f, c }); },
  };
  const timers = [];
  const ctx = {
    document: doc,
    THREE: { Vector3: function (x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } },
    S: { on: true, x: 0, y: 1.7, z: 0, yaw: 0, pitch: 0 },
    cam: { position: { x: 0, y: 1.7, z: 0, copy() {}, set() {} }, rotation: { x: 0, y: 0, z: 0, set() {}, copy() { return this; }, clone() { return { x: 0, y: 0, z: 0 }; } }, updateMatrixWorld() {} },
    keys: {},
    CAR: { on: false },
    PR: { on: false },
    $: (id) => byId[id] || null,
    addEventListener: (t, f, c) => winListeners.push({ t, f, c }),
    requestAnimationFrame: (f) => { f(); return 1; },
    setTimeout: (f, ms) => { const id = timers.length + 1; timers.push({ id, f, ms, active: true }); return id; },
    clearTimeout: (id) => { const t = timers.find((x) => x.id === id); if (t) t.active = false; },
    Math, Array, Object, Number, String,
    window: null,
  };
  ctx.window = ctx;
  for (const id of ['ov', 'tb', 'carHud']) {
    const el = makeEl('div', byId);
    el.id = id;
    byId[id] = el;
  }
  vm.createContext(ctx);
  vm.runInContext(src + '; globalThis.__CIN = CIN;', ctx);
  const CIN = ctx.__CIN;

  const flushRenderTimers = () => {
    for (const t of timers) {
      if (t.active && t.ms === 260) { t.active = false; t.f(); }
    }
  };

  let picked = null;
  let finished = false;
  ctx.playCinematic([
    { t: 'Primera línea' },
    {
      t: 'Pregunta de prueba',
      choices: [
        { label: 'Seguir callado', next: [{ t: 'Respuesta A' }] },
        { label: 'Hablar claro', onPick: () => { picked = 'B'; return [{ t: 'Respuesta B' }]; } },
      ],
    },
    { t: 'Línea final' },
  ], () => { finished = true; });
  flushRenderTimers();

  assert.equal(CIN.on, true);
  assert.ok(byId.cinTxt.innerHTML.includes('Primera'));

  // Advance to the choice line
  ctx.cinAdvance();
  flushRenderTimers();
  assert.equal(CIN.awaitingChoice, true);
  assert.ok(byId.cinTxt.innerHTML.includes('Pregunta'));
  assert.equal(byId.cinChoices.children.length, 2);

  // Pressing Space should NOT bypass the choice
  for (const l of docListeners) {
    if (l.t === 'keydown') l.f({ code: 'Space', repeat: false, preventDefault() {}, stopPropagation() {} });
  }
  assert.equal(CIN.awaitingChoice, true, 'Space must not advance while awaiting choice');

  // Press Digit2 to pick second choice
  for (const l of docListeners) {
    if (l.t === 'keydown') l.f({ code: 'Digit2', repeat: false, preventDefault() {}, stopPropagation() {} });
  }
  flushRenderTimers();
  assert.equal(picked, 'B');
  assert.equal(CIN.awaitingChoice, false);
  assert.ok(byId.cinTxt.innerHTML.includes('Respuesta'));

  ctx.cinAdvance();
  flushRenderTimers();
  assert.ok(byId.cinTxt.innerHTML.includes('Línea'));

  ctx.cinAdvance();
  assert.equal(CIN.on, false);
  assert.equal(finished, true);
});

test('36e-chapter6 guides Valeria & Ventanas before bridges/final window and minifies identically', () => {
  const c6 = read('js/36e-chapter6.js');
  const c6Min = read('js/36e-chapter6.min.js');
  assert.match(c6, /M6\.pts\.push\(\{[\s\S]{0,120}id:\s*'valeria'[\s\S]{0,160}flag:\s*'ch6_valeria'/);
  assert.equal(/id:\s*'valeria'[^}]*\bopt:\s*true\b/.test(c6), false, 'valeria must not be optional');
  assert.equal(/id:\s*'ventanas'[^}]*\bopt:\s*true\b/.test(c6), false, 'ventanas must not be optional');
  assert.match(c6, /const o1 = !!\(f\.ch6_aula && f\.ch6_nino && f\.ch6_cierre && f\.ch6_valeria\)/);
  assert.match(c6, /id:\s*'ventana'[\s\S]{0,140}ok:\s*\(\)\s*=>\s*!!FL\(\)\.ch6_frase\s*&&\s*!!FL\(\)\.ch6_ventanas/);
  assert.match(c6, /choices:\s*\[\s*\{\s*label:/, 'scene_valeria / scene_vacio should include interactive choices');
  assert.match(c6Min, /ch6_ventanas/);
  assert.match(c6Min, /choices:/);
});

test('36c-chapter5 has 4 optional note cells that do not block roomsDone()', () => {
  const c5 = read('js/36c-chapter5.js');
  for (const id of ['note_steven', 'note_sara', 'note_valeria', 'note_prof']) {
    assert.ok(c5.includes(`'${id}'`), `Missing poolrooms note ${id}`);
  }
  assert.match(c5, /if\(p\.opt\|\|/);
  assert.equal(/dieciocho compañeros divididos en dos grupos/i.test(c5), false);
});

test('36g-chapter7 includes an interactive choice and 30-katherin keeps farewell notebook visible after ch7_presencia', () => {
  const c7 = read('js/36g-chapter7.js');
  assert.match(c7, /choices:\s*\[\s*\{\s*label:/);

  const kat = read('js/30-katherin.js');
  assert.match(kat, /isBenchBook\s*=\s*true/);
  assert.match(kat, /g\.userData\.bodyG\s*=\s*bodyG/);
  assert.match(kat, /window\.__boisKatherinDeparted\s*=\s*katherinDeparted/);
  assert.match(kat, /if\s*\(bodyG\.visible\s*===\s*depNow\)\s*bodyG\.visible\s*=\s*!depNow/);
  assert.match(kat, /if\s*\(katherinDeparted\(\)\)/);
});

test('28-car-radio adds Memoria · Frecuencia 29 and 36h-night-train unlocks tren notebook page', () => {
  const radio = read('js/28-car-radio.js');
  assert.match(radio, /name:\s*'Memoria · Frecuencia 29'/);
  assert.match(radio, /function carRadioStoryMood\(\)/);

  const train = read('js/36h-night-train.js');
  assert.match(train, /STORY\.flags\.night_train_seen\s*=\s*1/);

  const nb = read('js/30f-notebook-pages.js');
  assert.match(nb, /id:\s*'tren'/);
  assert.match(nb, /STORY\.flags\.night_train_seen/);
});

test('24-camera-album renders distinct CSS classes and headers across mixed, sep, and quiet stages', () => {
  const album = read('js/24-camera-album.js');
  assert.match(album, /\.cam-layers\.is-mixed/);
  assert.match(album, /\.cam-layers\.is-sep/);
  assert.match(album, /\.cam-layers\.is-quiet/);
  assert.match(album, /is-quiet \.cam-layer\.l-2025 \.cam-ltxt\{[^}]*line-through/);
  assert.match(album, /cam-stage-hdr/);
});

test('36j-world-memories builds 3 dry keepsakes and handles KeyE interaction & journal summary', () => {
  const src = read('js/36j-world-memories.js');
  const vec = () => {
    const v = { x: 0, y: 0, z: 0, set(a, b, c) { v.x = a; v.y = b; v.z = c; return v; } };
    return v;
  };
  class Obj {
    constructor() {
      this.userData = {};
      this.position = vec();
      this.rotation = vec();
      this.scale = Object.assign(vec(), { x: 1, y: 1, z: 1 });
      this.children = [];
      this.visible = true;
      this.material = { opacity: 1 };
    }
    add(...o) { this.children.push(...o); }
  }
  const THREE = new Proxy({}, {
    get: (_t, k) => {
      if (k === 'Vector3') return function (x = 0, y = 0, z = 0) { return { x, y, z }; };
      if (/Geometry$/.test(String(k))) return function () { return {}; };
      if (/Material$/.test(String(k))) return function (o) { return Object.assign({ opacity: 1 }, o || {}); };
      return function () { return new Obj(); };
    },
  });
  let lastCine = null;
  let msg = '';
  const ctx = {
    THREE,
    scene: new Obj(),
    S: { on: true, x: -17.5, z: 402.5 },
    CAR: { on: false },
    PR: { on: false },
    CIN: { on: false },
    STORY: { flags: {} },
    WL: 1.4,
    hAt: () => 5.0,
    ground: () => 5.0,
    storyFlag: (k, v) => { ctx.STORY.flags[k] = v; },
    showMsg: (m) => { msg = m; },
    playCinematic: (lines, cb, opts) => { lastCine = { lines, cb, opts }; },
    performance: { now: () => 1000 },
    Math, Object, window: null,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(src, ctx);

  ctx.__boisWorldMemoriesTick(0.1, 1.0);
  const spots = ctx.__boisWorldMemoriesGetSpots();
  assert.equal(spots.length, 3);
  for (const s of spots) assert.ok(s.y >= 2.15, `${s.id} should sit on dry ground`);
  assert.match(msg, /Gorra y termo \(Steven\)/);

  const handled = ctx.__boisWorldMemoryInteract();
  assert.equal(handled, true);
  assert.ok(lastCine && lastCine.lines.length >= 6);
  lastCine.cb();
  assert.equal(ctx.STORY.flags.wm_steven, 1);
  assert.equal(ctx.__boisWorldMemoriesSummary().found, 1);
  assert.equal(ctx.__boisWorldMemoriesSummary().total, 3);
});
