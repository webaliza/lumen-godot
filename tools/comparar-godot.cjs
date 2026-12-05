// Comparador paso a paso entre el núcleo web de LUMEN (A) y el núcleo portado a Godot (B).
// Uso: node tools/comparar-godot.cjs [--semillas N] [--hasta-no-portada] [--espera S]
// A es referencia/lumen-core-web-final.cjs (el núcleo web compilado, que no se toca). B es un proceso de Godot sin
// ventana, el «servidor del núcleo» (pruebas/servidor_nucleo.gd): por cada llamada que se hace en A, se le pide lo mismo
// a B, que contesta con lo devuelto y con el estado de su partida en JSON; aquí se comparan.
// La ruta de Godot sale de la variable LUMEN_GODOT (si no está, la de GODOT_POR_DEFECTO, más abajo).
// Sale con 0 si los dos núcleos se comportan igual; con 1 (y un informe de la primera diferencia) si no; con 2 si los
// argumentos no valen, no se puede arrancar Godot o cargar el núcleo web, o el servidor deja de contestar.
//
// Es tools/comparar.cjs del repo web con B al otro lado de una tubería: el piloto del bloque A toma las mismas
// decisiones (salen de un generador propio de este script, nunca del azar de los núcleos) y la primera diferencia se
// busca igual. Los bloques, como allí:
//   0 · Exportaciones: los mismos nombres que exporta el núcleo web (menos los tres de la migración, que no se
//       portan), del mismo tipo, y los mismos datos (CONFIG, TAREAS… tal como los deja JSON: las funciones que llevan
//       dentro EVENTS y EXPERIENCIAS se comparan al ejecutarse en los otros bloques). Y mulberry32 (4 semillas, 5
//       tiradas de cada una).
//   A · Partidas al azar paso a paso, enteras (hasta que acaban o hasta MAX_PASOS): tras cada llamada se comparan el
//       valor devuelto y el estado entero. La mitad se juega en modo campaña y la otra mitad en el infinito. Al final
//       dice cómo acaban (modos, finales, eventos…) con las mismas líneas que tools/comparar.cjs del repo web: con las
//       mismas semillas tienen que salir iguales.
//   R · Refugiados y partida, llamada a llamada (este bloque no está en el original): las funciones de refugiados.ts y
//       partida.ts que exporta el núcleo, sobre una partida recién creada. El piloto del bloque A llama a casi todas,
//       pero con la partida ya en marcha; a herir, sanar y morder no las llama nunca directamente.
//       Al final de cada partida, lo del día del guardián y de la noche a lo que el piloto no llama directamente
//       (empezarDia, revisarTareas, resolverTareas) o llama poco (costeApagada, accionReparar, accionLampara), con el
//       estado puesto a mano («fijar»).
//   B · Simulaciones: nombreEstrategia y simularPartida con cada estrategia, y runSim completo.
//       Y unas llamadas que no están en el original: tandas con otras opciones, estrategias que no son ninguna, la luz
//       apagada, una partida de 0 días y dos tandas con el agua cambiada (CONFIG.consumo.aguaPorPersona, como horda.porDia
//       en el bloque D), que dan medianas y porcentajes con decimales y partidas que acaban en sed.
//   D · Calendario y campaña: fecha, diaDelBarco y esFinDeAnio día a día durante dos años largos, factorEstacion,
//       runSimCampana y, como ninguna partida simulada sale de la primavera con las reglas tal cual, unas cuantas
//       partidas con la horda sin crecer (CONFIG.horda.porDia = 0, solo en memoria y en los dos núcleos a la vez: en B,
//       con la orden «config»): campañas que pasan por las cuatro estaciones y cumplen el contrato, y partidas
//       infinitas que entran en el año 2. Y un día fabricado de cada estación, con lluvia y sin ella (el estado se pone
//       en B con «fijar»): la gente a por bayas, a pescar y a por agua, el guardián pesca y recoge agua, y cae la noche.
//   G · Guardar y cargar (este bloque no está en el original: allí guarda la interfaz, con JSON, que en JavaScript no
//       pierde nada): otras partidas del mismo piloto del bloque A, pero en B la partida se guarda en un texto y se
//       vuelve a cargar después de cada llamada (Partida.aTexto y Partida.deTexto; la orden «guardarYCargar» del
//       servidor), y se sigue con la cargada. A juega sin interrupciones: si lo cargado no fuera idéntico a lo guardado,
//       o la partida cargada no siguiera igual, se vería en la llamada siguiente. Además, el servidor mira cada vez que
//       la partida cargada sea la guardada dato a dato y tipo a tipo (cosa que desde aquí, por el JSON, no se ve).
//   El bloque C del original (migración de partidas antiguas) no existe aquí: en Godot no hay nada que migrar.
//
// --hasta-no-portada: ya no perdona nada. El port está completo desde la tarea 6 de la G0 (PENDIENTES, más abajo, está
// vacía), así que con la opción o sin ella es una diferencia que a Lumen le falte cualquier exportación del núcleo web.
// La opción se sigue admitiendo para que valgan las órdenes de antes. Mientras duró el port, lo apuntado en PENDIENTES
// no contaba como fallo: salía en una lista de «sin portar», y un bloque de los que lo usaban (el B y el resto del D)
// se dejaba donde pidiera algo que faltaba; el mecanismo sigue ahí por si el núcleo web creciera antes que este.
// --espera S: segundos que se espera cada respuesta del servidor (por defecto, 30). Si una no llega, se dice a qué orden
// no ha contestado y se sale con 2.
//
// Lo que cambia respecto al original, por ser B otro lenguaje:
//   · Devolver undefined y devolver null es lo mismo (GDScript solo tiene null).
//   · Donde el núcleo web lanza una excepción, el servidor tiene que responder {"error": true} en esa misma llamada, y
//     al revés: un error de Godot donde el núcleo web no falla es una diferencia. La partida se deja ahí.
//   · El estado de B llega como texto JSON y se vuelve a escribir con JSON.stringify para compararlo: «3.0» y «3» son el
//     mismo número. Ojo: al leerlo, JavaScript coloca las claves numéricas de un objeto de menor a mayor, así que el
//     orden de esas claves (las de «decisiones» del barco) no se ve desde aquí. Lo mira el servidor antes de contestar:
//     si el estado o lo devuelto no tienen las claves como un objeto de JavaScript, lo dice y aquí es una diferencia.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const RAIZ = path.join(__dirname, '..');
const GODOT_POR_DEFECTO = 'C:\\Users\\Francisco\\Downloads\\Godot_v4.7.2-stable_win64.exe\\Godot_v4.7.2-stable_win64_console.exe';
const GODOT = process.env.LUMEN_GODOT || GODOT_POR_DEFECTO;
const REFERENCIA = 'referencia/lumen-core-web-final.cjs';
const FUERA_DE_LA_G0 = ['versionAnterior', 'migrarPartida', 'migrarHistorial'];   // no se portan

