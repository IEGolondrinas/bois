import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('v190 version unification holds across core, poolrooms, telemetry, HTML, and package.json', () => {
  const pkg = JSON.parse(read('package.json'));
  const html = read('index.html');
  const core = read('js/01-core-renderer.js');
  const pool = read('js/18-poolrooms.js');
  const tel = read('js/37c-telemetry.js');

  assert.equal(pkg.version, '1.90.0');
  assert.match(html, /<title>BOIS\.IO v190 /);
  assert.match(html, /<footer id="menuVer">v190 · BOIS Telemetry y modo desarrollador<\/footer>/);
  assert.match(core, /window\.BOIS_VERSION='v190'/);
  assert.match(core, /window\.BOIS_SEMVER='1\.90\.0'/);
  assert.equal(/v194/.test(pool), false, 'Poolrooms must not carry stray v194 label');
  assert.equal(/'v189'/.test(tel), false, 'Telemetry must not hardcode stale v189');
});

test('382 timeline separates Aug 10 ICFES exam, Oct 10 result, and Oct 29 Golondrinas rehearsal', () => {
  const ch4 = read('js/31-chapter4.js');
  const frags = {};
  vm.runInNewContext(
    ch4.slice(ch4.indexOf('const CH4_FRAGMENTS'), ch4.indexOf('function ch4FragmentNear')) + '; this.CH4_FRAGMENTS = CH4_FRAGMENTS;',
    frags
  );
  const board = frags.CH4_FRAGMENTS.find((f) => f.id === 'board');
  assert.ok(board);
  assert.match(board.lines[0].stamp, /10 \/ 08 → 10 \/ 10 \/ 2025/);
  assert.match(board.lines[0].t, /10 de agosto/);
  assert.match(board.lines[0].t, /10 de octubre de 2025.*382/);
  assert.match(board.lines[0].t, /29 de octubre.*Golondrinas/);

  const nb = {};
  vm.runInNewContext(
    read('js/30f-notebook-pages.js') + '; this.NTB_PAGES = NTB_PAGES;',
    Object.assign(nb, {
      STORY: { flags: {} },
      setInterval: () => 0,
      clearInterval: () => {},
      console,
      window: {},
    })
  );
  const ago = nb.NTB_PAGES.find((p) => p.id === 'ago');
  const oct10 = nb.NTB_PAGES.find((p) => p.id === 'oct10');
  assert.ok(ago && oct10);
  assert.equal(/382/.test(ago.date + ' ' + ago.t), false, 'Aug 10 exam page must not contain 382 score');
  assert.match(oct10.date, /10 de octubre de 2025/);
  assert.match(oct10.t, /382/);
  assert.ok(ago.sort < oct10.sort && oct10.sort < nb.NTB_PAGES.find((p) => p.id === 'sep').sort);
});

test('Oct 29 rehearsal separates puppy play, Tchaikovsky/"Qué miedo", and "Ven, siéntate aquí para ver el paso"', () => {
  const hp = {};
  vm.runInNewContext(read('data/hidden-photos.js') + '; this.PHOTOS = PHOTOS;', hp);
  assert.equal(hp.PHOTOS.length, 6);
  const empty = hp.PHOTOS.find((p) => p.id === 'empty');
  assert.ok(empty);
  assert.equal(/mientras sonaba Tchaikovsky/i.test(empty.layers.fact), false);
  assert.equal(/Ven, siéntate aquí/i.test(empty.layers.thought2025), false);
  assert.match(empty.layers.fact, /perrito de la casa/i);
  assert.match(empty.layers.thought2025, /no se va a repetir exactamente así/);

  const sbx = read('js/30e-swanbox.js');
  assert.match(sbx, /Durante aquel ensayo del 29 de octubre sonó Tchaikovsky; en otro momento de la tarde Katherin jugaba con el perrito\./);

  const nb = {};
  vm.runInNewContext(read('js/30f-notebook-pages.js') + '; this.NTB_PAGES = NTB_PAGES;', Object.assign(nb, {
    STORY: { flags: {} }, setInterval: () => 0, clearInterval: () => {}, console, window: {},
  }));
  const paso = nb.NTB_PAGES.find((p) => p.id === 'paso');
  assert.ok(paso && !paso.from);
  assert.match(paso.t, /Ven, siéntate aquí para ver el paso/);

  const wm = read('js/36j-world-memories.js');
  assert.match(wm, /Ven, siéntate aquí para ver el paso/);
});

