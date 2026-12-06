// DEEP SPACE 3D — Validación de mapas + empaquetado offline con esbuild
import * as esbuild from 'esbuild';
import { MAP_DEFS, buildMapData, validateMap } from './src/maps.js';

let failed = false;
for (const def of MAP_DEFS) {
  try {
    const m = buildMapData(def);
    const errs = validateMap(m);
    if (errs.length) {
      failed = true;
      console.error(`[MAPA ${def.id}] Errores:`, errs);
    } else {
      console.log(`[MAPA ${def.id}] OK · ${def.rooms.length} salas · ${m.doors.length} puertas · ${m.tasks.length} consolas`);
    }
  } catch (e) {
    failed = true;
    console.error(`[MAPA ${def.id}] Fallo de compilación:`, e.message);
  }
}
if (failed) process.exit(1);

await esbuild.build({
  entryPoints: ['src/main.js'],
  bundle: true,
  outfile: 'public/bundle.js',
  format: 'iife',
  target: ['es2020'],
  minify: true,
  sourcemap: false,
  logLevel: 'warning',
});
console.log('[BUILD] public/bundle.js generado correctamente.');