const args = process.argv.slice(2);
const iSem = args.indexOf('--semillas'), iEsp = args.indexOf('--espera');
const SEMILLAS = iSem >= 0 ? parseInt(args[iSem + 1], 10) : 200;
const ESPERA = iEsp >= 0 ? parseFloat(args[iEsp + 1]) : 30;   // segundos que se espera cada respuesta del servidor
const HASTA_NO_PORTADA = args.indexOf('--hasta-no-portada') >= 0;
const deOpcion = i => (iSem >= 0 && (i === iSem || i === iSem + 1)) || (iEsp >= 0 && (i === iEsp || i === iEsp + 1));
const sobran = args.filter((a, i) => a !== '--hasta-no-portada' && !deOpcion(i));
if (sobran.length || !(SEMILLAS > 0) || !(ESPERA > 0)) {
  console.error('Uso: node tools/comparar-godot.cjs [--semillas N] [--hasta-no-portada] [--espera S]');
  process.exit(2);
}
const MAX_PASOS = 400;   // pasos del piloto por partida (un paso = una fase resuelta; un día entero cuenta como uno)
// Las llamadas que juegan cientos de partidas de una vez tardan más que ninguna otra (unos 15 s en Godot): se las espera
// estas veces más
const ORDENES_LARGAS = { runSim: 10, runSimCampana: 10 };

let A;
try { A = require(path.join(RAIZ, REFERENCIA)); } catch (e) {
  console.error(`No se puede cargar ${REFERENCIA}: ${e.message}`);
  process.exit(2);
}

/* ------------------------------ el servidor de Godot ------------------------------ */
/** Todos los .gd de una carpeta del proyecto (y de las de dentro), como rutas res://. */
function guiones(carpeta) {
  const dir = path.join(RAIZ, carpeta);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? guiones(carpeta + '/' + e.name) : e.name.endsWith('.gd') ? ['res://' + carpeta + '/' + e.name] : []);
}
/**
 * Godot solo conoce las clases con nombre (class_name Js, Azar, Lumen…) si están apuntadas en su caché del proyecto
 * (.godot/, que no se guarda en git), y esa caché solo la escribe el editor. Si falta, o no coincide con los class_name
 * que hay en scripts/, se rehace con «godot --headless --import» (unos segundos).
 */
function prepararGodot() {
  if (!fs.existsSync(GODOT)) {
    console.error(`No se encuentra Godot en ${GODOT}. Pon su ruta en la variable LUMEN_GODOT.`);
    process.exit(2);
  }
  const cache = path.join(RAIZ, '.godot', 'global_script_class_cache.cfg');
  const declaradas = guiones('scripts').map(ruta => {
    const m = /^class_name\s+(\w+)/m.exec(fs.readFileSync(path.join(RAIZ, ruta.slice('res://'.length)), 'utf8'));
    return m ? `${m[1]} ${ruta}` : null;
  }).filter(Boolean).sort();
  const apuntadas = () => {
    if (!fs.existsSync(cache)) return null;
    const lista = [], re = /"class": &"(\w+)"[\s\S]*?"path": "([^"]+)"/g, texto = fs.readFileSync(cache, 'utf8');
    for (let m; (m = re.exec(texto));) if (m[2].startsWith('res://scripts/')) lista.push(`${m[1]} ${m[2]}`);
    return lista.sort();
  };
  if (JSON.stringify(apuntadas()) === JSON.stringify(declaradas)) return;
  console.log('Godot: se rehace la caché de clases del proyecto (--import)…');
  spawnSync(GODOT, ['--headless', '--no-header', '--path', RAIZ, '--import'], { stdio: 'ignore' });
  if (JSON.stringify(apuntadas()) !== JSON.stringify(declaradas)) {
    console.error('Godot no ha apuntado las clases de scripts/ en .godot/global_script_class_cache.cfg. Prueba a mano: godot --headless --path . --import');
    process.exit(2);
  }
}

const bytes = Buffer.alloc(8);
/**
 * Una orden para el servidor, en una línea. Los números que no son enteros corrientes van como {"f64": sus 8 bytes en
 * hexadecimal}: el lector de JSON de Godot no siempre devuelve el mismo número (ver pruebas/servidor_nucleo.gd).
 * Todo en ASCII (lo demás, como \uXXXX): el servidor lee la entrada a trozos y un carácter de varios bytes le podría
 * llegar partido en dos.
 */
function linea(orden) {
  return JSON.stringify(orden, (k, v) => {
    if (typeof v !== 'number' || Number.isSafeInteger(v)) return v;
    bytes.writeDoubleLE(v);
    return { f64: bytes.toString('hex') };
  }).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) + '\n';
}

let servidor = null;
/** Arranca el servidor del núcleo. pedir(orden) devuelve una promesa con su respuesta. */
function arrancarServidor() {
  const hijo = spawn(GODOT, ['--headless', '--no-header', '--path', RAIZ, '--script', 'res://pruebas/servidor_nucleo.gd'], { stdio: ['pipe', 'pipe', 'inherit'] });
  let resto = '', espera = null, cerrado = false;
  const seAcabo = que => {
    if (cerrado) return;
    console.error(`\nEl servidor de Godot ${que}. Lo que haya dicho está más arriba.`);
    process.exit(2);
  };
  hijo.on('error', e => seAcabo(`no arranca (${e.message})`));
  hijo.on('exit', codigo => seAcabo(`ha terminado antes de tiempo (código ${codigo})`));
  hijo.stdin.on('error', () => {});   // si el servidor muere, lo dice el «exit» de arriba
  hijo.stdout.setEncoding('utf8');
  hijo.stdout.on('data', trozo => {
    resto += trozo;
    for (let i; (i = resto.indexOf('\n')) >= 0;) {
      const texto = resto.slice(0, i).replace(/\r$/, '');
      resto = resto.slice(i + 1);
      if (texto[0] !== '{' || !espera) { if (texto) console.error('[godot] ' + texto); continue; }   // no es una respuesta
      const resolver = espera;
      espera = null;
      resolver(JSON.parse(texto));
    }
  });
  return {
    pedir(orden) {
      return new Promise(resolver => {
        // Si la respuesta no llega (un bucle sin fin en el núcleo portado, un servidor colgado), se dice con qué orden y se deja
        const segundos = ESPERA * (ORDENES_LARGAS[orden.fn] || 1);
        const reloj = setTimeout(() => {
          cerrado = true;
          console.error(`\nEl servidor de Godot no ha contestado en ${segundos} s a la orden ${resumen(orden)}` + (donde.bloque ? ` (bloque ${donde.bloque}` + (donde.semilla !== null ? `, semilla ${donde.semilla}` : '') + (donde.paso !== null ? `, paso ${donde.paso}, día ${donde.dia}` : '') + ')' : '') + '. Se deja aquí.');
          hijo.kill();
          process.exit(2);
        }, segundos * 1000);
        espera = respuesta => { clearTimeout(reloj); resolver(respuesta); };
        hijo.stdin.write(linea(orden));
      });
    },
    cerrar() { cerrado = true; hijo.stdin.end(); }
  };
}
/** Una orden, en corto, para los mensajes. */
const resumen = orden => { const t = JSON.stringify(orden); return t.length > 200 ? t.slice(0, 200) + '…' : t; };
/**
 * Pide algo al servidor. Una orden que el servidor no entiende (o con la que se rompe él) es un fallo de este script, no
 * una diferencia. Lo que sí es una diferencia: que lo que iba a contestar no tenga las claves como un objeto de JavaScript.
 */
async function godot(orden) {
  const r = await servidor.pedir(orden);
  if (r.motivo && /^orden de claves JS /.test(r.motivo)) {
    cabeceraDeFallo(resumen(orden));
    console.log(`  en Godot, ${r.motivo}: un objeto de JavaScript tiene primero las claves que son enteros, de menor a mayor (Js.poner_clave_numerica), y todas son texto.`);
    salir(1);
  }
  if (r.motivo && /^guardar y cargar: /.test(r.motivo)) {
    cabeceraDeFallo(resumen(orden));
    console.log(`  en Godot, ${r.motivo}.`);
    salir(1);
  }
  if (r.motivo) {
    console.error(`\nEl servidor de Godot no puede con la orden ${resumen(orden)}: ${r.motivo}`);
    salir(2);
  }
  return r;
}
function salir(codigo) {
  if (servidor) servidor.cerrar();
  process.exit(codigo);
}

