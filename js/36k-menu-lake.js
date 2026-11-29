/* BOIS.IO · 36k-menu-lake.js — Escena 3D en vivo del Parque de los Cisnes para el menú de inicio y pausa */
(() => {
  const MENU_FOV = 54;
  const GAME_FOV = 72;
  const BENCH_HINT_X = -15;
  const BENCH_HINT_Z = -55;

  function findBench() {
    try {
      if (typeof window.__katherin !== 'undefined' && window.__katherin && window.__katherin.userData && window.__katherin.userData.bench) {
        return window.__katherin.userData.bench;
      }
      if (typeof arSpots !== 'undefined' && Array.isArray(arSpots) && arSpots.length) {
        return arSpots.reduce(
          (best, q) => (Math.hypot(q.x - BENCH_HINT_X, q.z - BENCH_HINT_Z) < Math.hypot(best.x - BENCH_HINT_X, best.z - BENCH_HINT_Z) ? q : best),
          arSpots[0]
        );
      }
    } catch (_) {}
    return { x: BENCH_HINT_X, z: BENCH_HINT_Z, h: typeof hAt === 'function' ? hAt(BENCH_HINT_X, BENCH_HINT_Z) : 3.2, a: 0 };
  }

  function hasClearSightline(cx, cy, cz, lx, ly, lz, env = {}) {
    const sampleH = env.hAt || (typeof hAt === 'function' ? hAt : null);
    const treeList = env.treeChunks || (typeof treeChunks !== 'undefined' && Array.isArray(treeChunks) ? treeChunks : null);
    const steps = 8;
    const dx = lx - cx, dy = ly - cy, dz = lz - cz;
    const segLen = Math.hypot(dx, dz) || 1;

    if (sampleH) {
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const px = cx + dx * t, pz = cz + dz * t, py = cy + dy * t;
        const gh = sampleH(px, pz);
        if (Number.isFinite(gh) && py <= gh + 0.28) return false;
      }
    }

    if (treeList) {
      for (let c = 0; c < treeList.length; c++) {
        const tc = treeList[c];
        if (!tc || !tc.m || !tc.s) continue;
        const sc = tc.s.center, sr = tc.s.radius + 4;
        const midX = (cx + lx) * 0.5, midZ = (cz + lz) * 0.5;
        if ((sc.x - midX) ** 2 + (sc.z - midZ) ** 2 > (segLen * 0.65 + sr) ** 2) continue;
        const arr = tc.m.instanceMatrix && tc.m.instanceMatrix.array;
        if (!arr) continue;
        const count = tc.m.count || Math.floor(arr.length / 16);
        for (let i = 0; i < count; i++) {
          const o = i * 16;
          const tx = arr[o + 12], ty = arr[o + 13], tz = arr[o + 14];
          const ts = Math.max(1, Math.hypot(arr[o], arr[o + 1], arr[o + 2]) || 1);
          if ((tx - cx) ** 2 + (tz - cz) ** 2 < (2.4 * ts) ** 2) return false;
          const u = ((tx - cx) * dx + (tz - cz) * dz) / (dx * dx + dz * dz || 1);
          if (u > 0.04 && u < 0.76) {
            const px = cx + dx * u, pz = cz + dz * u, py = cy + dy * u;
            const d2 = (px - tx) ** 2 + (pz - tz) ** 2;
            if (d2 < (2.0 * ts) ** 2 && py < ty + 5.6 * ts) return false;
          }
        }
      }
    }

    return true;
  }

  function computeVantage(bench, aspect = 1.6, env = {}) {
    const sampleH = env.hAt || (typeof hAt === 'function' ? hAt : () => bench.h || 3.2);
    const waterY = Number.isFinite(env.WL) ? env.WL : (typeof WL === 'number' ? WL : 1.4);
    const fx = Math.sin(bench.a), fz = Math.cos(bench.a);
    const rx = Math.cos(bench.a), rz = -Math.sin(bench.a);
    const portraitShift = aspect < 1 ? -1.8 : 0;

    // Candidatos desde la orilla derecha-trasera despejada: banca (centro-derecha), cerezo en flor, cisnes y atardecer
    const candidates = [
      { side: -5.4, fwd: -6.8, lift: 2.35, lSide: 4.2 + portraitShift, lFwd: 9.4, lLift: 1.42 },
      { side: -4.8, fwd: -6.8, lift: 2.40, lSide: 3.4 + portraitShift, lFwd: 9.2, lLift: 1.38 },
      { side: -6.2, fwd: -6.4, lift: 2.45, lSide: 4.4 + portraitShift, lFwd: 9.0, lLift: 1.40 },
      { side: 0.8, fwd: 12.2, lift: 2.35, lSide: -0.4, lFwd: 0.2, lLift: 1.15 },
    ];

    let chosen = null;
    for (const c of candidates) {
      const cx = bench.x + rx * c.side + fx * c.fwd;
      const cz = bench.z + rz * c.side + fz * c.fwd;
      const groundH = sampleH(cx, cz);
      const isPortrait = aspect < 1;
      const cy = Math.max(
        (Number.isFinite(groundH) ? groundH : bench.h) + 1.05,
        waterY + 1.35,
        bench.h + c.lift + (isPortrait ? 0.35 : 0)
      );
      const lx = bench.x + rx * c.lSide + fx * c.lFwd;
      const lz = bench.z + rz * c.lSide + fz * c.lFwd;
      const ly = waterY + c.lLift + (isPortrait ? 0.55 : 0);

      if (hasClearSightline(cx, cy, cz, lx, ly, lz, env) && hasClearSightline(cx, cy, cz, bench.x, bench.h + 0.9, bench.z, env)) {
        chosen = { cx, cy, cz, lx, ly, lz, rx, rz, fx, fz };
        break;
      }
      if (!chosen) chosen = { cx, cy, cz, lx, ly, lz, rx, rz, fx, fz };
    }
    return chosen;
  }

  let active = false;
  let readyMarked = false;
  let savedFov = GAME_FOV;
  let vantage = null;
  let tx = 0, ty = 0, px = 0, py = 0, curFov = MENU_FOV;
  const _eye = typeof THREE !== 'undefined' ? new THREE.Vector3() : { x: 0, y: 0, z: 0, set() {} };
  const _tgt = typeof THREE !== 'undefined' ? new THREE.Vector3() : { x: 0, y: 0, z: 0, set() {} };
  const _right = typeof THREE !== 'undefined' ? new THREE.Vector3() : { x: 1, y: 0, z: 0, set() {} };

  const isReducedMotion = () => {
    try {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  };

  function isMenuOverlayVisible() {
    const ov = typeof document !== 'undefined' && document.getElementById('ov');
    return !!(ov && ov.style.display !== 'none');
  }

  function isBlockedByWorldState() {
    if (typeof S !== 'undefined' && S && S.on) return true;
    if (typeof CIN !== 'undefined' && CIN && CIN.on) return true;
    if (window.__boisWakeLock) return true;
    if (typeof PR !== 'undefined' && PR && PR.on) return true;
    if (window.__boisCh6 && window.__boisCh6.on) return true;
    return false;
  }

  function applyPose(dt, tt) {
    if (typeof cam === 'undefined' || !cam) return;
    if (!vantage) vantage = computeVantage(findBench(), cam.aspect || 1.6);

    const ov = typeof document !== 'undefined' && document.getElementById('ov');
    const hover = ov && ov.dataset ? ov.dataset.hover : '';
    const baseFov = (cam.aspect || 1.6) < 1 ? MENU_FOV + 8 : MENU_FOV;
    const targetFov = hover === 'play' ? baseFov - 2.4 : hover === 'new' ? baseFov + 1.4 : hover === 'history' ? baseFov - 0.8 : baseFov;

    const damp = Math.min(1, Math.max(0.016, dt || 0.016) * 5.2);
    px += (tx - px) * damp;
    py += (ty - py) * damp;
    curFov += (targetFov - curFov) * Math.min(1, damp * 0.85);

    const motion = isReducedMotion() ? 0 : 1;
    const t = Number.isFinite(tt) ? tt : performance.now() * 0.001;
    const swayX = Math.sin(t * 0.21) * 0.16 * motion;
    const swayY = Math.cos(t * 0.16) * 0.065 * motion;

    // Eje lateral de pantalla aproximado para desplazar sutilmente la cámara con el cursor
    const vdx = vantage.lx - vantage.cx, vdz = vantage.lz - vantage.cz;
    const vl = Math.hypot(vdx, vdz) || 1;
    _right.set(-vdz / vl, 0, vdx / vl);

    const lateralCam = (-px * 0.42 + swayX);
    const verticalCam = (-py * 0.18 + swayY);

    _eye.set(
      vantage.cx + _right.x * lateralCam,
      vantage.cy + verticalCam,
      vantage.cz + _right.z * lateralCam
    );
    _tgt.set(
      vantage.lx + _right.x * (px * 0.55 + swayX * 0.4),
      vantage.ly + (py * 0.24 + swayY * 0.3),
      vantage.lz + _right.z * (px * 0.55 + swayX * 0.4)
    );

    cam.position.copy(_eye);
    cam.lookAt(_tgt);
    if (Math.abs(cam.fov - curFov) > 0.03) {
      cam.fov = curFov;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  }

  function enter() {
    if (isBlockedByWorldState() || !isMenuOverlayVisible()) return false;
    if (!active && typeof cam !== 'undefined' && cam && Number.isFinite(cam.fov) && cam.fov > MENU_FOV + 4) {
      savedFov = cam.fov;
    }
    if (typeof uw !== 'undefined' && uw && typeof setUW === 'function') {
      setUW(false);
    }
    active = true;
    window.__boisMenuLakeActive = true;
    vantage = computeVantage(findBench(), typeof cam !== 'undefined' && cam ? cam.aspect || 1.6 : 1.6);
    curFov = (typeof cam !== 'undefined' && cam && cam.aspect < 1) ? MENU_FOV + 8 : MENU_FOV;
    if (typeof cam !== 'undefined' && cam) {
      cam.fov = curFov;
      cam.updateProjectionMatrix();
    }
    applyPose(0.016, performance.now() * 0.001);
    if (typeof msgT !== 'undefined') msgT = 0;
    if (typeof msgBox !== 'undefined' && msgBox) msgBox.style.opacity = '0';
    if (typeof R !== 'undefined' && R && R.shadowMap) R.shadowMap.needsUpdate = true;
    if (typeof idleRendered !== 'undefined') idleRendered = false;
    return true;
  }

  function exit() {
    const wasActive = active;
    active = false;
    window.__boisMenuLakeActive = false;
    tx = ty = px = py = 0;
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.remove('menu-3d-ready');
    }
    readyMarked = false;
    if (typeof cam !== 'undefined' && cam && (wasActive || Math.abs(cam.fov - GAME_FOV) > 0.1)) {
      cam.fov = savedFov || GAME_FOV;
      cam.updateProjectionMatrix();
    }
    if (typeof window.__katherin !== 'undefined' && window.__katherin && window.__katherin.userData && window.__katherin.userData.bodyG) {
      const dep = typeof STORY !== 'undefined' && STORY && STORY.flags && !!STORY.flags.ch7_presencia;
      window.__katherin.userData.bodyG.visible = !dep;
    }
    if (typeof idleRendered !== 'undefined') idleRendered = false;
  }

  function step(dt, tt) {
    if (!active) return false;
    if (isBlockedByWorldState() || !isMenuOverlayVisible()) {
      exit();
      return false;
    }
    applyPose(dt, tt);
    return true;
  }

  function markReady() {
    if (!active || readyMarked) return;
    readyMarked = true;
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.add('menu-3d-ready');
      document.body.classList.add('menu-scene-live');
    }
  }

  function setParallax(nx, ny) {
    tx = Math.max(-1, Math.min(1, Number(nx) || 0));
    ty = Math.max(-1, Math.min(1, Number(ny) || 0));
  }

  function dispose() {
    exit();
    vantage = null;
  }

  const onResize = () => {
    if (active) {
      vantage = computeVantage(findBench(), typeof cam !== 'undefined' && cam ? cam.aspect || 1.6 : 1.6);
    }
  };
  if (typeof addEventListener === 'function') addEventListener('resize', onResize, { passive: true });

  const api = {
    isActive: () => active && !isBlockedByWorldState() && isMenuOverlayVisible(),
    enter,
    exit,
    step,
    markReady,
    setParallax,
    dispose: () => {
      if (typeof removeEventListener === 'function') removeEventListener('resize', onResize);
      dispose();
    },
    getVantage: () => vantage,
    _computeVantage: computeVantage,
    _hasClearSightline: hasClearSightline,
  };

  window.__boisMenuLake = api;
  window.__boisMenuLakeActive = false;
  if (typeof window.__boisRegisterDisposable === 'function') {
    window.__boisRegisterDisposable(api.dispose);
  }
})();
