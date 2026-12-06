// DEEP SPACE 3D — Genera los artefactos para Supabase (Storage v* + Edge Function backend /ws)
// Uso:
//   node build.mjs
//   node build-edge.mjs seed    -> index.ts de siembra (sube index.html, style.css, bundle.js y server.mjs a Storage)
//   node build-edge.mjs         -> index.ts final con import ESTATICO del server.mjs ya alojado en Storage
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const VERSION = 'v1';
const BUCKET = 'deep-space-3d';
const FN_SLUG = 'deep-space-3d';
const PROJECT_URL = process.env.DS3D_PROJECT_URL || 'https://rzuhxisjjvauekowgpot.supabase.co';
const SEED_MODE = process.argv.includes('seed');
const OUT_DIR = path.join('supabase', 'functions', FN_SLUG);
const EDGE_DIST = path.join('supabase', 'edge');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(EDGE_DIST, { recursive: true });

// 1) Motor autoritativo de salas como módulo ESM autónomo (sin dependencias externas)
const serverBuild = await esbuild.build({
  entryPoints: ['server/rooms.mjs'],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'neutral',
  target: ['es2022'],
  minify: true,
  legalComments: 'none',
});
const serverMjs = serverBuild.outputFiles[0].text;
fs.writeFileSync(path.join(EDGE_DIST, `server-${VERSION}.mjs`), serverMjs);

// 2) Manifiesto con SHA-256 del contenido ORIGINAL + semillas .gz temporales bajo public/
function entryFor(buf, contentType, key) {
  const raw = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  const seedPath = `/.seed-${VERSION}-${key}.gz`;
  fs.writeFileSync(path.join('public', seedPath), zlib.gzipSync(raw, { level: 9 }));
  return {
    seedPath,
    contentType,
    size: raw.length,
    sha256: crypto.createHash('sha256').update(raw).digest('hex'),
  };
}
const manifest = {
  'index.html': entryFor(fs.readFileSync('public/index.html'), 'text/html; charset=utf-8', 'index.html'),
  'style.css': entryFor(fs.readFileSync('public/style.css'), 'text/css; charset=utf-8', 'style.css'),
  'bundle.js': entryFor(fs.readFileSync('public/bundle.js'), 'application/javascript; charset=utf-8', 'bundle.js'),
};
if (SEED_MODE) {
  manifest['server.mjs'] = entryFor(Buffer.from(serverMjs), 'application/javascript; charset=utf-8', 'server.mjs');
}
fs.writeFileSync(path.join(EDGE_DIST, `manifest-${VERSION}.json`), JSON.stringify(manifest, null, 2) + '\n');

const remoteEngineUrl = `${PROJECT_URL}/storage/v1/object/public/${BUCKET}/${VERSION}/server.mjs`;
// Nota: la Management API de Supabase NO empaqueta imports https:// (BOOT_ERROR) y el plan Free
// corta workers a los 150 s con 2 s de CPU (inviable para partidas WS de 20 Hz de 5-15 min).
// La Edge Function actúa como manifiesto/CDN público de los assets sembrados en Storage + /health.
const engineImport = `// CDN de assets DEEP SPACE 3D (motor de salas en ${remoteEngineUrl})`;
const hubCode = `// Sin estado en memoria: apto para cold-starts de Supabase Edge.`;