/** Copia de mulberry32 para las decisiones del piloto: no se toca el azar de los núcleos. */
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

/* ------------------------- comparación e informe ------------------------- */
const ser = v => (v === undefined ? 'undefined' : JSON.stringify(v));
const deTexto = t => (t === undefined || t === 'undefined' ? undefined : JSON.parse(t));
const tipo = v => (Array.isArray(v) ? 'lista' : v === null ? 'null' : typeof v);
function corto(v) {
  const t = v === undefined ? '(no existe)' : JSON.stringify(v);
  return t.length > 160 ? t.slice(0, 160) + '…' : t;
}
/** Primera ruta de propiedad en la que difieren dos valores ya pasados por JSON (p. ej. «refugiados[2].moral: 54 ≠ 55»). */
function primeraDiferencia(a, b, ruta) {
  if (a === b) return null;
  const ta = tipo(a), tb = tipo(b);
  if (ta !== tb || (ta !== 'lista' && ta !== 'object')) return `${ruta || '(valor)'}: ${corto(a)} ≠ ${corto(b)}`;
  if (ta === 'lista') {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      const d = primeraDiferencia(a[i], b[i], `${ruta}[${i}]`);
      if (d) return d;
    }
    return a.length !== b.length ? `${ruta}.length: ${a.length} ≠ ${b.length}` : null;
  }
  const ka = Object.keys(a), kb = Object.keys(b), sub = k => (ruta ? ruta + '.' + k : k);
  for (const k of ka) {
    if (!(k in b)) return `${sub(k)}: ${corto(a[k])} ≠ (no existe)`;
    const d = primeraDiferencia(a[k], b[k], sub(k));
    if (d) return d;
  }
  for (const k of kb) if (!(k in a)) return `${sub(k)}: (no existe) ≠ ${corto(b[k])}`;
  return ka.join() !== kb.join() ? `${ruta || '(valor)'}: mismas claves en distinto orden (${ka.join()} ≠ ${kb.join()})` : null;
}

let llamadas = 0;                // llamadas comparadas en total
const cobertura = {};            // cuántas veces se ha llamado directamente a cada función exportada
const donde = { bloque: '', semilla: null, paso: null, dia: null, perdona: false };   // perdona: ver noPortada
/** Apunta una llamada comparada. */
function contar(nombre) { llamadas++; cobertura[nombre] = (cobertura[nombre] || 0) + 1; }
function cabeceraDeFallo(accion) {
  console.log('\nDIFERENCIA');
  console.log('  bloque:  ' + donde.bloque);
  if (donde.semilla !== null) console.log('  semilla: ' + donde.semilla);
  if (donde.paso !== null) console.log(`  paso:    ${donde.paso} (día ${donde.dia})`);
  console.log('  acción:  ' + accion);
}
function fallo(accion, que, a, b) {
  cabeceraDeFallo(accion);
  console.log(`  primera diferencia (${que}, A ≠ B): ` + (primeraDiferencia(deTexto(a), deTexto(b), '') || `${corto(deTexto(a))} ≠ ${corto(deTexto(b))}`));
  salir(1);
}
/** Compara dos textos ya serializados; si no coinciden, informa y termina. */
function iguales(accion, que, a, b) { if (a !== b) fallo(accion, que, a, b); }

const mostrar = v => (typeof v === 'function' ? v.etiqueta : JSON.stringify(v));
/** Ejecuta una función y devuelve lo que devuelve, o la excepción que lanza (también se compara). */
function probar(f) {
  try { return f(); } catch (e) { return { excepcion: String(e && e.message || e) }; }
}
/** Lo devuelto por A, como lo puede devolver B: GDScript no tiene undefined. */
const sinUndefined = v => (v === undefined ? null : v);

const cuenta = o => Object.keys(o).sort().map(k => `${k} ${o[k]}`).join(', ');

/** Lo que se lanza (por dentro) cuando B contesta que una función aún no está portada. */
class NoPortada extends Error {
  constructor(nombre) { super(nombre); this.nombre = nombre; }
}
// Lo que --hasta-no-portada perdona: las exportaciones del núcleo web que todavía no están portadas. Desde la tarea 6 de
// la G0, ninguna: está todo portado, y que falte algo es una diferencia, con la opción o sin ella. (Hasta la tarea 5
// fueron las cuatro de auto.ts que piden los bloques B y el resto del D: simularPartida, runSim, runSimCampana y
// nombreEstrategia.)
const PENDIENTES = [];
/**
 * B no tiene esa función. Solo se perdona con --hasta-no-portada, si la función es de las PENDIENTES (hoy, ninguna) y
 * el bloque lo admite (donde.perdona: los bloques B y el resto del D): entonces se deja ahí lo que se estuviera
 * comparando. En cualquier otro caso es una diferencia.
 */
function noPortada(accion, nombre) {
  if (HASTA_NO_PORTADA && donde.perdona && PENDIENTES.indexOf(nombre) >= 0) throw new NoPortada(nombre);
  cabeceraDeFallo(accion);
  console.log(`  «${nombre}» no está portada en Godot (Lumen.portadas() no la trae).` + (PENDIENTES.length ? ` --hasta-no-portada solo perdona ${PENDIENTES.join(', ')}, y solo en los bloques B y D.` : ' El port está completo: no se perdona ninguna.'));
  salir(1);
}

/**
 * Llama a la misma función (sin estado) en los dos núcleos y compara lo que devuelven. Devuelve lo de A.
 * La usan los bloques B y D.
 */
async function llamarSinEstado(nombre, lista) {
  const accion = `${nombre}(${lista.map(x => JSON.stringify(x)).join(', ')})`;
  const rA = probar(() => A[nombre](...lista));
  const rB = await godot({ op: 'llamar', fn: nombre, args: lista, conEstado: false, sinEstado: true });
  if (rB.noPortada) noPortada(accion, rB.noPortada);
  contar(nombre);
  // A la excepción de A le corresponde un {"error": true} de B (como en el bloque A)
  const excepcion = !!(rA && rA.excepcion);
  if (excepcion !== !!rB.error) fallo(accion, 'valor devuelto', ser(sinUndefined(rA)), ser(rB.error ? '(error en Godot)' : rB.ret));
  if (!excepcion) iguales(accion, 'valor devuelto', ser(sinUndefined(rA)), ser(rB.ret));
  return rA;
}
/**
 * Llama a la misma función en los dos núcleos, cada uno con su partida (SA es la de A; la de B la guarda el servidor),
 * y compara lo devuelto y los dos estados. Aquí nada debe fallar: una excepción de A o un error de Godot es una
 * diferencia. Un argumento que sea función (ver «refDe») se resuelve con SA; a B se le manda {ref: id}.
 * conEstado = false: la función no recibe el estado como primer argumento. La usan los bloques R y D.
 */
