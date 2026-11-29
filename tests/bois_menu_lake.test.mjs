import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function createVector3() {
  return class Vector3 {
    constructor(x = 0, y = 0, z = 0) {
      this.x = x; this.y = y; this.z = z;
    }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  };
}

function loadMenuLake(overrides = {}) {
  const src = read('js/36k-menu-lake.js');
  const Vector3 = createVector3();
  const disposables = [];
  const cam = {
    fov: 72,
    aspect: 1.6,
    position: new Vector3(0, 20, 0),
    lookedAt: null,
    projUpdated: 0,
    matrixUpdated: 0,
    lookAt(v) { this.lookedAt = { x: v.x, y: v.y, z: v.z }; },
    updateProjectionMatrix() { this.projUpdated++; },
    updateMatrixWorld() { this.matrixUpdated++; },
  };
  const bodyClasses = new Set();
  const ovEl = { style: { display: 'flex' }, dataset: {} };
  const bodyEl = {
    classList: {
      add(c) { bodyClasses.add(c); },
      remove(c) { bodyClasses.delete(c); },
      has(c) { return bodyClasses.has(c); },
    },
  };
  const katherinBodyG = { visible: true };
  const ctx = {
    THREE: { Vector3 },
    WL: 1.4,
    arSpots: [{ x: -15, z: -55, h: 3.1, a: 0.7854 }],
    treeChunks: [],
    S: { on: false, x: 0, y: 2, z: 0 },
    CIN: { on: false },
    PR: { on: false },
    STORY: { flags: {} },
    R: { shadowMap: { needsUpdate: false } },
    cam,
    uw: false,
    setUW: () => {},
    idleRendered: true,
    hAt: () => 3.0,
    performance: { now: () => 12000 },
    document: {
      body: bodyEl,
      getElementById: (id) => (id === 'ov' ? ovEl : null),
    },
    window: null,
    __katherin: { userData: { bench: { x: -15, z: -55, h: 3.1, a: 0.7854 }, bodyG: katherinBodyG } },
    __boisRegisterDisposable: (fn) => disposables.push(fn),
    addEventListener: () => {},
    removeEventListener: () => {},
    matchMedia: () => ({ matches: false }),
    ...overrides,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(src, ctx, { filename: '36k-menu-lake.js' });
  return { ctx, cam, ovEl, bodyClasses, katherinBodyG, disposables };
}

test('36k-menu-lake enters Swan Lake view, adjusts FOV, and restores FOV on exit', () => {
  const { ctx, cam, bodyClasses, disposables } = loadMenuLake();
  const api = ctx.__boisMenuLake;
  assert.ok(api);
  assert.equal(disposables.length, 1);

  assert.equal(api.enter(), true);
  assert.equal(api.isActive(), true);
  assert.equal(ctx.__boisMenuLakeActive, true);
  assert.ok(cam.fov < 60, 'menu FOV should narrow cinematically around ~54 deg');
  assert.ok(cam.position.y > ctx.WL + 1.0, 'camera should stay safely above water');
  assert.ok(cam.lookedAt, 'camera should aim at the lake & bench');

  api.markReady();
  assert.ok(bodyClasses.has('menu-3d-ready'));

  api.exit();
  assert.equal(api.isActive(), false);
  assert.equal(ctx.__boisMenuLakeActive, false);
  assert.equal(cam.fov, 72, 'exiting menu must restore gameplay FOV 72');
  assert.equal(bodyClasses.has('menu-3d-ready'), false);
});

test('36k-menu-lake refuses activation inside active gameplay or subzones (Poolrooms / Ch6)', () => {
  const playCtx = loadMenuLake({ S: { on: true } });
  assert.equal(playCtx.ctx.__boisMenuLake.enter(), false);

  const prCtx = loadMenuLake({ PR: { on: true } });
  assert.equal(prCtx.ctx.__boisMenuLake.enter(), false);

  const ch6Ctx = loadMenuLake({ __boisCh6: { on: true } });
  assert.equal(ch6Ctx.ctx.__boisMenuLake.enter(), false);
});

test('36k-menu-lake picks fallback vantage when direct terrain blocks sightline', () => {
  const { ctx } = loadMenuLake();
  const bench = { x: -15, z: -55, h: 3.1, a: 0 };
  // Ridge right at side=4.8, fwd=-2 blocks first candidates; lake water in front is below WL=1.4
  const blockerH = (x, z) => {
    if (x > -12 && x < -9 && z < -54 && z > -61) return 14;
    if (z > -52) return 0.4;
    return 3.0;
  };
  const v = ctx.__boisMenuLake._computeVantage(bench, 1.6, { hAt: blockerH, WL: 1.4 });
  assert.equal(
    ctx.__boisMenuLake._hasClearSightline(v.cx, v.cy, v.cz, bench.x, bench.h + 0.9, bench.z, { hAt: blockerH }),
    true
  );
});

test('36k-menu-lake applies parallax and supports dispose cleanup', () => {
  const { ctx, cam } = loadMenuLake();
  const api = ctx.__boisMenuLake;
  api.enter();
  const x0 = cam.position.x;
  api.setParallax(1, 0.5);
  for (let i = 0; i < 12; i++) api.step(0.05, 10 + i * 0.05);
  assert.notEqual(cam.position.x, x0, 'parallax should gently shift camera position');
  api.dispose();
  assert.equal(api.isActive(), false);
  assert.equal(cam.fov, 72);
});

test('index.html removes static SVG #menuScene and wires 36k-menu-lake before boot', () => {
  const html = read('index.html');
  assert.equal(/<svg[^>]+id="menuScene"/.test(html), false);
  assert.match(html, /id="menuBackdrop"/);
  const lakeIdx = html.indexOf('js/36k-menu-lake.js');
  const sceneIdx = html.indexOf('js/ui/menu-scene.js');
  const bootIdx = html.indexOf('js/37-boot.js');
  assert.ok(lakeIdx > 0 && lakeIdx < sceneIdx && sceneIdx < bootIdx);
});

test('30-katherin keeps Katherin hidden during menu mode on pre-meeting saves', () => {
  const kathSrc = read('js/30-katherin.js');
  assert.match(kathSrc, /hideForMenuSpoiler\s*=\s*menuLake\s*&&\s*!fNow\.metKatherin/);
});
