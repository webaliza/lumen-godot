// Comprueba que la simulación del núcleo portado (pruebas/sim.gd) escribe lo mismo que la del núcleo web.
// Uso: node tools/comparar-sim.cjs
// Ejecuta «node tools/sim.cjs» del repo web con el núcleo web de referencia (LUMEN_CORE = referencia/lumen-core-web-final.cjs)
// y «godot --headless --no-header --path . --script res://pruebas/sim.gd», y compara las dos salidas línea a línea. Lo
// único que puede cambiar son los milisegundos de las dos líneas que dicen cuánto se ha tardado («… · 501 ms»): se
// apartan antes de comparar y se enseñan al final, los de cada lado.
// El repo web se busca en la variable LUMEN_WEB y, si no está, en ../LUMEN (al lado de este repositorio). La ruta de
// Godot sale de LUMEN_GODOT (si no está, la de GODOT_POR_DEFECTO). Hace falta haber pasado antes el «--import» de Godot.
// Sale con 0 si las dos salidas son iguales; con 1 (y la primera línea distinta) si no; con 2 si no puede ejecutar
// alguna de las dos.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const RAIZ = path.join(__dirname, '..');
const GODOT_POR_DEFECTO = 'C:\\Users\\Francisco\\Downloads\\Godot_v4.7.2-stable_win64.exe\\Godot_v4.7.2-stable_win64_console.exe';
const GODOT = process.env.LUMEN_GODOT || GODOT_POR_DEFECTO;
const WEB = process.env.LUMEN_WEB || path.join(RAIZ, '..', 'LUMEN');
const SIM_WEB = path.join(WEB, 'tools', 'sim.cjs');
const REFERENCIA = path.join(RAIZ, 'referencia', 'lumen-core-web-final.cjs');

for (const [ruta, que] of [[SIM_WEB, 'tools/sim.cjs del repo web (pon la carpeta del repo web en la variable LUMEN_WEB)'], [GODOT, 'Godot (pon su ruta en la variable LUMEN_GODOT)']]) {
  if (!fs.existsSync(ruta)) {
    console.error(`No se encuentra ${ruta}: ${que}.`);
    process.exit(2);
  }
}

const TIEMPO = / · (\d+) ms$/;   // el final de las líneas que dicen cuánto se ha tardado
/** Ejecuta una de las dos simulaciones. Devuelve sus líneas (sin los milisegundos), los milisegundos que dice y lo que ha tardado el proceso entero. */
function ejecutar(nombre, programa, args, entorno) {
  const t0 = Date.now();
  const r = spawnSync(programa, args, { cwd: RAIZ, env: Object.assign({}, process.env, entorno), encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  const total = Date.now() - t0;
  if (r.error || r.status !== 0) {
    console.error(`La simulación de ${nombre} no ha acabado bien (${r.error ? r.error.message : 'código ' + r.status}).` + (r.stdout ? '\n' + r.stdout : ''));
    process.exit(2);
  }
  const lineas = r.stdout.replace(/\r/g, '').replace(/\n+$/, '').split('\n'), ms = [];
  return { lineas: lineas.map(l => l.replace(TIEMPO, (todo, n) => { ms.push(Number(n)); return ' · … ms'; })), ms, total };
}

const web = ejecutar('la web', process.execPath, [SIM_WEB], { LUMEN_CORE: REFERENCIA });
const godot = ejecutar('Godot', GODOT, ['--headless', '--no-header', '--path', RAIZ, '--script', 'res://pruebas/sim.gd'], {});

for (let i = 0; i < Math.max(web.lineas.length, godot.lineas.length); i++) {
  if (web.lineas[i] === godot.lineas[i]) continue;
  console.log(`DIFERENCIA en la línea ${i + 1}`);
  console.log('  web:   ' + (web.lineas[i] === undefined ? '(no hay más líneas)' : web.lineas[i]));
  console.log('  Godot: ' + (godot.lineas[i] === undefined ? '(no hay más líneas)' : godot.lineas[i]));
  process.exit(1);
}
if (web.ms.length !== 2 || godot.ms.length !== 2) {
  console.log(`Las salidas coinciden, pero no tienen las dos líneas de tiempo que se esperaban (web: ${web.ms.length}; Godot: ${godot.ms.length}).`);
  process.exit(1);
}
const tiempos = x => `runSim ${x.ms[0]} ms, runSimCampana ${x.ms[1]} ms (el proceso entero, ${(x.total / 1000).toFixed(1)} s)`;
console.log(`Idénticas: ${web.lineas.length} líneas (sin contar los milisegundos).`);
console.log('  web:   ' + tiempos(web));
console.log('  Godot: ' + tiempos(godot));