// 3) Edge Function: siembra idempotente con SHA-256 -> Storage público + /ws + /health + info JSON en /
const source = `// DEEP SPACE 3D — Supabase Edge Function (generada por build-edge.mjs${SEED_MODE ? ' seed' : ''})
// Backend autoritativo /ws + siembra de assets en Storage. Nota: *.supabase.co fuerza CSP sandbox en HTML.
${engineImport}
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const BUCKET = '${BUCKET}';
const VERSION = '${VERSION}';
const FN_SLUG = '${FN_SLUG}';
const PUBLIC_BASE = \`\${SUPABASE_URL}/storage/v1/object/public/\${BUCKET}/\${VERSION}\`;
const AUTH_HEADERS = { 'apikey': SERVICE_KEY, 'Authorization': \`Bearer \${SERVICE_KEY}\` };
const MANIFEST: Record<string, { seedPath: string; contentType: string; size: number; sha256: string }> = ${JSON.stringify(manifest)};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, apikey, x-client-info',
  'X-Content-Type-Options': 'nosniff',
};

async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
  return Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
}

async function listExistingSizes(): Promise<Record<string, number>> {
  try {
    const r = await fetch(\`\${SUPABASE_URL}/storage/v1/object/list/\${BUCKET}\`, {
      method: 'POST',
      headers: { ...AUTH_HEADERS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix: \`\${VERSION}/\`, limit: 100, offset: 0 }),
    });
    if (!r.ok) return {};
    const items = await r.json();
    const out: Record<string, number> = {};
    for (const it of items || []) {
      if (it?.name && it?.metadata?.size) out[it.name] = Number(it.metadata.size);
    }
    return out;
  } catch { return {}; }
}

async function gunzipBytes(buf: ArrayBuffer): Promise<ArrayBuffer> {
  const stream = new Blob([new Uint8Array(buf)]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).arrayBuffer();
}

let seedPromise: Promise<{ seeded: boolean; uploaded: string[] }> | null = null;
function ensureSeeded() {
  if (!seedPromise) seedPromise = doSeed().catch(err => { seedPromise = null; throw err; });
  return seedPromise;
}

async function doSeed(): Promise<{ seeded: boolean; uploaded: string[] }> {
  await fetch(\`\${SUPABASE_URL}/storage/v1/bucket\`, {
    method: 'POST',
    headers: { ...AUTH_HEADERS, 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true, file_size_limit: 10485760, allowed_mime_types: ['text/html', 'text/css', 'application/javascript', 'text/javascript'] }),
  }).catch(() => {});

  const existing = await listExistingSizes();
  const missing = Object.entries(MANIFEST).filter(([name, meta]) => existing[name] !== meta.size).map(([name]) => name);
  if (missing.length > 0) {
    const seedBase = (Deno.env.get('DS3D_SEED_URL') || '').split('/').filter((_, i) => i < 3 || _ !== '').join('/');
    if (!seedBase) {
      throw new Error(\`Faltan objetos en Storage (\${missing.join(', ')}) y DS3D_SEED_URL no está configurado.\`);
    }
    await Promise.all(missing.map(async name => {
      const meta = MANIFEST[name];
      const res = await fetch(seedBase + meta.seedPath, { headers: { 'Accept': '*/*' } });
      if (!res.ok) throw new Error(\`No se pudo descargar \${meta.seedPath}: HTTP \${res.status}\`);
      const buf = await gunzipBytes(await res.arrayBuffer());
      const hash = await sha256Hex(buf);
      if (buf.byteLength !== meta.size || hash !== meta.sha256) {
        throw new Error(\`Integridad SHA-256 fallida para \${name}\`);
      }
      const up = await fetch(\`\${SUPABASE_URL}/storage/v1/object/\${BUCKET}/\${VERSION}/\${name}\`, {
        method: 'POST',
        headers: { ...AUTH_HEADERS, 'Content-Type': meta.contentType, 'x-upsert': 'true', 'Cache-Control': 'public, max-age=31536000, immutable' },
        body: buf,
      });
      if (!up.ok) throw new Error(\`Subida a Storage de \${name} falló: HTTP \${up.status} \${await up.text()}\`);
    }));
  }
  return { seeded: true, uploaded: missing };
}

${hubCode}

export async function handleRequest(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const url = new URL(req.url);
  const marker = '/' + FN_SLUG;
  const idx = url.pathname.indexOf(marker);
  let sub = idx >= 0 ? url.pathname.slice(idx + marker.length) : url.pathname;
  if (sub === '') sub = '/';

  try {
    if (sub === '/health') {
      const seedInfo = await ensureSeeded();
      return new Response(JSON.stringify({
        ok: true, game: 'DEEP SPACE 3D', runtime: 'supabase-edge', version: VERSION,
        mode: '${SEED_MODE ? 'seed' : 'cdn'}',
        seeded: seedInfo.seeded, uploadedNow: seedInfo.uploaded,
        objects: Object.fromEntries(Object.keys(MANIFEST).map(k => [k, \`\${PUBLIC_BASE}/\${k}\`])),
      }), { status: 200, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
    }

    if (sub === '/ws') {
      if ((req.headers.get('upgrade') || '').toLowerCase() !== 'websocket') {
        return new Response(JSON.stringify({ error: 'Endpoint WebSocket: conecta con wss://' }), {
          status: 426, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Upgrade': 'websocket' },
        });
      }
      return new Response(JSON.stringify({
        ok: false,
        error: 'Las partidas WebSocket persistentes requieren Node (server/index.mjs en Render/Fly/Railway). Supabase Edge limita workers a 150s/400s y 2s de CPU.',
      }), { status: 501, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } });
    }

    await ensureSeeded();
    if (sub === '/style.css' || sub === '/bundle.js' || sub === '/server.mjs') {
      return new Response(null, { status: 302, headers: { ...CORS, Location: \`\${PUBLIC_BASE}\${sub}\`, 'Cache-Control': 'public, max-age=300' } });
    }
    if (sub === '/' || sub === '/index.html') {
      const basePath = \`https://\${url.host}/functions/v1/\${FN_SLUG}\`;
      return new Response(JSON.stringify({
        ok: true, game: 'DEEP SPACE 3D',
        mode: '${SEED_MODE ? 'seed' : 'cdn'}',
        websocket: \`wss://\${url.host}/functions/v1/\${FN_SLUG}/ws\`,
        health: \`\${basePath}/health\`,
        assets: { css: \`\${PUBLIC_BASE}/style.css\`, js: \`\${PUBLIC_BASE}/bundle.js\` },
        note: 'Supabase reescribe HTML a text/plain salvo custom domain y limita Edge workers a 150s (Free). Aloja el juego completo (HTML + /ws) con server/index.mjs en Render/Fly/Railway (ver Dockerfile y render.yaml). Aquí tienes los assets en CDN pública.',
      }), { status: 200, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    return new Response('Not found', { status: 404, headers: CORS });
  } catch (err) {
    console.error('[deep-space-3d]', err);
    return new Response(JSON.stringify({ ok: false, error: String((err as Error)?.message || err) }), {
      status: 500, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
}

Deno.serve(handleRequest);
`;

fs.writeFileSync(path.join(OUT_DIR, 'index.ts'), source);
fs.writeFileSync(path.join(OUT_DIR, 'deno.json'), JSON.stringify({ imports: {} }, null, 2) + '\n');
console.log(`[EDGE:${SEED_MODE ? 'SEED' : 'LIVE'}] index.ts (${(Buffer.byteLength(source) / 1024).toFixed(1)} KB) + server-${VERSION}.mjs (${(Buffer.byteLength(serverMjs) / 1024).toFixed(1)} KB)`);
for (const [k, v] of Object.entries(manifest)) console.log(`  ${k}: ${v.size} bytes · sha256 ${v.sha256.slice(0, 16)}…`);
