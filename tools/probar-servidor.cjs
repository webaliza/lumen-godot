// Prueba el servidor del núcleo (pruebas/servidor_nucleo.gd) por su tubería: cómo lee las líneas y qué contesta cuando
// algo va mal. Lo que hacen las funciones del núcleo no se mira aquí: eso es cosa de tools/comparar-godot.cjs.
// Uso: node tools/probar-servidor.cjs
// Escribe «OK» y sale con 0 si todo va bien; si no, dice qué falla (y lo que Godot haya dicho por su salida de error) y
// sale con 1. La ruta de Godot, como en el comparador: la variable LUMEN_GODOT.
// Hace falta que la caché de clases de Godot esté hecha (godot --headless --path . --import, o haber pasado el comparador)
// y que Lumen tenga ya CONFIG (desde la tarea 2 de la G0).
'use strict';
const path = require('path');
const { spawn } = require('child_process');

const RAIZ = path.join(__dirname, '..');
const GODOT = process.env.LUMEN_GODOT || 'C:\\Users\\Francisco\\Downloads\\Godot_v4.7.2-stable_win64.exe\\Godot_v4.7.2-stable_win64_console.exe';
const ESPERA = 20;   // segundos

const hijo = spawn(GODOT, ['--headless', '--no-header', '--path', RAIZ, '--script', 'res://pruebas/servidor_nucleo.gd'], { stdio: ['pipe', 'pipe', 'pipe'] });
let resto = '', deError = '', cerrado = false;
const lineas = [], esperando = [];
hijo.stdout.setEncoding('utf8');
hijo.stdout.on('data', trozo => {
  resto += trozo;
  for (let i; (i = resto.indexOf('\n')) >= 0;) {
    const texto = resto.slice(0, i).replace(/\r$/, '');
    resto = resto.slice(i + 1);
    if (esperando.length) esperando.shift()(texto); else lineas.push(texto);
  }
});
hijo.stderr.setEncoding('utf8');
hijo.stderr.on('data', trozo => { deError += trozo; });   // los errores que se provocan aquí a propósito: solo se enseñan si algo falla
hijo.on('error', e => terminar(`Godot no arranca (${e.message})`));
hijo.on('exit', codigo => { if (!cerrado) terminar(`el servidor ha terminado antes de tiempo (código ${codigo})`); });

let comprobaciones = 0, ultima = '(ninguna)';   // ultima: la última comprobación que ha pasado
function terminar(fallo) {
  if (fallo) {
    console.log('FALLA: ' + fallo);
    if (deError.trim()) console.log('--- salida de error de Godot ---\n' + deError.trim());
  } else console.log(`OK (${comprobaciones} comprobaciones)`);
  cerrado = true;
  hijo.kill();
  process.exit(fallo ? 1 : 0);
}
/** La siguiente línea que escriba el servidor (como objeto). */
function respuesta() {
  return new Promise(resolver => {
    const reloj = setTimeout(() => terminar(`el servidor no contesta en ${ESPERA} s (lo último que ha ido bien: «${ultima}»)`), ESPERA * 1000);
    const dar = texto => {
      clearTimeout(reloj);
      try { resolver(JSON.parse(texto)); } catch (e) { terminar(`el servidor escribe algo que no es JSON: ${texto.slice(0, 200)}`); }
    };
    if (lineas.length) dar(lineas.shift()); else esperando.push(dar);
  });
}
const escribir = texto => hijo.stdin.write(texto);
const pausa = ms => new Promise(r => setTimeout(r, ms));
/** Como lo quiere el servidor: en ASCII, y lo demás como \uXXXX. */
const ascii = texto => texto.replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
/** Escribe órdenes (ya como texto, una por línea) y devuelve la respuesta a cada una. */
async function pedir(...ordenes) {
  escribir(ordenes.map(o => ascii(o) + '\n').join(''));
  const r = [];
  for (let i = 0; i < ordenes.length; i++) r.push(await respuesta());
  return r;
}
function igual(que, obtenido, esperado) {
  comprobaciones++;
  const a = JSON.stringify(obtenido), b = JSON.stringify(esperado);
  if (a !== b) terminar(`${que}: sale ${a.slice(0, 300)} y se espera ${b.slice(0, 300)}`);
  ultima = que;
}

