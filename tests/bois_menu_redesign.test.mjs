import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function loadMenuScene(initialFlags = {}) {
  const src = read('js/ui/menu-scene.js');
  const makeEl = (id = '') => ({
    id,
    textContent: '',
    hidden: false,
    disabled: false,
    className: '',
    dataset: {},
    style: {},
    children: [],
    appendChild(c) { this.children.push(c); return c; },
    addEventListener() {},
    querySelectorAll() { return []; },
    click() {},
  });
  const els = new Map([
    ['ov', makeEl('ov')],
    ['menuScene', makeEl('menuScene')],
    ['menuProgressBadge', makeEl('menuProgressBadge')],
    ['menuMotto', makeEl('menuMotto')],
    ['historyChapters', makeEl('historyChapters')],
    ['historyMotto', makeEl('historyMotto')],
    ['historyProgressFoot', makeEl('historyProgressFoot')],
    ['go', makeEl('go')],
  ]);
  const ctx = {
    STORY: { flags: initialFlags },
    localStorage: { getItem: () => null },
    document: {
      hidden: false,
      activeElement: null,
      body: makeEl('body'),
      getElementById: (id) => els.get(id) || null,
      createElement: () => makeEl(),
      addEventListener() {},
    },
    window: null,
    location: { search: '' },
    addEventListener() {},
    requestAnimationFrame: () => 0,
    matchMedia: () => ({ matches: false }),
  };
  ctx.window = ctx;
  ctx.window.addEventListener = () => {};
  vm.createContext(ctx);
  vm.runInContext(src, ctx, { filename: 'menu-scene.js' });
  return { ctx, els };
}

test('History modal hides spoilers for chapters II-VII on a fresh save', () => {
  const html = read('index.html');
  assert.equal(/382 en el ICFES/.test(html), false, 'index.html static fallback should not spoil Chapter IV');
  assert.equal(/Portal liminal/i.test(html), false, 'index.html static fallback should not spoil Chapter V');
  assert.equal(/torres gemelas/i.test(html), false, 'index.html static fallback should not spoil Chapter VI');

  const { ctx, els } = loadMenuScene({});
  const meta = ctx.__boisComputeMenuMeta({});
  assert.equal(meta.maxUnlocked, 1);
  assert.equal(meta.completed, false);
  assert.equal(meta.badge, '');
  assert.equal(els.get('menuProgressBadge').hidden, true);

  const locked = meta.chapters.filter((c) => !c.unlocked);
  assert.equal(locked.length, 6);
  for (const ch of locked) {
    assert.match(ch.title, /Por recordar/);
    assert.equal(/Katherin|Valeria|Poolrooms|torres|382/i.test(ch.title + ch.desc), false);
  }
  assert.match(els.get('historyProgressFoot').textContent, /^1 de 7/);
});

test('History modal unlocks chapters progressively without spoiling future ones', () => {
  const { ctx, els } = loadMenuScene({ photo_window: 1, metKatherin: 1, ch4_complete: 1 });
  const meta = ctx.__boisComputeMenuMeta({ photo_window: 1, metKatherin: 1, ch4_complete: 1 });
  assert.equal(meta.maxUnlocked, 4);
  assert.equal(meta.chapters[3].unlocked, true);
  assert.match(meta.chapters[3].title, /El Colegio/);
  assert.equal(meta.chapters[4].unlocked, false);
  assert.match(meta.chapters[4].title, /V\. Por recordar/);
  assert.match(els.get('historyProgressFoot').textContent, /^4 de 7/);
  assert.match(els.get('menuMotto').textContent, /29 de octubre/);

  ctx.STORY.flags.ch7_complete = 1;
  const full = ctx.__boisSyncMenuMeta();
  assert.equal(full.maxUnlocked, 7);
  assert.equal(full.completed, true);
  assert.ok(full.chapters.every((c) => c.unlocked));
  assert.match(els.get('historyMotto').textContent, /Estabas aprendiendo a vivir/);
});

test('Menu markup and CSS separate primary CTA from editorial borderless links and exit action', () => {
  const html = read('index.html');
  assert.match(html, /<button id="go" class="mPrimary" data-start="true"/);
  assert.match(html, /class="mLink"[^>]*>Nueva partida/);
  assert.match(html, /class="mLink"[^>]*>Historia/);
  assert.match(html, /class="mUtilRow"[\s\S]*id="menuExit" class="mExitLink"/);

  const css = read('css/main.css');
  assert.match(css, /\.mNav button\.mLink\s*\{[\s\S]*background:\s*transparent;/);
  assert.match(css, /\.storyChapter\.locked/);

  assert.match(html, /<img id="menuScene" src="public\/assets\/menu-bg\.jpg"/);
  assert.equal(/<svg id="menuScene"/.test(html), false, 'SVG menuScene should be replaced by 2D key-art image');
  assert.equal(fs.existsSync(path.join(ROOT, 'public/assets/menu-bg.jpg')), true, '2D menu background asset must exist');
});