async function llamarEnPartida(SA, nombre, lista, conEstado, accion) {
  lista = lista || [];
  accion = accion || `${nombre}(${lista.map(mostrar).join(', ')})`;
  const xs = lista.map(x => (typeof x === 'function' ? x(SA) : x));
  const rA = probar(() => (conEstado === false ? A[nombre](...xs) : A[nombre](SA, ...xs)));
  const rB = await godot({ op: 'llamar', fn: nombre, args: lista.map(x => (typeof x === 'function' ? { ref: x.id } : x)), conEstado: conEstado !== false });
  if (rB.noPortada) noPortada(accion, rB.noPortada);
  contar(nombre);
  const excepcion = !!(rA && rA.excepcion);
  if (excepcion || rB.error) fallo(accion, 'valor devuelto', ser(excepcion ? rA : sinUndefined(rA)), ser(rB.error ? '(error en Godot)' : rB.ret));
  if ((rA === SA) !== rB.esEstado) fallo(accion, 'valor devuelto', ser(rA === SA ? '(el estado)' : sinUndefined(rA)), ser(rB.esEstado ? '(el estado)' : rB.ret));
  if (rA !== SA) iguales(accion, 'valor devuelto', ser(sinUndefined(rA)), ser(rB.ret));
  iguales(accion, 'estado', ser(SA), ser(rB.estado));
  return rA;
}
/** El refugiado con ese id (en el faro, en la puerta o en el muelle) de cada estado. */
function refDe(id) {
  const f = S => S.refugiados.concat(S.llegadas, S.muelle).find(r => r.id === id) || null;
  f.etiqueta = 'ref#' + id; f.id = id;
  return f;
}
/** Empieza la misma partida en los dos núcleos y compara los dos estados. Devuelve el de A. */
async function nuevaPartida(semilla, modo) {
  const SA = A.newGame(semilla, modo);
  const nueva = await godot({ op: 'nueva', semilla, modo });
  if (nueva.noPortada) noPortada(`newGame(${semilla}, '${modo}')`, nueva.noPortada);
  contar('newGame');
  if (nueva.error) fallo(`newGame(${semilla}, '${modo}')`, 'valor devuelto', ser('(el estado)'), ser('(error en Godot)'));
  iguales(`newGame(${semilla}, '${modo}')`, 'estado', ser(SA), ser(nueva.estado));
  return SA;
}

/* ------------------------------- bloque 0 -------------------------------- */
let sinPortar = [];   // con --hasta-no-portada: las exportaciones del núcleo web que Lumen todavía no tiene
let funcionesDeLumen = [];   // las funciones que exporta Lumen (para la línea de cobertura del final)
async function bloqueExportaciones() {
  donde.bloque = '0 · exportaciones';
  const B = await godot({ op: 'exportaciones' });   // {nombres: {nombre: 'function' | 'object'}, datos: {nombre: valor}}
  const deLaWeb = Object.keys(A).filter(k => FUERA_DE_LA_G0.indexOf(k) < 0);
  funcionesDeLumen = Object.keys(B.nombres).filter(k => B.nombres[k] === 'function');
  sinPortar = HASTA_NO_PORTADA ? deLaWeb.filter(k => !(k in B.nombres) && PENDIENTES.indexOf(k) >= 0) : [];
  // Los mismos nombres y del mismo tipo. Un nombre de más en Lumen es siempre una diferencia; uno de menos, también,
  // salvo, con --hasta-no-portada, los apuntados en PENDIENTES (hoy, ninguno)
  const nombres = (lista, tipoDe) => lista.slice().sort().map(k => `${k}:${tipoDe(k)}`);
  iguales('nombres y tipos de las exportaciones (module.exports frente a Lumen.portadas())', 'exportaciones',
    ser(nombres(deLaWeb.filter(k => sinPortar.indexOf(k) < 0), k => typeof A[k])), ser(nombres(Object.keys(B.nombres), k => B.nombres[k])));
  const datos = deLaWeb.filter(k => typeof A[k] !== 'function' && k in B.nombres);
  for (const k of datos) iguales(`datos de ${k}`, k, ser(A[k]), ser(B.datos[k]));
  for (const s of [0, 1, 46, 0xffffffff]) {
    const gA = A.mulberry32(s), vB = (await godot({ op: 'mulberry32', semilla: s, cuantos: 5 })).valores;
    for (let i = 0; i < 5; i++) iguales(`mulberry32(${s}), valor ${i + 1}`, 'valor devuelto', ser(gA()), ser(vB[i]));
    contar('mulberry32');
  }
  console.log(`0 · exportaciones: ${deLaWeb.length - sinPortar.length} de ${deLaWeb.length} nombres, con sus tipos; datos de ${datos.join(', ') || '(ninguno)'}; mulberry32: idénticas` + (sinPortar.length ? ' hasta donde llega el port' : ''));
  if (sinPortar.length) console.log(`    sin portar (${sinPortar.length}): ${sinPortar.join(', ')}`);
}

/* ------------------------------- bloque A -------------------------------- */
// Lo que se apunta de las partidas del piloto: cómo acaban, qué eventos salen, en qué modo se juegan… Cada bloque que
// las juega (el A y el G) lleva su apunte
const nuevoApunte = () => ({ finales: {}, eventos: {}, modos: {}, sucesos: { transformaciones: 0, naufragios: 0, muertos: 0 }, capituloMasAlto: 0 });
const apunteA = nuevoApunte();

