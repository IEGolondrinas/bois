import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function makeDomEnv() {
  const byId = {};
  const docListeners = [];
  const winListeners = [];
  const removedDoc = [];
  const removedWin = [];
  const clearedTimeouts = [];
  const clearedIntervals = [];
  const cancelledRafs = [];
  const removedNodes = [];

  const makeEl = (tag = 'div', id = '') => {
    const cls = new Set();
    const elListeners = [];
    const el = {
      tagName: String(tag).toUpperCase(),
      id,
      type: '',
      value: '',
      textContent: '',
      _innerHTML: '',
      style: {},
      dataset: {},
      children: [],
      firstElementChild: null,
      classList: {
        add: (...a) => a.forEach((c) => cls.add(c)),
        remove: (...a) => a.forEach((c) => cls.delete(c)),
        toggle: (c, f) => (f === undefined ? (cls.has(c) ? cls.delete(c) : cls.add(c)) : f ? cls.add(c) : cls.delete(c)),
        contains: (c) => cls.has(c),
      },
      setAttribute() {},
      appendChild(c) {
        this.children.push(c);
        this.firstElementChild = this.children[0] || null;
        if (c.id) byId[c.id] = c;
        return c;
      },
      addEventListener(t, f, o) { elListeners.push({ t, f, o }); },
      removeEventListener(t, f, o) { el._removed = (el._removed || 0) + 1; },
      querySelector(sel) {
        if (sel.startsWith('#')) return byId[sel.slice(1)] || makeEl('div', sel.slice(1));
        return makeEl('button');
      },
      querySelectorAll() { return []; },
      closest() { return null; },
      contains() { return false; },
      focus() {},
      click() {},
      remove() { removedNodes.push(this); },
      get innerHTML() { return this._innerHTML; },
      set innerHTML(v) {
        this._innerHTML = String(v);
        const m = [...this._innerHTML.matchAll(/id="([^"]+)"/g)];
        for (const hit of m) if (!byId[hit[1]]) byId[hit[1]] = makeEl('div', hit[1]);
      },
    };
    return el;
  };

  for (const id of [
    'ov', 'go', 'c', 'tb', 'bj', 'be', 'bh', 'st',
    'menuModalLayer', 'settingsModal', 'historyModal', 'creditsModal', 'exitModal',
    'menuSettings', 'menuHistory', 'menuCredits', 'menuExit',
    'menuQuality', 'menuSound', 'menuNature', 'menuSens', 'menuWeather', 'menuVol', 'menuBob', 'menuInvY', 'confirmExit', 'exitHint',
  ]) {
    const el = makeEl('div', id);
    if (id === 'st') el.firstElementChild = makeEl('div');
    byId[id] = el;
  }

  const head = makeEl('head');
  const body = makeEl('body');
  const doc = {
    head,
    body,
    hidden: false,
    pointerLockElement: null,
    createElement: (t) => makeEl(t),
    getElementById: (id) => byId[id] || null,
    querySelectorAll: () => [],
    exitPointerLock() {},
    addEventListener(t, f, o) { docListeners.push({ t, f, o }); },
    removeEventListener(t, f, o) { removedDoc.push({ t, f, o }); },
  };

  return {
    byId, doc, docListeners, winListeners, removedDoc, removedWin,
    clearedTimeouts, clearedIntervals, cancelledRafs, removedNodes,
  };
}

