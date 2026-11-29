import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('Album removes 5 words duplicate, photos use updated art, and puppy uses real JPEG + 60fps leg pivots', () => {
  const camSrc = read('data/camera-photos.js');
  const ctx = {};
  vm.runInNewContext(camSrc + '; globalThis.__CP = CAM_PHOTOS;', ctx);
  assert.equal(ctx.__CP.length, 3);
  assert.equal(camSrc.includes('Cinco palabras'), false);

  const alb = read('js/24-camera-album.js');
  assert.match(alb, /id="camStoryCount">3<\/span>/);

  const ch1 = read('js/28b-chapter1-awakening.js');
  assert.equal(/5 palabras|cinco palabras/i.test(ch1), false);

  const puppy = read('js/30c-puppy.js');
  assert.match(puppy, /data:image\/jpeg;base64,/);
  assert.match(puppy, /legPivots/);
  assert.match(puppy, /bodyPivot/);

  const loop = read('js/21-main-loop-config.js');
  assert.match(loop, /if\(window\.__boisPuppyTick\)__safeRun\('puppy',\(\)=>window\.__boisPuppyTick\(dt,tt\)\)/);
  assert.equal(/aux200.*__boisPuppyTick/.test(loop), false);
});

test('Renderer patches InstancedMesh Frustum culling, weather thins lightning, map draws bridge', () => {
  const core = read('js/01-core-renderer.js');
  assert.match(core, /THREE\.Frustum\.prototype\.intersectsObject/);
  assert.match(core, /object\.isInstancedMesh&&object\.boundingSphere/);

  const wx = read('js/12-weather.js');
  assert.match(wx, /w=\.26\+d\*\.0011/);

  const map = read('js/26-guide-map.js');
  assert.match(map, /Puente sobre el mar|-174\.4/);
  assert.match(map, /-\.98283/);
});

test('Car handles hill climbs and enlarges windshield in rain; Ch4 locker swings outward and warms shaders', () => {
  const car = read('js/28-car-radio.js');
  assert.match(car, /CAR\.windshield\.scale\.x/);
  assert.match(car, /surface - yRef > 2\.05/);

  const ch4 = read('js/31-chapter4.js');
  assert.match(ch4, /doorPivot\.rotation\.y\s*=\s*-0\.82/);
  assert.match(ch4, /function warmupCh4Gpu\(\)/);
});

test('Poolrooms removes jellyfish, becomes 7x7 checkpoint labyrinth with shore portal, no underwater dive', () => {
  const fauna = read('js/08-fauna-journal.js');
  assert.equal(/window\.__prInit/.test(fauna), false);
  assert.equal(/Medusa/.test(fauna), false);

  const loop = read('js/21-main-loop-config.js');
  assert.equal(/S\.sw&&S\.y<WL-PR\.D/.test(loop), false);

  const pool = read('js/18-poolrooms.js');
  assert.equal(/__prInit/.test(pool), false);
  assert.match(pool, /const PY=-300,CW=18,N=7/);
  assert.match(pool, /ROOM_TYPE/);
  assert.match(pool, /EDGE_SET/);
  assert.match(pool, /window\.__boisPrSetCheckpoint/);

  const c5 = read('js/36c-chapter5.js');
  assert.match(c5, /function ensurePortal\(\)/);
  assert.match(c5, /window\.__boisCh5EnterPortal/);
  assert.match(c5, /PALABRA 1 \/ 5/);
  assert.match(c5, /PALABRA 5 \/ 5/);
});

test('Chapter VI removes vertical city fog, fixes gente alcove & cierre camera & ventanas beacon & stairs', () => {
  const c6 = read('js/36e-chapter6.js');
  assert.equal(/new THREE\.PlaneGeometry\(1800,\s*230\)/.test(c6), false);
  assert.match(c6, /const plateM = stdM\(0xedf2f5, 0\.22\), napM = stdM\(0x9ab0c2, 0\.2\), brass = cmat\(0xc29e5a, 0\.3\), oz = 1\.45/);
  assert.match(c6, /lookAt: worldOf\(-45\.0, 1\.45, 6\.5\)/);
  assert.match(c6, /lookAt: worldOf\(-41\.5, 1\.35, 6\.45\)/);
  assert.match(c6, /lookAt: worldOf\(-38\.0, 1\.15, 7\.15\)/);
  assert.match(c6, /lookAt: worldOf\(-34\.5, 1\.35, 7\.75\)/);
  assert.match(c6, /const oppBeam = new THREE\.Mesh/);
  assert.match(c6, /Primero examina el recuerdo de las dos ventanas opuestas/);
  assert.match(c6, /if \(isAct && !M6\.built && !M6\.preloadStarted && !M6\.busy\)/);
  assert.match(c6, /im\.frustumCulled = false/);
});
