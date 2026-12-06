// Genera standalone/server-standalone.mjs: servidor + salas + estáticos (index.html, style.css, bundle.js)
// en UN ÚNICO archivo ESM con solo `ws` como dependencia externa (ideal para subir por archivos sueltos a GitHub).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(ROOT, 'standalone');
fs.mkdirSync(OUT_DIR, { recursive: true });

const assets = {
  '/index.html': { mime: 'text/html; charset=utf-8', file: 'index.html' },
  '/style.css': { mime: 'text/css; charset=utf-8', file: 'style.css' },
  '/bundle.js': { mime: 'application/javascript; charset=utf-8', file: 'bundle.js' },
};
const payload = {};
for (const [route, { mime, file }] of Object.entries(assets)) {
  const buf = fs.readFileSync(path.join(ROOT, 'public', file));
  payload[route] = { mime, rawSize: buf.length, gz: zlib.gzipSync(buf, { level: 9 }).toString('base64') };
}

const embedPlugin = {
  name: 'ds3d-embedded-assets',
  setup(build) {
    build.onResolve({ filter: /^ds3d:assets$/ }, () => ({ path: 'assets', namespace: 'ds3d' }));
    build.onLoad({ filter: /.*/, namespace: 'ds3d' }, () => ({
      contents: `export const EMBEDDED_ASSETS = ${JSON.stringify(payload)};`,
      loader: 'js',
    }));
  },
};

const outfile = path.join(OUT_DIR, 'server-standalone.mjs');
await esbuild.build({
  entryPoints: [path.join(ROOT, 'server', 'standalone-entry.mjs')],
  outfile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  external: ['ws'],
  minify: true,
  plugins: [embedPlugin],
  banner: { js: "import { createRequire as __ds3dCreateRequire } from 'node:module'; const require = __ds3dCreateRequire(import.meta.url);" },
  logLevel: 'info',
});

const size = fs.statSync(outfile).size;
console.log(`[STANDALONE] ${path.relative(ROOT, outfile)} generado: ${(size / 1024).toFixed(1)} KB`);
for (const [r, p] of Object.entries(payload)) {
  console.log(`  · ${r}: ${(p.rawSize / 1024).toFixed(1)} KB -> gzip ${(Buffer.from(p.gz, 'base64').length / 1024).toFixed(1)} KB`);
}