test('Katherin dialogue never violates plausibility or speaks UI keys', () => {
  const kat = read('js/30-katherin.js');
  const start = kat.indexOf('function canInteractWithKatherin()');
  const end = kat.search(/try\s*\{\s*buildKatherin\(\)/);
  const ctx = {
    THREE: { Vector3: function () {} },
    STORY: { flags: {} },
    PC: { night: 0 },
    WX: { st: { rain: 0 } },
    tod: 0,
    S: { on: true, x: 0, z: 0, y: 0 },
    CIN: { on: false },
    PR: { on: false },
    CAR: { on: false },
    storyFlag: () => {},
    showMsg: () => {},
    katherinCh3Pad: () => {},
    playCinematic: (lines) => { ctx.lastLines = lines; },
    window: { __katherin: { visible: true, position: { x: 0, y: 0, z: 0 }, userData: {} } },
  };
  vm.createContext(ctx);
  vm.runInContext(kat.slice(start, end) + '; this.KATHERIN_TALKS = KATHERIN_TALKS; this.interactKatherin = interactKatherin;', ctx);

  for (const stagePool of Object.values(ctx.KATHERIN_TALKS)) {
    for (const convo of stagePool) {
      for (const line of convo) {
        if (line.who === 'Katherin') {
          assert.equal(/audio que hicieron/i.test(line.t), false);
          assert.equal(/ensayo de la casa grande también había silencio/i.test(line.t), false);
          assert.equal(/\(F\)|edificio de salones/i.test(line.t), false);
        }
      }
    }
  }
  ctx.interactKatherin();
  const katIntroLines = ctx.lastLines.filter((l) => l.who === 'Katherin').map((l) => l.t).join(' ');
  assert.equal(/\(F\)|edificio de salones/i.test(katIntroLines), false);
});

test('Dynamic systems expose working dispose() routines and clean up resources/listeners/timers', () => {
  const clearedIntervals = [];
  const clearedTimeouts = [];
  const removedDoc = [];
  const removedWin = [];
  const removedNodes = [];
  const disposedObjects = [];

  const makeEl = () => ({
    id: '',
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, contains: () => false },
    children: [],
    setAttribute() {},
    appendChild(c) { this.children.push(c); return c; },
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => makeEl(),
    remove() { removedNodes.push(this); },
  });

  // 1) Telemetry + Debug dispose unit test
  const telWin = {
    BOIS_VERSION: 'v190',
    BOIS_DEV: true,
    performance, Date, Math, JSON, Object, Array, Number, String, Error, Promise,
    Blob: class {}, URL: { createObjectURL: () => '', revokeObjectURL() {} },
    localStorage: { getItem: () => null, setItem() {} },
    navigator: { userAgent: 'node', hardwareConcurrency: 4 },
    screen: { width: 1280, height: 720 }, innerWidth: 1280, innerHeight: 720,
    setInterval: () => 42,
    clearInterval: (id) => clearedIntervals.push(id),
    setTimeout: () => 99,
    clearTimeout: (id) => clearedTimeouts.push(id),
    requestAnimationFrame: () => 77,
    cancelAnimationFrame: () => {},
    matchMedia: () => ({ matches: true }),
    addEventListener: () => {},
    removeEventListener: (t) => removedWin.push(t),
    document: {
      readyState: 'complete',
      hidden: false,
      body: makeEl(),
      head: makeEl(),
      createElement: () => makeEl(),
      getElementById: () => makeEl(),
      addEventListener: () => {},
      removeEventListener: (t) => removedDoc.push(t),
    },
    console: { warn() {}, error() {}, log() {} },
    __boisDisposables: [],
    __boisRegisterDisposable(fn) { this.__boisDisposables.push(fn); return fn; },
  };
  telWin.window = telWin;
  vm.createContext(telWin);
  vm.runInContext(read('js/37c-telemetry.js'), telWin);
  vm.runInContext(read('js/37b-debug.js'), telWin);

  assert.equal(typeof telWin.BOIS_TELEMETRY.dispose, 'function');
  assert.equal(typeof telWin.BOIS_DEBUG.dispose, 'function');
  assert.equal(telWin.__boisDisposables.length, 2);

  for (const fn of telWin.__boisDisposables) fn();
  assert.ok(clearedIntervals.includes(42), 'telemetry intervals should be cleared');
  assert.ok(removedWin.includes('keydown') && removedWin.includes('error'), 'window listeners should be removed');
  assert.ok(removedDoc.includes('visibilitychange') && removedDoc.includes('keydown'), 'document listeners should be removed');
  assert.ok(removedNodes.length >= 3, 'telemetry button & debug DOM elements should be removed');
  assert.equal(!!telWin.console.warn.__tel, false, 'console.warn wrapper should be restored');

  // 2) Night train + World memories dispose unit test
  const sceneChildren = [];
  const fakeMesh = () => ({
    position: { set() {}, copy() {} },
    rotation: { set() {} },
    scale: { set() {}, setScalar() {} },
    userData: {},
    geometry: { dispose() { disposedObjects.push('geo'); } },
    material: { dispose() { disposedObjects.push('mat'); }, opacity: 1 },
    children: [],
    add(...a) { this.children.push(...a); },
    traverse(fn) { fn(this); for (const c of this.children) if (c.traverse) c.traverse(fn); else fn(c); },
  });
  const THREE = new Proxy({}, {
    get: (_t, k) => {
      if (k === 'Vector3') return function () { return { x: 0, y: 0, z: 0, set() { return this; } }; };
      if (/Geometry$/.test(String(k))) return function () { return { dispose() { disposedObjects.push('geo'); } }; };
      if (/Material$/.test(String(k))) return function () { return { dispose() { disposedObjects.push('mat'); }, opacity: 1 }; };
      if (k === 'CanvasTexture') return function () { return { dispose() { disposedObjects.push('tex'); } }; };
      return function () { return fakeMesh(); };
    },
  });
  const baseLife = () => {};
  const worldWin = {
    THREE,
    scene: {
      add(o) { sceneChildren.push(o); },
      remove(o) { const i = sceneChildren.indexOf(o); if (i >= 0) sceneChildren.splice(i, 1); },
    },
    BOIS_LIFE: baseLife,
    document: { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) },
    S: { on: true, x: 0, y: 5, z: 0 },
    CIN: { on: false }, CAR: { on: false }, PR: { on: false },
    STORY: { flags: {} },
    WL: 1.4,
    hAt: () => 5,
    ground: () => 5,
    performance, Math, Object, Array, Set,
    __boisDisposables: [],
    __boisRegisterDisposable(fn) { this.__boisDisposables.push(fn); return fn; },
  };
  worldWin.window = worldWin;
  worldWin.globalThis = worldWin;
  vm.createContext(worldWin);
  vm.runInContext(read('js/36h-night-train.js'), worldWin);
  vm.runInContext(read('js/36j-world-memories.js'), worldWin);

  assert.equal(worldWin.__boisWorldMemoriesGetSpots().length, 3);
  assert.equal(sceneChildren.length, 3);
  assert.notEqual(worldWin.BOIS_LIFE, baseLife);

  for (const fn of worldWin.__boisDisposables) fn();
  assert.equal(sceneChildren.length, 0, 'all keepsake meshes should be removed from scene');
  assert.equal(worldWin.BOIS_LIFE, baseLife, 'night train should restore prior BOIS_LIFE callback');
  assert.ok(disposedObjects.length > 0, 'geometries/materials/textures should be disposed');
});