async function partidaAlAzar(semilla, apunte) {
  const { finales, eventos, modos, sucesos } = apunte;
  donde.semilla = semilla; donde.paso = 0; donde.dia = 0;
  const rng = mulberry32(semilla ^ 0x9e3779b9);
  const azar = n => Math.floor(rng() * n), elige = arr => arr[azar(arr.length)], suerte = p => rng() < p;
  const C = A.CONFIG;
  let SA = null, SB = null, roto = false;   // SB: el último estado que ha mandado B

  /**
   * Llama a la misma función en los dos núcleos y compara lo devuelto y los dos estados.
   * Un argumento que sea función se resuelve con cada estado (para pasar «el mismo» refugiado de cada partida): a B se
   * le manda {ref: id}. conEstado = false: la función no recibe el estado como primer argumento.
   */
  async function llamar(nombre, lista, conEstado) {
    lista = lista || [];
    const accion = `${nombre}(${lista.map(mostrar).join(', ')})`;
    const con = (S, L) => () => {
      const xs = lista.map(x => (typeof x === 'function' ? x(S) : x));
      return conEstado === false ? L[nombre](...xs) : L[nombre](S, ...xs);
    };
    const rA = probar(con(SA, A));
    const rB = await godot({ op: 'llamar', fn: nombre, args: lista.map(x => (typeof x === 'function' ? { ref: x.id } : x)), conEstado: conEstado !== false });
    if (rB.noPortada) noPortada(accion, rB.noPortada);
    contar(nombre);
    const excepcion = !!(rA && rA.excepcion);
    if (excepcion || rB.error) {
      // Godot no tiene excepciones: a la de A le corresponde un {"error": true} de B, y la partida se deja ahí
      if (excepcion !== !!rB.error) fallo(accion, 'valor devuelto', ser(excepcion ? rA : (rA === SA ? '(el estado)' : sinUndefined(rA))), ser(rB.error ? '(error en Godot)' : (rB.esEstado ? '(el estado)' : rB.ret)));
      roto = true;
      return rA;
    }
    SB = rB.estado;
    // Devolver el propio estado y devolver otra cosa (aunque se parezca) no es lo mismo
    if ((rA === SA) !== rB.esEstado) fallo(accion, 'valor devuelto', ser(rA === SA ? '(el estado)' : sinUndefined(rA)), ser(rB.esEstado ? '(el estado)' : rB.ret));
    if (rA !== SA) iguales(accion, 'valor devuelto', ser(sinUndefined(rA)), ser(rB.ret));
    iguales(accion, 'estado', ser(SA), ser(SB));
    return rA;
  }
  /** El refugiado con ese id (en el faro, en la puerta o en el muelle) de cada estado. */
  const ref = id => {
    const f = S => S.refugiados.concat(S.llegadas, S.muelle).find(r => r.id === id) || null;
    f.etiqueta = 'ref#' + id; f.id = id;
    return f;
  };
  const idAlAzar = () => (SA.refugiados.length ? elige(SA.refugiados).id : 0);

  // Estilo de la partida: de ordenada (caos 0: atiende lo que falta, deja las tareas del autojugador, da la luz que piden)
  // a caótica (caos 1: todo al azar). Una de cada cuatro descuida la despensa (para que haya finales por hambre y sed).
  // Una de cada diez se juega con un generador inyectado con usarRng.
  const caos = Math.pow(rng(), 1.5), pOscuro = caos * 0.2, descuidada = suerte(0.25);
  const inyectado = semilla % 10 === 0;
  const escaso = recursos => recursos.slice().sort((a, b) => SA[a] - SA[b])[0];
  // Las semillas impares, en modo campaña; las pares, en el infinito
  const modo = semilla % 2 ? 'campana' : 'infinito';

  donde.perdona = false;   // en este bloque todo tiene que estar portado
  try {
    if (inyectado) { A.usarRng(mulberry32(semilla)); await godot({ op: 'usarRng', semilla }); contar('usarRng'); }
    SA = A.newGame(semilla, modo);
    const nueva = await godot({ op: 'nueva', semilla, modo });
    if (nueva.noPortada) noPortada(`newGame(${semilla}, '${modo}')`, nueva.noPortada);
    contar('newGame');
    if (nueva.error) fallo(`newGame(${semilla}, '${modo}')`, 'valor devuelto', ser('(el estado)'), ser('(error en Godot)'));
    SB = nueva.estado;
    iguales(`newGame(${semilla}, '${modo}')`, 'estado', ser(SA), ser(SB));
    modos[SA.modo || 'sin modo'] = (modos[SA.modo || 'sin modo'] || 0) + 1;

    while (!SA.fin && !roto && donde.paso < MAX_PASOS) {
      donde.paso++; donde.dia = SA.dia;
      switch (SA.fase) {
        case 'inicio': case 'noche':
          await llamar('morning'); break;
        case 'parte':
          if (suerte(0.05)) await llamar(elige(['resolverLlegada', 'elegirEvento', 'zarpar', 'night', 'accionPescar']), [0]);   // fuera de fase: no debe pasar nada
          await llamar('continuarParte'); break;
        case 'llegadas': {
          const r = SA.llegadas[0];
          await llamar('esDiaDeBarco'); await llamar('camasLibres'); await llamar('penaRechazo', [ref(r.id)]);
          if (r.vendaje && suerte(0.7)) await llamar('examinar', [ref(r.id)]);
          const x = rng();
          if (x < 0.05 + 0.2 * caos) await llamar('hacerSitio', [idAlAzar()]);
          else await llamar('resolverLlegada', [x < 0.85]);
          break;
        }
        case 'evento': {
          if (SA.evento.decision || !SA.evento.resultado.length) eventos[SA.evento.id] = (eventos[SA.evento.id] || 0) + 1;
          const ops = SA.evento.opciones, validas = ops.map((o, i) => i).filter(i => !ops[i].off);
          if (suerte(0.05)) await llamar('elegirEvento', [ops.length + azar(2)]);   // opción que no existe
          await llamar('elegirEvento', [elige(validas)]);
          break;
        }
        case 'barco': {
          for (const r of SA.refugiados.concat(SA.muelle)) {
            if (r.tipo === 'nino' ? suerte(0.1) : suerte(0.5)) await llamar('pedirQuedarse', [r.id, elige([null, null, 'comida', 'dinero'])]);
          }
          await llamar('plazasBarco');
          if (suerte(0.1 * caos)) await llamar('echar', [idAlAzar()]);
          if (suerte(0.8)) await llamar('embarcar');
          if (suerte(0.4)) await llamar('comprarDefensa', ['guardia']);
          if (suerte(0.5)) await llamar('comprarDefensa', ['refuerzo']);
          if (suerte(0.05)) await llamar('comprarDefensa', ['nada']);
          for (let n = descuidada ? azar(4) : 2 + azar(10); n > 0; n--) {
            const rec = descuidada || suerte(0.3 + 0.7 * caos) ? elige(Object.keys(C.barco.precios).concat('dinero')) : escaso(['combustible', 'comida', 'agua']);
            await llamar('comprar', [rec, 1 + azar(4)]);
          }
          await llamar('zarpar');
          break;
        }
        case 'dia': {
          await llamar('personas');
          for (let n = descuidada ? azar(5) : 2 + azar(3); n > 0; n--) {
            const a = descuidada || suerte(0.4 + 0.6 * caos)
              ? elige(['accionHablar', 'accionAgua', 'accionPescar', 'accionLampara', 'accionReparar', 'accionRebuscar'])
              : (SA.agua <= SA.comida ? 'accionAgua' : 'accionPescar');
            if (a === 'accionReparar') {
              const e = suerte(0.1) ? 'tejado' : escaso(['vallas', 'puertas', 'torre']);
              await llamar('motivoAccion', ['reparar', e]); await llamar(a, [e]);
            } else if (a === 'accionLampara') { await llamar('motivoAccion', ['lampara']); await llamar(a); }
            else await llamar(a, a === 'accionHablar' ? [idAlAzar()] : []);
          }
          const x = rng();
          await llamar('nivelMaximo'); await llamar('fijarLuz', [x < pOscuro ? 0 : (x < 0.9 - 0.7 * caos ? SA.demanda : azar(5))]);
          if (!suerte(caos)) await llamar('autoTareas');
          for (const r of SA.refugiados.slice()) {
            const ts = await llamar('tareasDe', [ref(r.id)], false);
            if (ts.length && suerte(caos)) {
              const t = elige(ts);
              await llamar('tareaImposible', [ref(r.id), t]); await llamar('asignarTarea', [r.id, t]);
              if (suerte(0.3)) { await llamar('textoRendimiento', [ref(r.id), t]); await llamar('rendimientoTarea', [ref(r.id), t]); await llamar('describirTarea', [t, ref(r.id)], false); }
            }
            if (suerte(0.03)) await llamar('asignarTarea', [r.id, elige(Object.keys(A.TAREAS))]);   // quizá no pueda hacerla
            if (suerte(0.2)) { await llamar('notaDe', [ref(r.id)], false); await llamar('eficacia', [ref(r.id)], false); }
            if (r.vendaje && suerte(0.3)) await llamar('examinar', [ref(r.id)]);
            if (r.herido && suerte(0.4)) await llamar('curarConMedicina', [r.id]);
            if (suerte(r.examen === 'mordedura' || r.cuarentena ? 0.3 : 0.05 * caos)) await llamar('ponerCuarentena', [r.id, !r.cuarentena]);
          }
          if (suerte(0.08 * caos)) await llamar('echar', [idAlAzar()]);
          await llamar('prevision', [SA.luz]); await llamar('calcularDefensa', [null]); await llamar('colaDeTareas'); await llamar('avisosDeTareas'); await llamar('costeApagada');
          await llamar('night');
          break;
        }
        default:
          fallo('(piloto)', 'fase desconocida', ser(SA.fase), ser(SB.fase));
      }
    }
    if (!roto) { await llamar('puntuacion'); await llamar('resumenPartida', ['2026-12-01']); }   // tras una excepción, el estado de B ya no vale
  } finally {
    if (inyectado) { A.usarRng(null); await godot({ op: 'usarRng', semilla: null }); }
  }
  const causa = roto ? 'excepción' : (SA.fin ? SA.fin.causa : 'sin acabar');
  finales[causa] = (finales[causa] || 0) + 1;
  for (const k in sucesos) sucesos[k] += SA.stats[k];
  apunte.capituloMasAlto = Math.max(apunte.capituloMasAlto, SA.capitulo);
  return SA.noches;
}