// Una orden que devuelve la partida sin tocarla: usarRng(null), sin estado de entrada (deja el generador como estaba)
const VER_PARTIDA = '{"op":"llamar","fn":"usarRng","args":[null],"conEstado":false}';
const INTERNO = { error: true, motivo: 'error interno del servidor' };
const tiradas = k => ({ valores: (g => Array.from({ length: k }, g))(mulberry32(46)) });
function mulberry32(semilla) {
  let a = semilla >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

(async () => {
  /* --- las líneas --- */
  // Varias órdenes en una sola escritura: se contestan todas, en su orden
  const tres = await pedir('{"op":"mulberry32","semilla":46,"cuantos":1}', '{"op":"mulberry32","semilla":46,"cuantos":2}', '{"op":"mulberry32","semilla":46,"cuantos":3}');
  igual('tres órdenes en una escritura', tres, [tiradas(1), tiradas(2), tiradas(3)]);
  // Una orden en dos escrituras, y el final de una junto al principio de la siguiente
  escribir('{"op":"mulberry32","se'); await pausa(200); escribir('milla":46,"cuantos":4}\n{"op":"mulb'); await pausa(200); escribir('erry32","semilla":46,"cuantos":5}\n');
  igual('una orden partida en dos escrituras', await respuesta(), tiradas(4));
  igual('el final de una orden y el principio de otra en la misma escritura', await respuesta(), tiradas(5));
  // Líneas en blanco y finales de línea de Windows: no cuentan
  escribir('\n\r\n{"op":"mulberry32","semilla":46,"cuantos":1}\r\n');
  igual('líneas en blanco y \\r\\n', await respuesta(), tiradas(1));
  // El salto de línea llega solo, más tarde: no se toma por el final de la entrada
  escribir('{"op":"mulberry32","semilla":46,"cuantos":2}'); await pausa(200); escribir('\n'); await pausa(200); escribir('\n{"op":"mulberry32","semilla":46,"cuantos":3}\n');
  igual('una orden cuyo salto de línea llega después', await respuesta(), tiradas(2));
  igual('y la orden siguiente', await respuesta(), tiradas(3));
  // Una línea larga (más de lo que se lee de una vez), con caracteres que no son ASCII y con llaves y comillas dentro del texto
  const largo = 'ñandú — «faro» € "}{\\ '.repeat(8000);
  const fijarLargo = ascii(JSON.stringify({ op: 'fijar', estado: { texto: largo } })) + '\n';
  escribir(fijarLargo);
  igual(`fijar con una línea de ${fijarLargo.length} bytes`, await respuesta(), { ok: true });
  igual('la línea larga llega entera', await pedir(VER_PARTIDA), [{ ret: null, esEstado: false, estado: { texto: largo } }]);
  // La misma, en pedazos de 5.000 bytes con una pausa entre uno y otro
  igual('fijar para vaciar la partida', await pedir('{"op":"fijar","estado":{}}'), [{ ok: true }]);
  for (let i = 0; i < fijarLargo.length; i += 5000) { escribir(fijarLargo.slice(i, i + 5000)); await pausa(5); }
  igual('fijar con la línea larga a pedazos', await respuesta(), { ok: true });
  igual('la línea a pedazos llega entera', await pedir(VER_PARTIDA), [{ ret: null, esEstado: false, estado: { texto: largo } }]);
  // Líneas que, con su salto, miden justo lo que se lee de una vez, el doble, y un byte más
  const justa = relleno => JSON.stringify({ op: 'fijar', estado: { texto: 'x'.repeat(relleno) } });
  for (const bytes of [65536, 2 * 65536, 65537]) {
    igual(`fijar con una línea de ${bytes} bytes`, await pedir(justa(bytes - 1 - justa(0).length)), [{ ok: true }]);
    igual(`y la orden siguiente (tras la de ${bytes} bytes)`, await pedir('{"op":"mulberry32","semilla":46,"cuantos":2}'), [tiradas(2)]);
  }

  /* --- lo que no se entiende --- */
  igual('una línea que no es JSON', await pedir('hola'), [{ error: true, motivo: 'la orden no es un objeto JSON' }]);
  igual('una orden desconocida', await pedir('{"op":"bailar"}'), [{ error: true, motivo: 'orden desconocida: bailar' }]);
  igual('una función que Lumen no tiene', await pedir('{"op":"llamar","fn":"bailar","args":[]}'), [{ noPortada: 'bailar' }]);

  /* --- errores del propio servidor: se dicen, y el servidor sigue --- */
  igual('mulberry32 sin semilla', await pedir('{"op":"mulberry32"}'), [INTERNO]);
  igual('fijar sin estado', await pedir('{"op":"fijar"}'), [INTERNO]);
  igual('fijar con un número que no se puede leer', await pedir('{"op":"fijar","estado":{"x":{"f64":"zz"}}}'), [INTERNO]);
  igual('fijar con algo que no es un objeto', await pedir('{"op":"fijar","estado":7}'), [{ error: true, motivo: 'el estado de «fijar» no es un objeto' }]);
  igual('llamar sin nombre de función', await pedir('{"op":"llamar"}'), [INTERNO]);
  igual('tras los errores, el servidor sigue', await pedir('{"op":"mulberry32","semilla":46,"cuantos":3}'), [tiradas(3)]);

  /* --- los datos de Lumen y la orden «config» --- */
  const porDia = async () => (await pedir('{"op":"exportaciones"}'))[0].datos.CONFIG.horda.porDia;
  const deFabrica = await porDia();
  igual('exportaciones trae CONFIG', typeof deFabrica, 'number');
  igual('config cambia una cifra de CONFIG', await pedir('{"op":"config","ruta":"horda.porDia","valor":0}'), [{ ok: true }]);
  igual('la cifra cambiada se ve en exportaciones', await porDia(), 0);
  const hex = Buffer.alloc(8); hex.writeDoubleLE(deFabrica);
  igual('config la devuelve a su valor (con decimales: como {"f64"})', await pedir(`{"op":"config","ruta":"horda.porDia","valor":{"f64":"${hex.toString('hex')}"}}`), [{ ok: true }]);
  igual('y vuelve a ser la de antes, bit a bit', await porDia(), deFabrica);
  igual('config con una ruta que no existe', await pedir('{"op":"config","ruta":"no.existe.nada","valor":1}'), [INTERNO]);

  /* --- la orden «guardarYCargar»: la partida se guarda y se vuelve a cargar tras cada «nueva» y cada «llamar» --- */
  const NUEVA = '{"op":"nueva","semilla":46,"modo":"campana"}', MANANA = '{"op":"llamar","fn":"morning","args":[]}';
  const seguida = await pedir(NUEVA, MANANA, MANANA);
  igual('una partida y su primera mañana', [typeof seguida[0].estado.rng, seguida[1].esEstado, seguida[1].estado.fase], ['number', true, 'parte']);
  igual('guardarYCargar se pone (y hasta ahora no se había guardado nada)', await pedir('{"op":"guardarYCargar","siempre":true}'), [{ ok: true, veces: 0 }]);
  igual('con guardarYCargar, la partida es la misma que sin guardar', await pedir(NUEVA, MANANA, MANANA), seguida);
  igual('guardarYCargar se quita, y dice cuántas veces se ha guardado y cargado', await pedir('{"op":"guardarYCargar","siempre":false}'), [{ ok: true, veces: 3 }]);
  igual('sin guardarYCargar, la partida sigue siendo la misma', await pedir(NUEVA, MANANA, MANANA), seguida);
  igual('y ya no se guarda', await pedir('{"op":"guardarYCargar"}'), [{ ok: true, veces: 0 }]);

  /* --- el orden de las claves de JavaScript en lo que se contesta --- */
  const claves = async (que, estado, esperado) => {
    igual(`fijar (${que})`, await pedir(`{"op":"fijar","estado":${estado}}`), [{ ok: true }]);
    const [r] = await pedir(VER_PARTIDA);
    igual(que, r.motivo || 'bien', esperado);
  };
  await claves('índices en orden y antes que el texto', '{"dia":3,"decisiones":{"3":"a","7":"b","10":"c","-1":0,"07":1,"4294967295":2,"nombre":3}}', 'bien');
  await claves('índices de mayor a menor', '{"dia":3,"barco":{"decisiones":{"7":"b","3":"a"}}}', 'orden de claves JS en estado.barco.decisiones');
  await claves('un índice detrás de una clave de texto', '{"lista":[{"a":1},{"b":1,"2":0}]}', 'orden de claves JS en estado.lista[1]');
  await claves('un índice suelto detrás de una clave de texto, arriba del todo', '{"dia":3,"0":1}', 'orden de claves JS en estado');
  terminar(null);
})();
