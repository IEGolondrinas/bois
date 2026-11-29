/* BOIS.IO · 36j-world-memories.js — 3 recuerdos físicos en el mundo abierto
   Steven (graderías), La profesora (pasillo exterior de El Colegio) y Sara / Golondrinas (techo rojo).
   Permanece sobrio, integrado al relieve de la isla y sin marcadores intrusivos. */
(function () {
  if (window.__boisWorldMemoriesInit) return;
  window.__boisWorldMemoriesInit = true;

  const MEM_DEFS = [
    {
      id: 'wm_steven',
      flag: 'wm_steven',
      name: 'Gorra y termo (Steven)',
      kind: 'steven',
      hint: 'Graderías · décimo',
      basePos: () => [-17.5, 402.5],
      lines: [
        { pause: 450 },
        { layer: 'hecho', stamp: 'DÉCIMO · LAS GRADERÍAS', t: 'Steven se sentaba contigo en las graderías a comentar gameplays y detalles de juegos que casi nadie seguía con tanta paciencia.' },
        { pause: 2400 },
        { layer: 'pensaste', t: 'En esos ratos no sentías la obligación de sonar brillante ni de anticipar qué pensaban los demás.' },
        { pause: 2300 },
        { layer: 'hoy', t: 'Esas tardes tranquilas fueron tu verdadero descanso en medio del ruido escolar.' },
        { pause: 2400 }
      ]
    },
    {
      id: 'wm_prof',
      flag: 'wm_prof',
      name: 'Nota doblada (La profesora)',
      kind: 'prof',
      hint: 'Pasillo exterior · El Colegio',
      basePos: () => {
        const b = window.__boisCh4Bounds;
        return b ? [b.cx - 5.6, b.cz + 14.8] : [139.4, 119.8];
      },
      lines: [
        { pause: 450 },
        { layer: 'hecho', stamp: 'EL COLEGIO · ANTES DEL EXAMEN', t: 'Antes de una evaluación pesada, una profesora se detuvo un minuto en el corredor solo para preguntarte cómo estabas.' },
        { pause: 2400 },
        { layer: 'pensaste', t: 'Como te esforzabas por mostrar calma, creías que nadie alcanzaba a notar el cansancio que llevabas encima.' },
        { pause: 2300 },
        { layer: 'hoy', t: 'Hubo adultos atentos a ti mucho antes de que aprendieras a pedir ayuda.' },
        { pause: 2400 }
      ]
    },
    {
      id: 'wm_sara',
      flag: 'wm_sara',
      name: 'Casete de ensayo (Sara y Golondrinas)',
      kind: 'sara',
      hint: 'Ensayo · Golondrinas',
      basePos: () => [357.5, 441.5],
      lines: [
        { pause: 450 },
        { layer: 'hecho', stamp: '29 / 10 / 2025 · GOLONDRINAS', t: 'Sara escribió «Ya puedes subir» a las 4:12 y, al cruzar la puerta, su mamá y el grupo ya te estaban recibiendo con cariño.' },
        { pause: 2400 },
        { layer: 'hecho', t: 'En otro rato de aquel ensayo te dijeron: «Ven, siéntate aquí para ver el paso». Por timidez hiciste como que no escuchaste.' },
        { pause: 2400 },
        { layer: 'pensaste', t: 'Entre la espera frente al espejo y ese gesto sencillo, dudabas si desentonabas o si debías descifrar cada invitación.' },
        { pause: 2400 },
        { layer: 'hoy', t: 'No te invitaban para examinarte ni había una clave oculta: solo querían compartir contigo la tarde de ensayo.' },
        { pause: 2400 }
      ]
    }
  ];

  const items = [];
  let built = false;
  let lastNearId = '';

  function groundY(x, z) {
    if (typeof ground === 'function') return ground(x, z, 50);
    if (typeof hAt === 'function') return hAt(x, z);
    return 0;
  }

  function isDryFree(x, z) {
    const wl = typeof WL === 'number' ? WL : 1.4;
    const h = typeof hAt === 'function' ? hAt(x, z) : groundY(x, z);
    if (h < wl + 0.75) return false;
    if (window.__inLake && window.__inLake(x, z)) return false;
    const b = window.__boisCh4Bounds;
    if (b && Math.abs(x - b.cx) < b.hx - 0.5 && Math.abs(z - b.cz) < b.hz - 1.2) return false;
    return true;
  }

  function pickSpot(x0, z0) {
    if (isDryFree(x0, z0)) return [x0, z0];
    for (let r = 2; r <= 18; r += 2) {
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4;
        const x = x0 + Math.cos(ang) * r;
        const z = z0 + Math.sin(ang) * r;
        if (isDryFree(x, z)) return [x, z];
      }
    }
    return [x0, z0];
  }

  function createKeepsakeMesh(kind) {
    const g = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f5136, roughness: 0.86 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8f8a7e, roughness: 0.9 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x26415c, roughness: 0.78 });
    const visorMat = new THREE.MeshStandardMaterial({ color: 0xdccbb0, roughness: 0.75 });
    const thermosMat = new THREE.MeshStandardMaterial({ color: 0x527684, roughness: 0.35, metalness: 0.45 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcfd6d8, roughness: 0.28, metalness: 0.75 });
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xf1e8d3, roughness: 0.88 });
    const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xb25158, roughness: 0.75 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc29e54, roughness: 0.32, metalness: 0.72 });
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x2a2f35, roughness: 0.62, metalness: 0.12 });
    const labelMat = new THREE.MeshStandardMaterial({ color: 0xe6dac0, roughness: 0.8 });

    if (kind === 'steven') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.46), woodMat);
      box.position.set(0, 0.11, 0);
      box.receiveShadow = true;
      g.add(box);
      // Gorra
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
      crown.position.set(-0.12, 0.22, 0.02);
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.018, 12, 1, false, -Math.PI * 0.4, Math.PI * 0.8), visorMat);
      visor.position.set(-0.12, 0.23, 0.13);
      visor.rotation.x = 0.08;
      // Termo
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.3, 14), thermosMat);
      body.position.set(0.16, 0.37, -0.04);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.071, 0.065, 14), steelMat);
      lid.position.set(0.16, 0.55, -0.04);
      g.add(crown, visor, body, lid);
    } else if (kind === 'prof') {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.48), stoneMat);
      plinth.position.set(0, 0.13, 0);
      plinth.receiveShadow = true;
      const note = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.016, 0.21), paperMat);
      note.position.set(-0.04, 0.27, 0.02);
      note.rotation.y = 0.22;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.019, 0.032), ribbonMat);
      rib.position.set(-0.04, 0.273, 0.02);
      rib.rotation.y = 0.22;
      const weight = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.05, 12), brassMat);
      weight.position.set(0.13, 0.285, -0.06);
      g.add(plinth, note, rib, weight);
    } else {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.22, 0.44), woodMat);
      crate.position.set(0, 0.11, 0);
      crate.receiveShadow = true;
      const cass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.17), shellMat);
      cass.position.set(-0.05, 0.24, 0.02);
      cass.rotation.y = -0.18;
      const lbl = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.038, 0.1), labelMat);
      lbl.position.set(-0.05, 0.242, 0.015);
      lbl.rotation.y = -0.18;
      for (const sx of [-0.055, 0.055]) {
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.044, 10), steelMat);
        sp.position.set(-0.05 + Math.cos(-0.18) * sx, 0.245, 0.02 - Math.sin(-0.18) * sx);
        g.add(sp);
      }
      const strip = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 6, 18), shellMat);
      strip.rotation.x = Math.PI / 2;
      strip.position.set(0.16, 0.23, -0.05);
      g.add(crate, cass, lbl, strip);
    }

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.58, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffd58b,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    g.add(ring);
    g.userData.ring = ring;
    return g;
  }

  function build() {
    if (built || typeof scene === 'undefined' || typeof THREE === 'undefined') return;
    built = true;
    for (const def of MEM_DEFS) {
      const [rx, rz] = def.basePos();
      const [x, z] = pickSpot(rx, rz);
      const y = groundY(x, z);
      const mesh = createKeepsakeMesh(def.kind);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      items.push(Object.assign({}, def, { x, y, z, mesh }));
    }
  }

  function nearestActive(maxDist) {
    if (typeof S === 'undefined') return null;
    let best = null;
    let bestD = maxDist;
    for (const it of items) {
      if (typeof STORY !== 'undefined' && STORY.flags && STORY.flags[it.flag]) continue;
      const d = Math.hypot(S.x - it.x, S.z - it.z);
      if (d < bestD) {
        bestD = d;
        best = it;
      }
    }
    return best ? { item: best, dist: bestD } : null;
  }

  window.__boisWorldMemoriesTick = function (_dt, tt) {
    if (!built) build();
    const t = tt || performance.now() * 0.001;
    const ch6On = !!(window.__boisCh6 && window.__boisCh6.on);
    const hidden = (typeof PR !== 'undefined' && PR.on) || ch6On;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.mesh) continue;
      it.mesh.visible = !hidden;
      const ring = it.mesh.userData && it.mesh.userData.ring;
      const collected = !!(typeof STORY !== 'undefined' && STORY.flags && STORY.flags[it.flag]);
      if (ring) {
        ring.visible = !hidden && !collected;
        if (ring.visible) {
          const s = 1 + Math.sin(t * 2.2 + i * 1.3) * 0.06;
          ring.scale.set(s, s, 1);
          ring.material.opacity = 0.28 + Math.sin(t * 2.5 + i) * 0.12;
        }
      }
    }
    if (hidden || typeof S === 'undefined' || !S.on || (typeof CIN !== 'undefined' && CIN.on) || (typeof CAR !== 'undefined' && CAR.on)) {
      lastNearId = '';
      return;
    }
    const near = nearestActive(3.5);
    if (near) {
      if (lastNearId !== near.item.id) {
        lastNearId = near.item.id;
        if (typeof showMsg === 'function') showMsg('Recuerdo · ' + near.item.name + ' · pulsa E');
      }
    } else {
      lastNearId = '';
    }
  };

  window.__boisWorldMemoryInteract = function () {
    if (!built) build();
    if (typeof S === 'undefined' || !S.on) return false;
    if ((typeof PR !== 'undefined' && PR.on) || (window.__boisCh6 && window.__boisCh6.on)) return false;
    if ((typeof CAR !== 'undefined' && CAR.on) || (typeof CIN !== 'undefined' && CIN.on)) return false;
    const near = nearestActive(3.6);
    if (!near) return false;
    const it = near.item;
    if (typeof playCinematic !== 'function') return false;
    playCinematic(
      it.lines,
      () => {
        if (typeof storyFlag === 'function') storyFlag(it.flag, 1);
        else if (typeof STORY !== 'undefined' && STORY.flags) STORY.flags[it.flag] = 1;
        if (it.mesh && it.mesh.userData && it.mesh.userData.ring) it.mesh.userData.ring.visible = false;
        if (typeof showMsg === 'function') showMsg(it.name + ' · recuerdo guardado en silencio');
      },
      { lookAt: new THREE.Vector3(it.x, it.y + 0.35, it.z) }
    );
    return true;
  };

  window.__boisWorldMemoriesSummary = function () {
    const flags = (typeof STORY !== 'undefined' && STORY.flags) || {};
    let found = 0;
    const out = MEM_DEFS.map((d) => {
      const done = !!flags[d.flag];
      if (done) found++;
      return { id: d.id, flag: d.flag, name: d.name, hint: d.hint, found: done };
    });
    return { found, total: MEM_DEFS.length, items: out };
  };

  window.__boisWorldMemoriesGetSpots = function () {
    if (!built) build();
    return items.map((it) => ({ id: it.id, name: it.name, flag: it.flag, x: it.x, y: it.y, z: it.z }));
  };

  window.__boisWorldMemoriesDispose = function () {
    for (const it of items) {
      if (it.mesh) {
        if (typeof scene !== 'undefined' && scene && scene.remove) scene.remove(it.mesh);
        if (typeof it.mesh.traverse === 'function') {
          it.mesh.traverse((o) => {
            if (o.geometry && o.geometry.dispose) o.geometry.dispose();
            if (o.material && o.material.dispose) o.material.dispose();
          });
        }
      }
    }
    items.length = 0;
    built = false;
    lastNearId = '';
  };
  if (typeof window.__boisRegisterDisposable === 'function') window.__boisRegisterDisposable(window.__boisWorldMemoriesDispose);
})();
