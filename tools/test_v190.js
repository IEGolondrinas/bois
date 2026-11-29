#!/usr/bin/env node
'use strict';
// v190 · regresión de continuidad narrativa, verosimilitud de Katherin, versión unificada y dispose().
const fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm');
const root = path.resolve(__dirname, '..'), R = f => fs.readFileSync(path.join(root, f), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); console.log('OK · ' + m); n++; };

const core = R('js/01-core-renderer.js');
const pool = R('js/18-poolrooms.js');
const tel = R('js/37c-telemetry.js');
const html = R('index.html');
const pkg = JSON.parse(R('package.json'));
const ch4 = R('js/31-chapter4.js');
const nb = R('js/30f-notebook-pages.js');
const sbx = R('js/30e-swanbox.js');
const wm = R('js/36j-world-memories.js');
const kat = R('js/30-katherin.js');

// 1) Versión unificada v190 / 1.90.0
ok(/window\.BOIS_VERSION='v190'/.test(core) && /window\.BOIS_SEMVER='1\.90\.0'/.test(core), 'BOIS_VERSION=v190 y BOIS_SEMVER=1.90.0 en núcleo');
ok(!/v194/.test(pool) && /BOIS_VERSION/.test(pool), 'Poolrooms sin etiqueta v194');
ok(!/'v189'/.test(tel) && /BOIS_VERSION/.test(tel), 'telemetría lee BOIS_VERSION (v190)');
ok(/<title>BOIS\.IO v190 /.test(html) && /v190 · BOIS Telemetry/.test(html) && pkg.version === '1.90.0', 'HTML y package.json alineados a v190 / 1.90.0');

// 2) Separación 10/08 ICFES vs 10/10 resultado 382
ok(/10 \/ 08 → 10 \/ 10 \/ 2025/.test(ch4) && /10 de octubre de 2025/.test(ch4), 'Capítulo IV separa examen (10/08) y resultado 382 (10/10)');
ok(/date:'10 de agosto de 2025 · El ICFES'/.test(nb) && /id:'oct10',date:'10 de octubre de 2025 · Resultado: 382'/.test(nb), 'libreta separa 10 de agosto (ICFES) y 10 de octubre (382)');

// 3) Separación temporal perrito / Tchaikovsky / «Ven, siéntate aquí para ver el paso»
const hpCtx = {};
vm.runInNewContext(R('data/hidden-photos.js') + ';this.PHOTOS=PHOTOS;', hpCtx);
const emptyPhoto = hpCtx.PHOTOS.find(p => p.id === 'empty');
ok(emptyPhoto && !/mientras sonaba Tchaikovsky/.test(emptyPhoto.layers.fact) && !/Ven, siéntate aquí/.test(emptyPhoto.layers.thought2025), 'foto del perrito separada de Tchaikovsky simultáneo y de la frase del paso');
ok(/Durante aquel ensayo del 29 de octubre sonó Tchaikovsky; en otro momento de la tarde Katherin jugaba con el perrito/.test(sbx), 'cajita de música aclara que Tchaikovsky y el perrito ocurrieron en momentos distintos');
ok(/id:'paso',date:'29 de octubre de 2025 · El ensayo en Golondrinas'/.test(nb), '«Ven, siéntate aquí para ver el paso» tiene su propia página en la libreta');
ok(/Ven, siéntate aquí para ver el paso/.test(wm), '«Ven, siéntate aquí para ver el paso» aparece en el recuerdo de Golondrinas');

// 4) Auditoría de Katherin
ok(!/who:\s*'Katherin',\s*t:\s*'Ese día todos escucharon el audio que hicieron/.test(kat), 'Katherin ya no afirma haber oído el audio privado del grupo');
ok(!/who:\s*'Katherin',\s*t:\s*'En el ensayo de la casa grande también había silencio/.test(kat), 'Katherin no abre hablando del recuerdo íntimo de las torres');
ok(!/who:\s*'Katherin',\s*t:\s*'Si caminas hacia tierra firme, el edificio de salones está abierto/.test(kat), 'Katherin no da indicaciones de UI ni edificios del mapa');

// 5) Limpieza dispose()
ok(/__boisRegisterDisposable/.test(core) && /__boisDisposeAll/.test(core), 'núcleo expone registro central de limpieza dispose');
for (const [f, tok] of [
  ['js/36h-night-train.js', '__boisNightTrainDispose'],
  ['js/36i-future-self.js', '__boisFutureSelfDispose'],
  ['js/36j-world-memories.js', '__boisWorldMemoriesDispose'],
  ['js/30e-swanbox.js', '__boisSwanBoxDispose'],
  ['js/30b-glasses.js', '__boisGlassesDispose'],
  ['js/30c-puppy.js', '__boisPuppyDispose'],
  ['js/30d-emoji.js', '__boisEmojiDispose'],
  ['js/37b-debug.js', 'D.dispose'],
  ['js/37c-telemetry.js', 'T.dispose'],
]) {
  ok(R(f).includes(tok), f + ' implementa ' + tok);
}
console.log('\n' + n + ' comprobaciones de v190 superadas.');