async function bloqueAzar() {
  donde.bloque = 'A · partidas al azar paso a paso';
  const antes = llamadas;
  let noches = 0, masLarga = 0;
  const { finales, eventos, modos, sucesos } = apunteA;
  for (let semilla = 1; semilla <= SEMILLAS; semilla++) { const n = await partidaAlAzar(semilla, apunteA); noches += n; masLarga = Math.max(masLarga, n); }
  donde.semilla = donde.paso = donde.dia = null;
  console.log(`A · ${SEMILLAS} partidas al azar: ${llamadas - antes} llamadas, ${noches} noches (la más larga, ${masLarga}), idénticas`);
  console.log(`    modos: ${cuenta(modos) || '(ninguno)'} · finales: ${cuenta(finales) || '(ninguno)'} · ${cuenta(sucesos)} · capítulo más alto ${apunteA.capituloMasAlto}`);
  console.log(`    eventos (${Object.keys(eventos).length} de ${A.EVENTS.length}): ` + cuenta(eventos));
}

/* ------------------------------- bloque G -------------------------------- */
// Guardar y cargar. Las partidas son otras que las del bloque A (semillas de SEMILLA_G en adelante), con el mismo piloto.
const SEMILLA_G = 5000, PARTIDAS_G = 20;
async function bloqueGuardar() {
  donde.bloque = 'G · guardar y cargar tras cada llamada';
  const antes = llamadas, PARTIDAS = Math.min(SEMILLAS, PARTIDAS_G), apunte = nuevoApunte();
  let noches = 0, veces = 0;
  await godot({ op: 'guardarYCargar', siempre: true });
  try {
    for (let i = 1; i <= PARTIDAS; i++) noches += await partidaAlAzar(SEMILLA_G + i, apunte);
  } finally {
    veces = (await godot({ op: 'guardarYCargar', siempre: false })).veces;   // y B vuelve a jugar sin guardar
  }
  donde.semilla = donde.paso = donde.dia = null;
  // Si el servidor no ha guardado y cargado la partida (al menos una vez por noche jugada), este bloque no mira lo que dice mirar
  if (!(veces > 0 && veces >= noches)) {
    console.log(`\nEL BLOQUE G NO LLEGA A DONDE DEBE: en ${PARTIDAS} partidas (${noches} noches) el servidor solo ha guardado y cargado la partida ${veces} veces.`);
    salir(1);
  }
  console.log(`G · guardar y cargar: ${PARTIDAS} partidas al azar (semillas ${SEMILLA_G + 1} a ${SEMILLA_G + PARTIDAS}) con la partida de Godot guardada y vuelta a cargar tras cada llamada (${veces} veces): ${llamadas - antes} llamadas, ${noches} noches, idénticas`);
  console.log(`    modos: ${cuenta(apunte.modos) || '(ninguno)'} · finales: ${cuenta(apunte.finales) || '(ninguno)'} · ${cuenta(apunte.sucesos)} · eventos: ${Object.keys(apunte.eventos).length} de ${A.EVENTS.length}`);
}

/* ------------------------------- bloque R -------------------------------- */
async function bloqueRefugiados() {
  donde.bloque = 'R · refugiados y partida, llamada a llamada';
  const antes = llamadas, PARTIDAS = Math.min(SEMILLAS, 30);
  let SA = null;
  donde.perdona = false;   // en este bloque todo tiene que estar portado
  /** Como el «llamar» del bloque A: la misma función en los dos núcleos, y se comparan lo devuelto y los dos estados. */
  const llamar = (nombre, lista, conEstado) => llamarEnPartida(SA, nombre, lista, conEstado);
  const ref = refDe;
  const TAREAS = Object.keys(A.TAREAS).concat('nada');
  {
    for (let semilla = 1; semilla <= PARTIDAS; semilla++) {
      donde.semilla = semilla;
      const modo = semilla % 2 ? 'campana' : 'infinito';
      SA = await nuevaPartida(semilla, modo);
      const id = SA.refugiados[0].id, r = ref(id), nadie = ref(999);
      await llamar('personas'); await llamar('camasLibres'); await llamar('puntuacion'); await llamar('resumenPartida', ['2026-12-04']);
      await llamar('notaDe', [r], false); await llamar('eficacia', [r], false);
      const tareas = await llamar('tareasDe', [r], false);
      for (const t of TAREAS) {
        await llamar('describirTarea', [t], false); await llamar('describirTarea', [t, r], false);
        await llamar('rendimientoTarea', [r, t]); await llamar('textoRendimiento', [r, t]);
      }
      await llamar('asignarTarea', [id, tareas[semilla % tareas.length]]); await llamar('asignarTarea', [id, TAREAS[semilla % TAREAS.length]]); await llamar('asignarTarea', [999, 'pescar']);
      await llamar('herir', semilla % 3 === 0 ? [r] : semilla % 3 === 1 ? [r, null] : [r, 'se ha caído por la escalera']);   // sin causa, sin tocar la moral y con causa
      await llamar('herir', [r]); await llamar('tareasDe', [r], false);
      await llamar(semilla % 2 ? 'curarConMedicina' : 'sanar', semilla % 2 ? [id] : [r], semilla % 2 ? undefined : false);
      await llamar('curarConMedicina', [id]); await llamar('sanar', [r], false);
      await llamar('examinar', [r]); await llamar('examinar', [nadie]);
      await llamar('morder', [r]); await llamar('morder', [r]);
      await llamar('ponerCuarentena', [id, true]); await llamar('ponerCuarentena', [id, true]); await llamar('tareasDe', [r], false);
      if (semilla % 2) await llamar('ponerCuarentena', [id, false]);
      await llamar('echar', [999]); await llamar('echar', [id]); await llamar('echar', [id]);
      await llamar('personas'); await llamar('camasLibres'); await llamar('puntuacion'); await llamar('resumenPartida');
      // Y lo del día del guardián a lo que el piloto del bloque A llama poco o no llama directamente: con cosas rotas,
      // para que reparar tenga qué hacer. El estado se pone en B con «fijar».
      SA.vallas = 40 + semilla; SA.torre = 100 - (semilla % 3) * 10; SA.lampara = 96 - semilla * 3; SA.materiales = semilla % 7;
      SA.apagadasCapitulo = semilla % 5; SA.guardian.heridoDias = semilla % 3; SA.luz = 4;
      await godot({ op: 'fijar', estado: SA });
      await llamar('costeApagada'); await llamar('accionLampara');   // todavía no es de día: no se puede
      await llamar('empezarDia'); await llamar('nivelMaximo');
      for (const e of ['vallas', 'torre', 'tejado', 'puertas']) await llamar('accionReparar', [e]);
      await llamar('accionLampara'); await llamar('accionLampara');
      // Las dos de la noche a las que el piloto no llama directamente (van dentro de empezarDia y de night): con gente
      // dentro, cada cual con su tarea, lo que haga falta para hacerlas y alguna que hoy no se puede
      const dentro = A.newGame(semilla + 500, modo).refugiados.concat(A.newGame(semilla + 600, modo).refugiados, A.newGame(semilla + 700, modo).refugiados);
      dentro.forEach((x, i) => { x.id = 50 + i; x.tarea = ['reparar', 'pescar', 'descansar', 'bayas', 'agua', 'rebuscar', 'defender'][(semilla + i * 3) % 7]; });
      SA.refugiados = dentro; SA.dia = semilla * 13; SA.hoy.lluvia = semilla % 2 === 0; SA.vallas = semilla % 4 ? 70 : 100; SA.torre = 100; SA.puertas = 100;
      await godot({ op: 'fijar', estado: SA });
      await llamar('revisarTareas'); await llamar('resolverTareas'); await llamar('resolverTareas');
    }
  }
  donde.semilla = null;
  console.log(`R · refugiados y partida: ${llamadas - antes} llamadas sobre ${PARTIDAS} partidas recién creadas, idénticas`);
}