test('Katherin follow-ups, Chapter 7 script, and notebook explicitly frame present-day talks as imagined reconstruction', () => {
  const cinSrc = read('js/23-cinematics.js');
  assert.match(cinSrc, /l-reconstruccion/);
  assert.match(cinSrc, /reconstruccion:'RECONSTRUCCIÓN'/);

  // Katherin follow-ups (both first revisit and subsequent revisits)
  const katSrc = read('js/30-katherin.js');
  const start = katSrc.indexOf('function canInteractWithKatherin()');
  const end = katSrc.search(/try\s*\{\s*buildKatherin\(\)/);
  const katSb = {
    THREE: { Vector3: function (x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } },
    STORY: { flags: { metKatherin: 1 } },
    PC: { night: 0 },
    WX: { st: { rain: 0 } },
    tod: 0,
    S: { on: true, x: 0, z: 0, y: 0 },
    CIN: { on: false },
    PR: { on: false },
    CAR: { on: false },
    storyFlag: (k, v) => { katSb.STORY.flags[k] = v; },
    showMsg: () => {},
    katherinCh3Pad: () => {},
    played: [],
    playCinematic: (lines, _cb, opts) => { katSb.played.push({ lines, opts }); },
    window: { __katherin: { visible: true, position: { x: 0, y: 0, z: 0 }, userData: {} } },
  };
  vm.createContext(katSb);
  vm.runInContext(katSrc.slice(start, end) + '; this.interactKatherin = interactKatherin;', katSb);

  katSb.interactKatherin();
  const firstVisit = katSb.played[0];
  assert.equal(firstVisit.opts.location, 'PARQUE DE LOS CISNES · RECONSTRUCCIÓN');
  assert.ok(firstVisit.lines.some((l) => l.layer === 'reconstruccion' && /No es una conversación que haya ocurrido/i.test(l.t)));

  katSb.interactKatherin();
  const secondVisit = katSb.played[1];
  assert.ok(secondVisit.lines.some((l) => l.layer === 'reconstruccion' && /imaginado/i.test(l.t)));

  // Chapter 7 script
  const ch7Src = read('js/36g-chapter7.js');
  const ch7Sb = {
    THREE: { Vector3: function (x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } },
    STORY: { flags: { ch6_complete: 1 } },
    S: { on: true, x: 0, z: 0 },
    CIN: { on: false },
    AU: {},
    PR: { on: false },
    storyFlag: () => {},
    saveStory: () => {},
    showMsg: () => {},
    played: [],
    playCinematic: (lines, cb, opts) => { ch7Sb.played.push({ lines, cb, opts }); },
    interactKatherin: () => false,
    bgMission: () => ({ title: 'base', clue: '' }),
    bgTarget: () => null,
    window: { __katherin: { visible: true, position: { x: 1, y: 0, z: 1 } } },
    setInterval: () => 0,
    clearInterval: () => {},
    console,
  };
  vm.createContext(ch7Sb);
  vm.runInContext(ch7Src + '; this.IK = interactKatherin;', ch7Sb);
  ch7Sb.IK();
  assert.equal(ch7Sb.played[0].opts.location, 'PARQUE DE LOS CISNES · RECONSTRUCCIÓN');
  assert.ok(ch7Sb.played[0].lines.some((l) => l.layer === 'reconstruccion' && /No es una conversación que haya ocurrido/i.test(l.t)));

  // Notebook pages
  const nbSrc = read('js/30f-notebook-pages.js');
  assert.match(nbSrc, /reconstrucción y no su voz real/i);
  assert.match(nbSrc, /lo que imaginé después/i);
});

test('All audited UI/input/chapter modules register and execute idempotent dispose() routines cleanly', () => {
  const env = makeDomEnv();
  const disposables = [];
  const sandbox = {
    window: null,
    document: env.doc,
    THREE: {
      Vector3: function (x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; },
      Group: function () { return { add() {}, position: { set() {} }, rotation: { x: 0, y: 0 }, traverse() {}, visible: false }; },
      BoxGeometry: function () {}, OctahedronGeometry: function () {}, TorusGeometry: function () {},
      SphereGeometry: function () {}, CylinderGeometry: function () {}, RingGeometry: function () {}, PlaneGeometry: function () {},
      MeshBasicMaterial: function () { return {}; }, MeshStandardMaterial: function () { return {}; },
      Mesh: function () { return { position: { set() {}, y: 0 }, rotation: { set() {}, x: 0 }, scale: { set() {}, setScalar() {} }, material: {}, add() {}, traverse() {} }; },
      CanvasTexture: function () { return {}; },
      AdditiveBlending: 2, DoubleSide: 2, sRGBEncoding: 3001,
    },
    S: { on: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fly: false, sw: false, vy: 0 },
    CAR: { on: false },
    PR: { on: false, step() {}, enter() {} },
    CIN: { on: false },
    AU: { on: true, ctx: null },
    MU: { on: true },
    WX: { st: { mode: 0, rain: 0, fog: 0, sc: 0 }, names: ['Auto'], season() {}, setMode: () => 0 },
    BOIS_OPT: { vol: 1, bob: true, invY: false },
    STORY: { flags: {} },
    PHOTOS: [],
    CAM_PHOTOS: [],
    BEACH: [0, 0],
    WL: 1.4,
    SENS: 0.0022,
    qi: 2,
    touch: false,
    dpr: 1,
    idleRendered: false,
    innerWidth: 1280,
    innerHeight: 720,
    cam: { aspect: 1, fov: 60, position: { x: 0, y: 2, z: 0, set() {}, copy() {} }, rotation: { x: 0, y: 0, z: 0, set() {}, copy() {}, clone() { return { x: 0, y: 0, z: 0 }; } }, updateProjectionMatrix() {}, updateMatrixWorld() {}, getWorldDirection() {} },
    R: { setPixelRatio() {}, setSize() {} },
    ground: () => 2,
    hAt: () => 2,
    nearB: () => false,
    todCycle() {},
    saveStory() {},
    storyFlag() {},
    showMsg() {},
    localStorage: { getItem: () => null, setItem() {} },
    sessionStorage: { getItem: () => null, removeItem() {} },
    $: (id) => env.byId[id] || null,
    addEventListener: (t, f, o) => env.winListeners.push({ t, f, o }),
    removeEventListener: (t, f, o) => env.removedWin.push({ t, f, o }),
    setTimeout: (_f, _ms) => 101,
    clearTimeout: (id) => env.clearedTimeouts.push(id),
    setInterval: (_f, _ms) => 202,
    clearInterval: (id) => env.clearedIntervals.push(id),
    requestAnimationFrame: (_f) => 303,
    cancelAnimationFrame: (id) => env.cancelledRafs.push(id),
    performance, Math, Array, Object, Number, String, JSON, Date, Set, Promise, KeyboardEvent: function () {},
    console: { warn() {}, error() {}, log() {} },
    __boisDisposables: disposables,
    __boisRegisterDisposable: (fn) => { disposables.push(fn); return fn; },
    TRAIL_MASK_B64: Buffer.from(new Uint8Array(32768)).toString('base64'),
    NV: 0, pos: new Float32Array(0), wmRaw: new Uint8Array(0),
    BOIS_CH5_PHOTO: 'data:image/png;base64,',
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);

  for (const rel of [
    'js/23-cinematics.js',
    'js/11-player-input.js',
    'js/ui/menu-modals.js',
    'js/24-camera-album.js',
    'js/26-guide-map.js',
    'js/36c-chapter5.js',
    'js/36g-chapter7.js',
  ]) {
    vm.runInContext(read(rel), sandbox);
  }

  assert.equal(disposables.length, 7, 'all 7 modules should register dispose functions');

  // Invoke every disposable twice to guarantee idempotency and zero throws
  for (const fn of disposables) {
    assert.doesNotThrow(() => fn());
    assert.doesNotThrow(() => fn());
  }

  assert.ok(env.removedDoc.some((e) => e.t === 'keydown'));
  assert.ok(env.removedDoc.some((e) => e.t === 'click'));
  assert.ok(env.removedWin.some((e) => e.t === 'resize'));
  assert.ok(env.clearedIntervals.includes(202));
  assert.ok(env.clearedTimeouts.includes(101));
});

test('Curation removes duplicate recaps and package.json exposes reproducible dist script', () => {
  const wm = read('js/36j-world-memories.js');
  assert.match(wm, /Ven, siéntate aquí para ver el paso/);
  assert.equal(/Ya puedes subir/.test(wm), false, 'wm_sara must not duplicate the 16:12 mirror wait recap');

  const c6 = read('js/36e-chapter6.js');
  const finalMatch = c6.match(/function scene_final\(\)\s*\{[\s\S]*?\n    \}/);
  assert.ok(finalMatch);
  assert.equal(/El inteligente, el útil/.test(finalMatch[0]), false, 'scene_final should not repeat the 4-alcove label list');

  const pkg = JSON.parse(read('package.json'));
  assert.equal(typeof pkg.scripts.dist, 'string');
  assert.match(pkg.scripts.dist, /tools\/build\.py/);
  assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'BOIS_IO.html')));
  assert.ok(fs.statSync(path.join(ROOT, 'dist', 'BOIS_IO.html')).size > 1024 * 1024);
});
