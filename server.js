const express = require('express');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const app = express();
const PORT = 3000;
const HOST = '0.0.0.0';
const ROOT = __dirname;

let bundleCache = null;

function buildGameBundle() {
  const indexPath = path.join(ROOT, 'index.html');
  const html = fs.readFileSync(indexPath, 'utf8');
  const scriptRe = /<script\s+src="([^"]+)"><\/script>/g;
  const bundleSources = [];
  let firstReplaced = false;

  const rewrittenHtml = html.replace(scriptRe, (full, src) => {
    const isGameScript =
      (src.startsWith('data/') || (src.startsWith('js/') && !src.startsWith('js/ui/'))) &&
      !/^https?:\/\//i.test(src);
    if (!isGameScript) return full;
    const abs = path.resolve(ROOT, src);
    if (!abs.startsWith(ROOT + path.sep) || !fs.existsSync(abs)) return full;
    bundleSources.push({ src, abs });
    if (!firstReplaced) {
      firstReplaced = true;
      return '<script src="bois-game.js"></script>';
    }
    return '';
  });

  let maxMtime = fs.statSync(indexPath).mtimeMs;
  const parts = [];
  for (const item of bundleSources) {
    const st = fs.statSync(item.abs);
    if (st.mtimeMs > maxMtime) maxMtime = st.mtimeMs;
    let code = fs.readFileSync(item.abs, 'utf8');
    if (!code.endsWith('\n')) code += '\n';
    parts.push(`/* ===== ${item.src} ===== */\n${code}`);
  }

  const jsBuf = Buffer.from(parts.join('\n'), 'utf8');
  const jsGz = zlib.gzipSync(jsBuf, { level: 6 });
  const htmlBuf = Buffer.from(rewrittenHtml, 'utf8');
  const htmlGz = zlib.gzipSync(htmlBuf, { level: 6 });
  const etag = `"${Math.round(maxMtime)}-${jsBuf.length}"`;

  bundleCache = {
    builtAt: Date.now(),
    sources: bundleSources,
    maxMtime,
    jsBuf,
    jsGz,
    htmlBuf,
    htmlGz,
    etag
  };
  return bundleCache;
}

function getBundle() {
  if (!bundleCache) return buildGameBundle();
  if (Date.now() - bundleCache.builtAt < 1000) return bundleCache;
  try {
    let mtime = fs.statSync(path.join(ROOT, 'index.html')).mtimeMs;
    for (const item of bundleCache.sources) {
      const st = fs.statSync(item.abs);
      if (st.mtimeMs > mtime) mtime = st.mtimeMs;
    }
    if (mtime !== bundleCache.maxMtime) return buildGameBundle();
    bundleCache.builtAt = Date.now();
  } catch (_) {
    return buildGameBundle();
  }
  return bundleCache;
}

function sendWithGzip(req, res, buf, gzBuf, contentType, etag) {
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  if (etag) res.setHeader('ETag', etag);
  const enc = String(req.headers['accept-encoding'] || '');
  if (gzBuf && /\bgzip\b/i.test(enc)) {
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
    return res.send(gzBuf);
  }
  return res.send(buf);
}

app.get(['/', '/index.html'], (req, res) => {
  const b = getBundle();
  return sendWithGzip(req, res, b.htmlBuf, b.htmlGz, 'text/html; charset=utf-8');
});

app.get('/bois-game.js', (req, res) => {
  const b = getBundle();
  return sendWithGzip(req, res, b.jsBuf, b.jsGz, 'application/javascript; charset=utf-8', b.etag);
});

app.use(express.static(ROOT, {
  extensions: ['html']
}));

app.get('*', (req, res) => {
  if (/\.(?:js|mjs|css|map|json|png|jpg|jpeg|webp|svg|ico|woff2?|mp3|ogg|wav)$/i.test(req.path)) {
    return res.status(404).type('text/plain').send('Not found');
  }
  const b = getBundle();
  return sendWithGzip(req, res, b.htmlBuf, b.htmlGz, 'text/html; charset=utf-8');
});

app.listen(PORT, HOST, () => {
  buildGameBundle();
  console.log(`BOIS.IO server listening at http://${HOST}:${PORT}`);
});