/* ------------------------------- bloque B -------------------------------- */
// Es uno de los dos sitios donde --hasta-no-portada perdonaría lo apuntado en PENDIENTES (donde.perdona = true, y se
// recoge el NoPortada que lanza noPortada); el otro es el resto del bloque D.
async function bloqueSimulaciones() {
  donde.bloque = 'B · simulaciones';
  const antes = llamadas;
  let delOriginal = 0, conDecimales = false, deSed = false;
  donde.perdona = true;
  try {
    for (const e of A.CONFIG.sim.estrategias) {
      await llamarSinEstado('nombreEstrategia', [e]);
      for (let s = 1000; s <= 1049; s++) for (const r of [true, false]) {
        donde.semilla = s;
        await llamarSinEstado('simularPartida', [e, s, 300, r]);
      }
      donde.semilla = null;
    }
    await llamarSinEstado('runSim', []);
    delOriginal = llamadas - antes;
    // Lo que sigue no está en el original. Las tandas con otras opciones (runSim() a secas juega siempre un número par
    // de partidas: la mediana de un número impar no la pisa), una estrategia que no es ninguna (se juega como «demanda»
    // y su nombre es ella misma), la luz apagada como estrategia y una partida que no llega a empezar
    await llamarSinEstado('runSim', [{ partidas: 5, maxDias: 30, semillaBase: 7, estrategias: ['ciclo', 0, 'demandaApaga'], retenerAdultos: true }]);
    await llamarSinEstado('runSim', [{ partidas: 1, estrategias: [3] }]);
    await llamarSinEstado('runSimCampana', [{ partidas: 3, semillaBase: 2000, estrategias: ['demanda', 4], retenerAdultos: true }]);
    for (const e of ['otra', '', 0, null]) await llamarSinEstado('nombreEstrategia', [e]);
    await llamarSinEstado('simularPartida', ['otra', 1000, 60, true, 'campana']);
    await llamarSinEstado('simularPartida', [0, 1001, 60, false]);
    await llamarSinEstado('simularPartida', ['ciclo', 1002, 0, false]);
    // Y dos tandas con el agua cambiada (solo en memoria y en los dos núcleos a la vez, como horda.porDia en el bloque D),
    // porque con las reglas tal cual las tablas no pasan por todo lo que saben hacer: casi todos los porcentajes salen
    // enteros antes de redondear, las dos partidas del medio suelen durar lo mismo y el autojugador no muere nunca de sed
    // (ni una vez en 6400 partidas). Con el triple de agua por persona, ocho partidas dan medianas con medio día y
    // porcentajes acabados en ,5; con cincuenta veces más, el guardián muere de sed la segunda noche
    const K = A.CONFIG.consumo, agua = K.aguaPorPersona;
    try {
      K.aguaPorPersona = 3;
      await godot({ op: 'config', ruta: 'consumo.aguaPorPersona', valor: 3 });
      const ocho = { partidas: 8, semillaBase: 1, estrategias: ['demanda', 2] };
      const tabla = await llamarSinEstado('runSim', [ocho]), campana = await llamarSinEstado('runSimCampana', [ocho]);
      const conMedio = f => [13, 38, 63, 88].includes(f.pctHambre);   // 1, 3, 5 o 7 partidas de 8
      conDecimales = tabla.some(f => f.mediana % 1 !== 0) && tabla.some(conMedio) && campana.some(conMedio);
      K.aguaPorPersona = 50;
      await godot({ op: 'config', ruta: 'consumo.aguaPorPersona', valor: 50 });
      const tres = { partidas: 3, maxDias: 10, estrategias: [2, 'ciclo'] };
      const una = await llamarSinEstado('simularPartida', [2, 1000, 10, false]);
      const secas = await llamarSinEstado('runSim', [tres]), secasCampana = await llamarSinEstado('runSimCampana', [tres]);
      deSed = una.causa === 'sed' && secas.concat(secasCampana).every(f => f.pctHambre === 100);
    } finally {
      K.aguaPorPersona = agua;
      await godot({ op: 'config', ruta: 'consumo.aguaPorPersona', valor: agua });
    }
    iguales('CONFIG, después de devolver consumo.aguaPorPersona a su valor', 'CONFIG', ser(A.CONFIG), ser((await godot({ op: 'exportaciones' })).datos.CONFIG));
  } catch (e) {
    if (!(e instanceof NoPortada)) throw e;
    console.log(`B · simulaciones: sin comparar («${e.nombre}» está sin portar)`);
    return;
  } finally { donde.perdona = false; donde.semilla = null; }
  // Si las tandas con el agua cambiada dejan de dar medianas y porcentajes con decimales, o de acabar en sed, ya no
  // miran lo que dicen mirar
  if (!conDecimales || !deSed) {
    console.log(`\nEL BLOQUE B NO LLEGA A DONDE DEBE: las tandas con el triple de agua por persona ${conDecimales ? 'dan' : 'no dan'} medianas y porcentajes con decimales; las de cincuenta veces más ${deSed ? 'acaban' : 'no acaban'} todas en sed. Hay que ajustar sus partidas.`);
    salir(1);
  }
  console.log(`B · simulaciones: ${delOriginal} llamadas (nombreEstrategia y simularPartida con cada estrategia, y runSim), idénticas`);
  console.log(`    y ${llamadas - antes - delOriginal} más que no están en el original (tandas con otras opciones, estrategias que no son ninguna, la luz apagada, 0 días y tandas con el agua cambiada: medianas y porcentajes con decimales, y la muerte de sed), idénticas`);
}

/* ------------------------------- bloque D -------------------------------- */
async function bloqueCalendario() {
  donde.bloque = 'D · calendario y campaña';
  const antes = llamadas, K = A.CONFIG.calendario;
  const llamar = llamarSinEstado;
  donde.perdona = false;   // el calendario tiene que estar portado entero
  for (let dia = 0; dia <= K.diasPorAnio * 2 + K.diasPorSemana + 1; dia++) for (const f of ['fecha', 'diaDelBarco', 'esFinDeAnio']) await llamar(f, [dia]);
  for (const e of Object.keys(A.CONFIG.estaciones)) for (const que of ['lluvia', 'agua', 'pesca', 'bayas']) await llamar('factorEstacion', [e, que]);
  const delCalendario = llamadas - antes;
  // El resto del bloque es el otro sitio donde --hasta-no-portada perdonaría lo apuntado en PENDIENTES (como el bloque B)
  const causas = {}, dias = {};
  let anioMasAlto = 1, tablaConElAnioEntero = false;
  donde.perdona = true;
  try {
    await llamar('runSimCampana', []);
    // El año entero: con la horda sin crecer, quien sigue la demanda acaba el año (docs/sim-fase-1.md del repo web).
    // Solo en memoria, y en los dos núcleos a la vez
    const porDia = A.CONFIG.horda.porDia;
    A.CONFIG.horda.porDia = 0;
    await godot({ op: 'config', ruta: 'horda.porDia', valor: 0 });
    try {
      for (const e of ['demanda', 'demandaApaga', 2]) for (let s = 1000; s <= 1003; s++) {
        donde.semilla = s;
        const c = await llamar('simularPartida', [e, s, K.diasPorAnio * 2, false, 'campana']);
        causas[c.causa] = (causas[c.causa] || 0) + 1;
        const i = await llamar('simularPartida', [e, s, K.diasPorAnio + 2 * K.diasPorSemana, false, 'infinito']);
        anioMasAlto = Math.max(anioMasAlto, A.fecha(i.ultimoDia).anio);
      }
      // Y la tabla de la campaña con esas mismas doce partidas (esto no está en el original): con las reglas tal cual
      // ninguna sale de la primavera, y runSimCampana() da siempre 100, 0, 0, 0 en las estaciones y 0 en el contrato
      const tabla = await llamar('runSimCampana', [{ partidas: 4, estrategias: ['demanda', 'demandaApaga', 2] }]);
      tablaConElAnioEntero = tabla.some(f => f.pctInvierno > 0) && tabla.some(f => f.pctContrato > 0 && f.pctContrato < 100);
    } finally {
      A.CONFIG.horda.porDia = porDia;
      await godot({ op: 'config', ruta: 'horda.porDia', valor: porDia });
      donde.semilla = null;
    }
    // Que la CONFIG de B ha vuelto a ser la de A (si no, todo lo que viniera después se compararía con otras reglas)
    iguales('CONFIG, después de devolver horda.porDia a su valor', 'CONFIG', ser(A.CONFIG), ser((await godot({ op: 'exportaciones' })).datos.CONFIG));
    // Las estaciones en las tareas y en las acciones del guardián: una partida llevada a su primer día jugable y puesta, en
    // los dos núcleos a la vez, en el tercer día de cada estación, con lluvia y sin ella
    const TAREAS_DE_ESTACION = ['bayas', 'pescar', 'agua'];
    for (const e of Object.keys(K.estaciones)) for (const lluvia of [false, true]) for (let s = 1; s <= 6; s++) {
      const dia = (K.estaciones[e][0] - 1) * K.diasPorSemana + 3, caso = `${e}${lluvia ? ', con lluvia' : ''}`;
      donde.semilla = s;
      const SA = await nuevaPartida(s, 'campana');
      /** La misma función, cada núcleo con su estado: se comparan lo devuelto y los dos estados. */
      const los2 = (nombre, lista) => llamarEnPartida(SA, nombre, lista, true, `${nombre} (${caso}, día ${dia})`);
      for (let tope = 30; SA.fase !== 'dia' && !SA.fin && tope > 0; tope--) {
        const f = SA.fase;
        if (f === 'inicio') await los2('morning');
        else if (f === 'parte') await los2('continuarParte');
        else if (f === 'llegadas') await los2('resolverLlegada', [true]);
        else if (f === 'evento') await los2('elegirEvento', [SA.evento.opciones.findIndex(o => !o.off)]);
        else break;
      }
      if (SA.fase !== 'dia' || !SA.refugiados.length) continue;
      // El día fabricado: se cambia en A y el estado entero se pone en B (hasta aquí eran idénticos)
      SA.dia = dia; SA.capitulo = A.fecha(dia).semana; SA.barcoDia = A.diaDelBarco(dia); SA.hoy.lluvia = lluvia;
      await godot({ op: 'fijar', estado: SA });
      for (let i = 0; i < SA.refugiados.length; i++) {
        const t = TAREAS_DE_ESTACION[i % TAREAS_DE_ESTACION.length], id = SA.refugiados[i].id, suyo = refDe(id);
        await los2('tareaImposible', [suyo, t]); await los2('asignarTarea', [id, t]);
        await los2('rendimientoTarea', [suyo, t]); await los2('textoRendimiento', [suyo, t]);
      }
      await los2('accionPescar'); await los2('accionAgua'); await los2('avisosDeTareas'); await los2('night');
      dias[e] = (dias[e] || 0) + 1;
    }
  } catch (e) {
    if (!(e instanceof NoPortada)) throw e;
    console.log(`D · calendario: ${delCalendario} llamadas (fecha, diaDelBarco y esFinDeAnio de ${K.diasPorAnio * 2 + K.diasPorSemana + 2} días, y factorEstacion), idénticas`);
    console.log(`    la campaña, sin comparar («${e.nombre}» está sin portar)`);
    return;
  } finally { donde.perdona = false; donde.semilla = null; }
  // Si ninguna campaña cumple el contrato, ninguna partida infinita pasa de año, falta el día fabricado de alguna
  // estación o la tabla de la campaña con la horda sin crecer no llega al invierno con unos contratos cumplidos y otros
  // no, este bloque ya no mira lo que dice mirar
  if (!causas.contrato || anioMasAlto < 2 || Object.keys(K.estaciones).some(e => !(dias[e] >= 6)) || !tablaConElAnioEntero) {
    console.log(`\nEL BLOQUE D NO LLEGA A DONDE DEBE: campañas con la horda sin crecer: ${cuenta(causas) || '(ninguna)'}; año más alto en el infinito: ${anioMasAlto}; días fabricados por estación: ${cuenta(dias) || '(ninguno)'}; la tabla de la campaña con la horda sin crecer ${tablaConElAnioEntero ? 'llega' : 'no llega'} al invierno con contratos cumplidos y sin cumplir. Hay que ajustar sus partidas.`);
    salir(1);
  }
  console.log(`D · calendario y campaña: ${llamadas - antes} llamadas (fecha, diaDelBarco y esFinDeAnio de ${K.diasPorAnio * 2 + K.diasPorSemana + 2} días, factorEstacion, runSimCampana, simularPartida y runSimCampana con la horda sin crecer y un día de cada estación con su noche), idénticas`);
  console.log(`    campañas con la horda sin crecer: ${cuenta(causas)} · el infinito llega al año ${anioMasAlto} · días fabricados: ${cuenta(dias)}`);
}

(async () => {
  const t0 = Date.now();
  prepararGodot();
  servidor = arrancarServidor();
  console.log(`A = ${REFERENCIA}\nB = Godot (${GODOT})`);
  await bloqueExportaciones();
  await bloqueAzar();
  await bloqueGuardar();
  await bloqueRefugiados();
  await bloqueSimulaciones();
  await bloqueCalendario();
  console.log('Llamadas por función: ' + cuenta(cobertura));
  // La cobertura: a cuántas de las funciones que exporta Lumen se ha llamado directamente (y comparado) alguna vez
  const nunca = funcionesDeLumen.filter(k => !cobertura[k]);
  console.log(`Cobertura: llamadas directas a ${funcionesDeLumen.length - nunca.length} de las ${funcionesDeLumen.length} funciones que exporta Lumen` + (nunca.length ? ` · sin llamada directa (${nunca.length}): ${nunca.join(', ')}` : ' (todas)'));
  const aMedias = sinPortar.length > 0;
  console.log(`${aMedias ? 'Idénticos hasta donde llega el port' : 'Idénticos'}: ${llamadas} llamadas comparadas en ${((Date.now() - t0) / 1000).toFixed(1)} s.`);
  salir(0);
})().catch(e => {
  console.error(e);
  salir(2);
});
