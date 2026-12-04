// Genera pruebas/esperados-js.json: lo que da JavaScript (este Node) en las operaciones que GDScript hace de otra manera.
// Uso: node tools/esperados-js.cjs
// pruebas/pruebas.gd lee ese archivo y comprueba contra él los helpers de scripts/core/js.gd y el azar de scripts/core/azar.gd.
// El archivo no se guarda en git: sale igual cada vez (los valores «al azar» vienen de un generador con semilla fija).
//
// Formato. Los números con decimales no viajan como texto: el lector de JSON de Godot no siempre devuelve el mismo
// número de 64 bits que JavaScript (se desvía en el último bit en uno de cada diez). Van como los 8 bytes del número en
// hexadecimal (orden «little-endian», el de PackedByteArray.decode_double); aquí, «hex». Los enteros van tal cual.
//   round:      [[hex x, hex Math.round(x)]…]                500 valores
//   texto:      [[hex x, String(x)]…]                        2.000 valores
//   toFixed:    [[hex x, x.toFixed(1), x.toFixed(2)]…]       500 valores
//   imul:       [[a, b, Math.imul(a, b)]…]                   200 pares de enteros
//   div:        [[a, b, hex a / b]…]                         divisiones de dos enteros
//   mod:        [[hex a, hex b, hex a % b]…]                 restos con decimales y negativos
//   orden:      { entrada: [{id, clave}…], ascendente: [id…], descendente: [id…] }   50 objetos con empates
//   mulberry32: { "<semilla>": [tirada × 2^32…] }            10.000 tiradas de las semillas 0, 1, 46 y 0xffffffff
//   azar:       { semilla, pasos: [[función, argumentos…, resultado]…], rngFinal }   las tiradas de azar.ts, seguidas, sobre
//               un mismo estado: ['rInt', a, b, r], ['pick', lista, elegido], ['chance', hex p, r], ['redondeoAzar', hex x, r]
//               y ['elegirPonderado', [hex peso…], r]
// Y lo que el núcleo web tiene dentro pero no exporta (textos.ts y diario.ts), sacado del propio núcleo compilado
// (referencia/lumen-core-web-final.cjs), para probar scripts/core/textos.gd y scripts/core/diario.gd:
//   textos:     { tablas: {NOMBRES, NINO, TAREAS, RECURSO…}, experiencias: [[clave, [sus claves], f, m, pasado de una mujer,
//               pasado de un hombre]…], ao: [de una mujer, de un hombre], le: [ídem] }
//   diario:     { lista: [[nombres, texto]…], yNombre: [[nombre, texto]…], sig, pct y chelines: [[hex n, texto]…],
//               coma: [[hex n o {s: texto}, texto]…], enBalas: [[recurso, hex n, hex resultado]…], cuanto: [[recurso, hex n, texto]…],
//               balasMedia: hex, gastoBalas: { semilla, valores, rngFinal },
//               decir: { limite, pasos: [[día, texto, clase o null, ¿se pasa la clase?]…], registro, informe (los dos, como
//               texto JSON), mudo: [lo mismo que un paso] } }
//   eventos:    [[id, [sus claves, funciones incluidas]]…]   la lista EVENTS, en su orden
// Y refugiados.ts, partida.ts, dia.ts y eventos.ts (con lo que estos dos usan de noche.ts y de barco.ts), también del
// núcleo compilado, para probar scripts/core/refugiados.gd, partida.gd, dia.gd, eventos.gd, noche.gd y barco.gd (el
// comparador, hasta que estén la noche y el barco, no pasa del primer día):
//   partida:    { nuevas: [[[semilla, modo o nada], el estado que da newGame, como texto JSON]…],
//               sinNadie: lo mismo, con CONFIG.inicio.refugiadosAdultos a 0 (sin ninguna tirada: se ve cómo nace S.rng),
//               escenarios: [{ nombre, nueva: [semilla, modo o nada], claves: [las del estado, en su orden],
//               inicio: {clave: texto JSON}, pasos: […], clavesFinal }…] }
//               Un escenario es una partida nueva y una lista de pasos sobre ella. Cada paso dice lo que se hace, lo que
//               devuelve (como texto JSON; «(el estado)» si devuelve la propia partida) y «cambios»: las claves del estado
//               cuyo texto JSON ha cambiado con ese paso, con su texto nuevo (así se ve también que no se toca nada más):
//                 [función, ¿recibe el estado?, [argumentos…], devuelto, cambios, id]   una función del núcleo (de
//                                                    cualquiera de esos archivos); id (si está): lo devuelto es ese
//                                                    refugiado de la partida, el mismo objeto, no una copia
//                 ['=', [ruta…], valor, cambios]     se pone a mano un valor en el estado (S.hoy.lluvia, S.refugiados[2].gripe…)
//                 ['+', lista, [opciones o nada], el refugiado creado, cambios]   S[lista].push(crearRefugiado(S, opciones))
//                 ['rng', [hex…], semilla]           se inyecta un generador (usarRng): da primero esos valores, uno por tirada,
//                                                    y después los de mulberry32(semilla). ['rng', null]: se quita
//                 ['config', [ruta…], valor]         se cambia una cifra de CONFIG (al cerrar el escenario se deja como estaba)
//               Dos «funciones» de los pasos no son del núcleo: condicionesDeEventos (la condición de cada evento de EVENTS,
//               en su orden) y eventoFn (id, función, argumentos…: esa función de ese evento, llamada directamente).
//               En los argumentos y en los valores, {ref: id} es el refugiado con ese id (de refugiados, llegadas o muelle;
//               null si no está), {refs: [id o null…]} una lista de ellos y {f64: hex} un número con decimales.
'use strict';
const fs = require('fs');
const path = require('path');

/** El mismo generador que el núcleo, para que los valores «al azar» sean los mismos en cada ejecución. */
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
const rng = mulberry32(20261204);
const entero = (a, b) => a + Math.floor(rng() * (b - a + 1));
const buf = Buffer.alloc(8);
const hex = x => { buf.writeDoubleLE(x); return buf.toString('hex'); };
/** Completa una lista hasta n valores con lo que dé f. */
function hasta(lista, n, f) {
  while (lista.length < n) lista.push(f(lista.length));
  if (lista.length !== n) throw new Error(`sobran valores: ${lista.length} de ${n}`);
  return lista;
}

/* --- Math.round: las mitades suben siempre (-2,5 → -2), no se alejan del cero como en Godot --- */
const paraRound = [0.5, -0.5, 1.5, -1.5, 2.5, -2.5, 3.5, -3.5, 0.49999999999999994, -0.49999999999999994, 0.5000000000000001, -0.5000000000000001,
  0, -0, 1, -1, 1e21, -1e21, 4503599627370497, -4503599627370497, 4503599627370495.5, -4503599627370495.5, 9007199254740991, 0.1, -0.1, 0.9, -0.9];
for (let k = -50; k <= 50; k++) paraRound.push(k + 0.5);
hasta(paraRound, 500, i => (i % 3 === 0 ? entero(-200, 200) / 4 : i % 3 === 1 ? (rng() - 0.5) * 200 : entero(0, 2000) / 20 * 1.15));

/* --- String(x): enteros sin «.0» y, si no, el decimal más corto que vuelve al mismo número --- */
const paraTexto = [0, -0, 1, -1, 3, 10, 100, 0.5, -0.5, 0.1 + 0.2, 0.1 * 3, 8 / 3, -8 / 3, 1 / 3, 2 / 3, 1e-7, -1e-7, 1e-6, 1.5e-7, 0.000001234, 1.25e-9,
  123456789012345680000, 1e21, 1e22, -1e21, 1.5e21, 999999999999999900000, 9007199254740991, 9007199254740992, 9007199254740993, 4294967295, 4294967296, -2147483648,
  5e-324, 1.7976931348623157e308, 2.2250738585072014e-308, 0.30000000000000004, 0.7, 1.1, 2.675, 1.005, 100.5, 0.05, 54.99999999999999, 1e15 + 0.5, 123456.789,
  1385020324000237.2, 936604286046557.8, 181560785918090.12,   // donde String.num_scientific de Godot no da lo mismo que JS
  // Justo a medio camino entre dos decimales igual de cortos: JavaScript se queda con el que acaba en cifra par
  1385020324000237.25, 1385020324000237.75, 1385020324000238.25, 1385020324000238.75, 181560785918090.125, 181560785918090.375, 181560785918090.625, 181560785918090.875];
for (let k = 0; k < 150; k++) paraTexto.push(k, -k * 7, k + 0.5, -(k + 0.5));          // enteros y mitades
{ let suma = 0; for (let k = 0; k < 150; k++) { suma += 0.1; paraTexto.push(suma); } }  // décimas acumuladas
for (let a = 1; a <= 20; a++) for (let b = 2; b <= 9; b++) paraTexto.push(a / b);      // divisiones
for (let k = 0; k < 150; k++) paraTexto.push(Math.round(rng() * 1000) / 10, entero(1, 60) * 1.15, entero(1, 40) * 0.25 * 0.85);   // como en los textos del juego
hasta(paraTexto, 2000, i => {
  switch (i % 5) {
    case 0: return rng() * 1000;
    case 1: return (rng() - 0.5) * Math.pow(10, entero(-12, 24));
    case 2: return entero(0, 5000) / entero(1, 97);
    case 3: return entero(-1e9, 1e9) * Math.pow(10, entero(0, 13));   // enteros grandes, también por encima de 2^53
    default: return Math.round(rng() * 1e6) / Math.pow(10, entero(0, 6));
  }
});

/* --- toFixed: redondea el valor exacto que hay en memoria (1.005 es 1.00499…, y sale «1.00») y las mitades exactas suben --- */
const paraFixed = [1.005, 2.45, 8.35, -1.25, 1.25, 0.125, 0.375, 0.05, 0.25, 0.35, 0.45, 2.5, -2.5, 0.5, -0.5, 0, -0, -0.04, -0.05, 0.04, 0.005, 0.015, 0.025, 1.45, 1.55,
  9.95, 9.995, 99.95, 99.995, 0.95, 0.995, 1e-10, 123.456, 1e20, 123456789012345680000, 9223372036854775808, 1e21, -1e21, 4503599627370496.5, 9007199254740993,
  10, 100, 0.1, 0.2, 0.3, 1 / 3, 2 / 3, 8 / 3];
for (let k = 0; k < 100; k++) paraFixed.push(k / 20, -k / 8);
hasta(paraFixed, 500, i => (i % 3 === 0 ? entero(0, 100000) / entero(1, 200) : i % 3 === 1 ? (rng() - 0.3) * 500 : entero(0, 4000) / 200 + 0.005));

/* --- Math.imul: producto de 32 bits con signo --- */
const paraImul = [[0, 0], [1, 1], [-1, -1], [-1, 1], [0xffffffff, 5], [0x7fffffff, 0x7fffffff], [0x7fffffff, 2], [-2147483648, -2147483648], [-2147483648, -1],
  [0x6D2B79F5, 0x6D2B79F5], [0xffffffff, 0xffffffff], [65536, 65536], [65535, 65537], [4294967296 + 5, 3], [-4294967296 - 5, 3], [123456789, 987654321]];
hasta(paraImul, 200, i => (i % 2 ? [entero(-2147483648, 2147483647), entero(-2147483648, 2147483647)] : [entero(0, 4294967295), entero(0, 4294967295) | 1]));

/* --- la división: 5 / 2 es 2,5 (en GDScript, con dos enteros, 2) --- */
const paraDiv = [[5, 2], [-5, 2], [7, 2], [1, 3], [2, 3], [10, 4], [100, 200], [0, 5], [-1, 3], [54, 100]];
hasta(paraDiv, 100, () => [entero(-500, 500), entero(1, 200) * (rng() < 0.2 ? -1 : 1)]);

/* --- el resto: con decimales y con el signo del dividendo --- */
const paraMod = [[5.5, 2], [-5.5, 2], [5.5, -2], [-5.5, -2], [-7.5, 2], [7, 3], [-7, 3], [7, -3], [-4, 2], [0.3, 0.1], [1, 0.1], [10, 2.5], [0.5, 1], [-0.5, 1], [53, 371], [372, 371]];
hasta(paraMod, 200, i => (i % 2 ? [entero(-400, 400), entero(1, 30)] : [(rng() - 0.5) * 100, (rng() - 0.5) * 20 || 1]));

/* --- la ordenación: estable (los que empatan siguen en el orden en que estaban) --- */
const entrada = [];
for (let id = 1; id <= 50; id++) entrada.push({ id, clave: entero(0, 4) });
const orden = {
  entrada,
  ascendente: entrada.slice().sort((a, b) => a.clave - b.clave).map(o => o.id),
  descendente: entrada.slice().sort((a, b) => b.clave - a.clave).map(o => o.id)
};

/* --- mulberry32: las 10.000 primeras tiradas, como enteros (tirada × 2^32 es exacto) --- */
const tiradas = {};
for (const s of [0, 1, 46, 0xffffffff]) {
  const g = mulberry32(s);
  tiradas[s] = [];
  for (let i = 0; i < 10000; i++) tiradas[s].push(g() * 4294967296);
}

/* --- las tiradas de src/core/azar.ts (copiadas tal cual, sin los tipos; el núcleo compilado no las exporta) --- */
function rand(S) {
  S.rng = (S.rng + 0x6D2B79F5) | 0;
  let t = S.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rInt(S, a, b) { return a + Math.floor(rand(S) * (b - a + 1)); }
function pick(S, arr) { return arr[Math.floor(rand(S) * arr.length)]; }
function chance(S, p) { return rand(S) < p; }
function redondeoAzar(S, x) { const b = Math.floor(x); return b + (chance(S, x - b) ? 1 : 0); }
function elegirPonderado(S, pesos) {
  const total = pesos.reduce((a, b) => a + b, 0);
  let x = rand(S) * total;
  for (let i = 0; i < pesos.length; i++) { x -= pesos[i]; if (x < 0) return i; }
  return pesos.length - 1;
}
const azar = { semilla: 46, pasos: [], rngFinal: 0 };
{
  const S = { rng: azar.semilla };
  const NOMBRES = ['Ana', 'Bruno', 'Carla', 'Dario', 'Elsa', 'Fidel', 'Gema', 'Hugo', 'Irene'];
  for (let i = 0; i < 500; i++) {
    switch (i % 5) {
      case 0: { const a = entero(-3, 10), b = a + entero(0, 12); azar.pasos.push(['rInt', a, b, rInt(S, a, b)]); break; }
      case 1: { const lista = NOMBRES.slice(0, entero(1, NOMBRES.length)); azar.pasos.push(['pick', lista, pick(S, lista)]); break; }
      case 2: { const p = i % 20 === 2 ? entero(0, 1) : rng(); azar.pasos.push(['chance', hex(p), chance(S, p)]); break; }
      case 3: { const x = i % 20 === 3 ? entero(0, 9) : rng() * 12 * (i % 3 ? 1 : 0.15); azar.pasos.push(['redondeoAzar', hex(x), redondeoAzar(S, x)]); break; }
      default: { const pesos = []; for (let n = entero(1, 6); n > 0; n--) pesos.push(rng() < 0.5 ? entero(0, 8) : rng() * 3); azar.pasos.push(['elegirPonderado', pesos.map(hex), elegirPonderado(S, pesos)]); }
    }
  }
  azar.rngFinal = S.rng;
}

/* --- lo que el núcleo web no exporta: las tablas de textos.ts y las funciones de diario.ts ---
   En el núcleo compilado son variables y funciones sueltas del archivo. Para alcanzarlas se ejecuta su código dentro de una
   función que, al acabar, las devuelve: así los valores esperados salen del propio núcleo web, no de una copia.
   (CONFIG no hace falta aquí, salvo por el límite del registro: sus datos los compara tools/comparar-godot.cjs.) */
const DE_DENTRO = ['CONFIG', 'NOMBRES', 'NINO', 'EXPERIENCIAS', 'TAREAS', 'RECURSO', 'ESTRUCTURA', 'EXCUSAS', 'ZONAS', 'SECRETOS', 'SECRETOS_NINO', 'ESTACION',
  'EMPIEZA_ESTACION', 'CLIMA', 'ao', 'le', 'decir', 'lista', 'yNombre', 'sig', 'pct', 'coma', 'gastoBalas', 'balasMedia', 'enBalas', 'cuanto', 'chelines',
  // refugiados.ts
  'tipoDe', 'presentacion', 'pasadoDe', 'porId', 'quitar', 'cambiarMoral', 'cambiarConfianza', 'moralGrupo', 'moralTodos', 'eficacia', 'puedeTrabajar', 'tieneFiebre', 'exp',
  'factorTarea', 'esExclusiva', 'tareasDe', 'describirTarea', 'rendimientoTarea', 'textoRendimiento', 'notaDe', 'elegirExperiencia', 'camasLibres', 'personas',
  'examinadorDisponible', 'crearRefugiado', 'ponerVendaje', 'herir', 'sanar', 'morder', 'examinar', 'echar', 'asignarTarea', 'ponerCuarentena', 'curarConMedicina',
  // partida.ts
  'newGame', 'puntuacion', 'terminar', 'resumenPartida', 'cambiarRep',
  // azar.ts y calendario.ts (para los escenarios del día)
  'usarRng', 'diaDelBarco',
  // dia.ts
  'morning', 'decirFecha', 'mayuscula', 'efectosEstacion', 'rendimientoAccion', 'rendimientoEstacion', 'costeApagada', 'naufragio', 'cierreTransformado', 'parteDeLaManana',
  'probLlegadas', 'generarLlegadas', 'continuarParte', 'siguienteLlegada', 'esDiaDeBarco', 'penaRechazo', 'resolverLlegada', 'hacerSitio', 'empezarDia', 'nivelMaximo',
  'fijarLuz', 'puedeActuar', 'accionReparar', 'accionLampara', 'accionPescar', 'accionAgua', 'accionRebuscar', 'accionHablar', 'accionCurarGuardian',
  // eventos.ts
  'adultosDentro', 'candidatosFiebre', 'EVENTS', 'probEventoHostil', 'tirarEvento', 'elegirEvento', 'trasEvento',
  // lo que dia.ts y eventos.ts usan de noche.ts y de barco.ts
  'estructuraMasDebil', 'quienHace', 'tareaImposible', 'revisarTareas', 'llegaBarco'];
// Tres funciones de refugiados.ts y una de dia.ts (accionCurarGuardian) no están en el núcleo compilado (solo las usa la
// interfaz web, y al compilar el núcleo se quedan fuera): van aquí, copiadas tal cual de src/core (sin los tipos), y se
// ejecutan con las tablas y las funciones del propio núcleo.
const SOLO_EN_EL_FUENTE = [
  "const tipoDe = (r) => (r.tipo === 'nino' ? NINO[r.g] : EXPERIENCIAS[r.exp][r.g]);",
  "const pasadoDe = (r) => (r.tipo === 'nino' ? `Viene sol${ao(r)}. No dice de dónde.` : EXPERIENCIAS[r.exp].pasado(r));",
  "function esExclusiva(tarea) { return CONFIG.tareasComunes.indexOf(tarea) < 0; }",
  "function accionCurarGuardian(S) {",
  "  if (S.fase !== 'dia' || S.guardian.heridoDias <= 0 || S.medicinas < 1) return false;",
  "  S.medicinas--; S.guardian.heridoDias = 0;",
  "  decir(S, 'Te coses el tobillo con la última luz de la tarde. Mañana subirás la escalera sin cojear.');",
  "  return true;",
  "}"
].join('\n');
const codigo = fs.readFileSync(path.join(__dirname, '..', 'referencia', 'lumen-core-web-final.cjs'), 'utf8');
const N = new Function('module', 'exports', 'require', `${codigo}\n${SOLO_EN_EL_FUENTE}\nreturn { ${DE_DENTRO.join(', ')} };`)({ exports: {} }, {}, require);

const TABLAS = ['NOMBRES', 'NINO', 'TAREAS', 'RECURSO', 'ESTRUCTURA', 'EXCUSAS', 'ZONAS', 'SECRETOS', 'SECRETOS_NINO', 'ESTACION', 'EMPIEZA_ESTACION', 'CLIMA'];
const textos = {
  tablas: Object.fromEntries(TABLAS.map(k => [k, N[k]])),
  experiencias: Object.keys(N.EXPERIENCIAS).map(k => {
    const e = N.EXPERIENCIAS[k];
    return [k, Object.keys(e), e.f, e.m, e.pasado({ g: 'f' }), e.pasado({ g: 'm' })];
  }),
  ao: [N.ao({ g: 'f' }), N.ao({ g: 'm' })],
  le: [N.le({ g: 'f' }), N.le({ g: 'm' })]
};

const diario = {};
{
  // yNombre mira cómo empieza el nombre (hi, i, í; en mayúsculas o minúsculas): los que empiezan así, los que casi, y letras raras
  const nombres = ['Marta', 'Inés', 'Íñigo', 'Hugo', 'Irene', 'Andrés', 'Hilario', 'hiena', 'isla', 'ícaro', 'Hielo', 'Hueso', 'Olalla', 'Y', 'i', 'I', 'í', 'Í', 'h', 'H',
    'hi', 'HI', 'hI', 'Hi', 'hí', 'HÍ', '', ' Inés', 'Ximena', 'HIPÓLITO', 'Ignacio', 'ïo', 'Ìo', 'ıo', 'İo', 'hıo', 'Hİo', 'Yolanda', 'ya', 'Elías', 'Úrsula', 'ǐo', 'ⅰ'];
  diario.yNombre = nombres.map(n => [n, N.yNombre(n)]);
  diario.lista = [[], ['Marta'], ['Inés'], ['Marta', 'Inés'], ['Inés', 'Marta'], ['Marta', 'Hugo', 'Irene'], ['Andrés', 'Mateo', 'Tomás', 'Íñigo'], ['Hilario', 'Hugo'], ['Hugo', 'Hilario'],
    ['Marta', 'Lucía', 'Carmen', 'Inés', 'Rosa'], ['', ''], ['Ana', '']].map(l => [l, N.lista(l)]);
  diario.sig = [0, -0, 1, -1, 5, -5, 10, -10, 15, -15, 20, -25, 100, 1.5, -1.5, 0.25, -0.1, 2.5, -7.5, 0.1 + 0.2].map(n => [hex(n), N.sig(n)]);
  const paraPct = [0, 1, 0.5, 0.25, 0.125, 0.005, 0.015, 0.025, 0.2, 0.05, 0.15, 0.35, 0.6, 0.7, 0.075, 1.5, 0.3, 0.999, 0.994, 0.995, 0.145, 0.285, 0.565, 0.575, -0.25, -0.005, -0.015,
    0.1 + 0.2, 0.9, 0.12, 0.29, 0.57, 0.58, 1.15, 0.045, 0.055, 0.10, 0.40, 2];
  for (let k = 0; k <= 40; k++) paraPct.push(k / 40, 0.6 - 0.05 * k, 0.5 + 0.005 * k);
  diario.pct = paraPct.map(x => [hex(x), N.pct(x)]);
  diario.coma = [1.5, 2, 0.1 + 0.2, 10.25, -3.5, 1e21, 1.5e-7, 0, 0.5, 2.25, 7, 12.5, '2.5', '1.234.567', 'sin punto', '', '3.', '.5'].map(x => [typeof x === 'string' ? { s: x } : hex(x), N.coma(x)]);
  const RECURSOS = ['municion', 'combustible', 'comida', 'agua', 'materiales', 'medicinas'], CANTIDADES = [0, 1, 2, 3, 30, 100, 1.5, 2.5, -1];
  diario.enBalas = [], diario.cuanto = [];
  for (const r of RECURSOS) for (const n of CANTIDADES) { diario.enBalas.push([r, hex(n), hex(N.enBalas(r, n))]); diario.cuanto.push([r, hex(n), N.cuanto(r, n)]); }
  diario.chelines = [0, 1, 2, 30, 50, 80, 200, 250, 1.5, -1, 1000].map(n => [hex(n), N.chelines(n)]);
  diario.balasMedia = hex(N.balasMedia());
  const SB = { rng: 46 };
  diario.gastoBalas = { semilla: SB.rng, valores: Array.from({ length: 200 }, () => N.gastoBalas(SB)), rngFinal: SB.rng };
  // decir: más líneas de las que caben en el registro (las primeras se caen; el informe las guarda todas), con y sin clase
  const S = { dia: 0, mudo: false, registro: [], informe: [] }, pasos = [];
  const CLASES = [[undefined, false], ['', true], ['malo', true], ['bueno', true], [undefined, true], ['evento', true], [null, true]];
  for (let i = 0; i < N.CONFIG.limites.registro + 7; i++) {
    const [clase, sePasa] = CLASES[i % CLASES.length], texto = `Línea ${i}: «hola» — ${i % 7} de 7 · “comillas” y \\ barra`;
    S.dia = 1 + Math.floor(i / 12);
    if (sePasa) N.decir(S, texto, clase); else N.decir(S, texto);
    pasos.push([S.dia, texto, clase === undefined ? null : clase, sePasa]);
  }
  diario.decir = { limite: N.CONFIG.limites.registro, pasos, registro: JSON.stringify(S.registro), informe: JSON.stringify(S.informe), mudo: [99, 'No se escribe', 'malo', true] };
  S.mudo = true;
  N.decir(S, diario.decir.mudo[1], diario.decir.mudo[2]);
  if (JSON.stringify(S.registro) !== diario.decir.registro || JSON.stringify(S.informe) !== diario.decir.informe) throw new Error('decir escribe con S.mudo');
}

/* --- refugiados.ts y partida.ts: partidas nuevas y escenarios paso a paso (el formato, en la cabecera) --- */
const partida = { nuevas: [], sinNadie: [], escenarios: [] };
{
  // Las funciones que no reciben el estado como primer argumento
  const SIN_ESTADO = ['tipoDe', 'presentacion', 'pasadoDe', 'cambiarMoral', 'cambiarConfianza', 'eficacia', 'puedeTrabajar', 'tieneFiebre', 'exp', 'factorTarea', 'esExclusiva',
    'tareasDe', 'describirTarea', 'notaDe', 'sanar', 'mayuscula', 'efectosEstacion'];
  // Dos «funciones» de los pasos que no son del núcleo: llaman a las funciones que cada evento de EVENTS lleva dentro
  N.condicionesDeEventos = S => N.EVENTS.map(e => e.condicion(S));
  N.eventoFn = (S, id, fn, ...args) => N.EVENTS.find(e => e.id === id)[fn](S, ...args);
  /** Un valor como va en el archivo: los números con decimales, como {f64: hex}. */
  const conHex = v => JSON.parse(JSON.stringify(v, (k, x) => (typeof x !== 'number' || Number.isSafeInteger(x) ? x : { f64: hex(x) })));
  const copia = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const elige = arr => arr[entero(0, arr.length - 1)], suerte = p => rng() < p;

  /** Una partida nueva sobre la que se van apuntando pasos. */
  function escenario(nombre, semilla, modo) {
    const nueva = modo === undefined ? [semilla] : [semilla, modo];
    const S = N.newGame(...nueva), pasos = [], cifras = {};   // cifras: las de CONFIG que cambia el escenario, como estaban
    let antes = {};
    /** El estado, clave a clave, como texto JSON; las listas, elemento a elemento («refugiados#0»…) y con su largo («refugiados#n»). */
    function foto() {
      const f = {};
      for (const k of Object.keys(S)) {
        if (!Array.isArray(S[k])) { f[k] = JSON.stringify(S[k]); continue; }
        f[k + '#n'] = String(S[k].length);
        S[k].forEach((x, i) => { f[k + '#' + i] = JSON.stringify(x); });
      }
      return f;
    }
    /** Lo que ha cambiado en la foto desde la última vez que se miró (null: esa entrada ya no está). */
    function cambios() {
      const ahora = foto(), c = {};
      for (const k of Object.keys(ahora)) if (ahora[k] !== antes[k]) c[k] = ahora[k];
      for (const k of Object.keys(antes)) if (!(k in ahora)) c[k] = null;
      antes = ahora;
      return c;
    }
    const claves = Object.keys(S), inicio = cambios();
    const todos = () => S.refugiados.concat(S.llegadas, S.muelle);
    const busca = id => todos().find(r => r.id === id) || null;
    const real = a => (a && a.ref !== undefined ? busca(a.ref) : a && a.refs ? a.refs.map(id => (id === null ? null : busca(id))) : copia(a));
    return {
      S,
      /** Llama a una función del núcleo (con el estado delante, si lo recibe) y apunta lo que devuelve y lo que cambia. */
      llamar(fn, ...args) {
        const conS = SIN_ESTADO.indexOf(fn) < 0, xs = args.map(real);
        const ret = conS ? N[fn](S, ...xs) : N[fn](...xs);
        const paso = [fn, conS, conHex(args), ret === S ? '(el estado)' : JSON.stringify(ret === undefined ? null : ret), cambios()];
        const dentro = ret && typeof ret === 'object' ? todos().find(r => r === ret) : null;
        if (dentro) paso.push(dentro.id);
        pasos.push(paso);
        return ret;
      },
      /** Pone a mano un valor en el estado. */
      poner(ruta, valor) {
        let o = S;
        for (const k of ruta.slice(0, -1)) o = o[k];
        o[ruta[ruta.length - 1]] = copia(valor);
        pasos.push(['=', ruta, conHex(valor), cambios()]);
      },
      /** S[lista].push(crearRefugiado(S, o)) */
      meter(lista, o) {
        const r = o === undefined ? N.crearRefugiado(S) : N.crearRefugiado(S, copia(o));
        S[lista].push(r);
        pasos.push(['+', lista, o === undefined ? [] : [o], JSON.stringify(r), cambios()]);
        return r;
      },
      /** Inyecta un generador que da primero esos valores y después los de mulberry32(semilla); con null, lo quita. */
      rng(valores, semilla) {
        if (valores === null) { N.usarRng(null); pasos.push(['rng', null]); return; }
        const cola = valores.slice(), g = mulberry32(semilla);
        N.usarRng(() => (cola.length ? cola.shift() : g()));
        pasos.push(['rng', valores.map(hex), semilla]);
      },
      /** Cambia una cifra de CONFIG (cerrar la deja como estaba). */
      config(ruta, valor) {
        let o = N.CONFIG;
        for (const k of ruta.slice(0, -1)) o = o[k];
        const ultima = ruta[ruta.length - 1], clave = ruta.join('.');
        if (!(clave in cifras)) cifras[clave] = [ruta, o[ultima]];
        o[ultima] = copia(valor);
        pasos.push(['config', ruta, conHex(valor)]);
      },
      /** Deja como estaban las cifras de CONFIG que se hayan cambiado. */
      restaurar() { for (const clave of Object.keys(cifras)) { this.config(...cifras[clave]); delete cifras[clave]; } },
      cerrar() {
        this.restaurar();
        N.usarRng(null);
        partida.escenarios.push({ nombre, nueva, claves, inicio, pasos, clavesFinal: Object.keys(S) });
      }
    };
  }

  // newGame: semillas en los bordes de los 32 bits (S.rng nace sin signo; la semilla 0 da rng 1) y todos los modos
  const MODOS = [undefined, 'campana', 'infinito', 'otro', null];
  [46, 0, 1, 2, 1000, 123456789, 2147483647, 2147483648, 0xffffffff, 2 ** 32, 2 ** 32 + 5, -1, -2147483648, -123456].forEach((semilla, i) => {
    for (const modo of i < 2 ? MODOS : [MODOS[i % MODOS.length]]) {
      const args = modo === undefined ? [semilla] : [semilla, modo];
      partida.nuevas.push([args, JSON.stringify(N.newGame(...args))]);
    }
  });
  // Sin nadie dentro al empezar, newGame no tira ni una vez y S.rng se queda como nace: la semilla sin signo (>>> 0), o 1
  // si es 0. (Con alguien dentro ya ha pasado por rand, que lo deja con signo: por eso arriba no se ve.)
  const adultosAlEmpezar = N.CONFIG.inicio.refugiadosAdultos;
  N.CONFIG.inicio.refugiadosAdultos = 0;
  for (const semilla of [0, 1, 46, 2147483647, 2147483648, 0xffffffff, 2 ** 32, 2 ** 32 + 5, -1, -2147483648]) partida.sinNadie.push([[semilla, 'campana'], JSON.stringify(N.newGame(semilla, 'campana'))]);
  N.CONFIG.inicio.refugiadosAdultos = adultosAlEmpezar;

  const TAREAS_Y_MAS = Object.keys(N.TAREAS).concat('nada'), EXPS = Object.keys(N.CONFIG.experiencias);
  const SOLO_ADULTO = { adulto: true, sano: true };
  const hacerNino = (E, i) => { E.poner(['refugiados', i, 'tipo'], 'nino'); E.poner(['refugiados', i, 'exp'], null); E.poner(['refugiados', i, 'tarea'], null); };

  { // 1 · Cada experiencia (y un niño) con cada tarea: las etiquetas, las notas y lo que rinde, en las cuatro estaciones
    const E = escenario('todas las experiencias con todas las tareas', 7, 'campana');
    E.meter('refugiados', SOLO_ADULTO);
    hacerNino(E, 1);
    const A = { ref: E.S.refugiados[0].id }, NI = { ref: E.S.refugiados[1].id };
    const deLaPersona = quien => { for (const f of ['tipoDe', 'presentacion', 'pasadoDe', 'notaDe', 'exp', 'tareasDe', 'eficacia', 'puedeTrabajar', 'tieneFiebre']) E.llamar(f, quien); };
    E.llamar('esExclusiva', null); E.llamar('factorTarea', A, null); E.llamar('factorTarea', NI, null);
    for (const t of TAREAS_Y_MAS) { E.llamar('esExclusiva', t); E.llamar('describirTarea', t); E.llamar('describirTarea', t, null); }
    for (const g of ['f', 'm']) {
      E.poner(['refugiados', 1, 'g'], g); deLaPersona(NI);
      for (const t of TAREAS_Y_MAS) { E.llamar('factorTarea', NI, t); E.llamar('describirTarea', t, NI); E.llamar('rendimientoTarea', NI, t); E.llamar('textoRendimiento', NI, t); }
    }
    for (const [gripe, mordido, turnos, cuarentena] of [[0, false, 0, false], [1, false, 0, true], [0, true, 0, false], [0, true, 1, true], [0, true, 2, false], [2, true, 3, false], [0, false, 1, false]]) {
      E.poner(['refugiados', 0, 'gripe'], gripe); E.poner(['refugiados', 0, 'mordido'], mordido); E.poner(['refugiados', 0, 'turnos'], turnos); E.poner(['refugiados', 0, 'cuarentena'], cuarentena);
      E.llamar('tieneFiebre', A); E.llamar('puedeTrabajar', A);
    }
    E.poner(['refugiados', 0, 'cuarentena'], false);
    // primavera, verano, otoño e invierno; con lluvia y sin ella, con banco de peces y sin él
    const DIAS = [[1, false, false], [100, true, false], [200, false, true], [300, true, true]];
    for (const x of EXPS) {
      E.poner(['refugiados', 0, 'exp'], x);
      for (const g of ['f', 'm']) { E.poner(['refugiados', 0, 'g'], g); deLaPersona(A); }
      // herido (sin tocar la moral): solo tiene tarea quien sabe curarse; al sanar vuelve a la suya
      E.llamar('herir', A, null); E.llamar('tareasDe', A); E.llamar('puedeTrabajar', A); E.llamar('herir', A, null); E.llamar('sanar', A); E.llamar('sanar', A);
      for (const t of TAREAS_Y_MAS) { E.llamar('factorTarea', A, t); E.llamar('describirTarea', t, A); }
      for (const [dia, lluvia, banco] of DIAS) {
        E.poner(['dia'], dia); E.poner(['hoy', 'lluvia'], lluvia); E.poner(['hoy', 'bancoPeces'], banco);
        for (const moral of [0, 37, 54.5, 63, 100]) {
          E.poner(['refugiados', 0, 'moral'], moral); E.llamar('eficacia', A);
          for (const t of TAREAS_Y_MAS) { E.llamar('rendimientoTarea', A, t); E.llamar('textoRendimiento', A, t); }
        }
      }
    }
    E.cerrar();
  }

  { // 2 · Los nombres: no se repite ninguno de los de dentro ni de los de la puerta; si no queda ninguno libre, vale cualquiera
    const E = escenario('nombres agotados', 46, 'infinito');
    E.poner(['llegadas'], N.NOMBRES.f.slice(1).concat(N.NOMBRES.m).map(nombre => ({ nombre })));   // en la puerta, todos menos Marta
    for (let i = 0; i < 10; i++) E.meter('muelle', { sano: true });   // los del muelle no cuentan
    E.poner(['refugiados'], []);
    for (let i = 0; i < 10; i++) E.meter('muelle', { sano: i % 2 === 0 });
    E.poner(['llegadas'], []);
    for (let i = 0; i < 45; i++) E.meter(i % 3 ? 'llegadas' : 'refugiados', { sano: true });   // hasta agotarlos de uno en uno
    E.cerrar();
  }

  { // 3 · Examinar heridas: el médico antes que el enfermero, nadie se examina a sí mismo, aciertos y errores
    const E = escenario('examinar heridas', 11, 'campana');
    for (let i = 0; i < 5; i++) E.meter('refugiados', SOLO_ADULTO);
    E.poner(['refugiados', 1, 'exp'], 'medico'); E.poner(['refugiados', 2, 'exp'], 'enfermero');
    const ids = E.S.refugiados.map(r => r.id), R = i => ({ ref: ids[i] });
    E.llamar('examinar', null); E.llamar('examinar', R(3)); E.llamar('examinar', { ref: 999 });   // nadie, sin vendaje, y alguien que no está
    for (const i of [3, 4, 5, 1, 2]) E.llamar('ponerVendaje', R(i));
    for (const id of ids.concat(0)) E.llamar('examinadorDisponible', id);
    E.llamar('examinar', R(3)); E.llamar('examinar', R(3));   // la segunda vez ya está examinada
    E.llamar('examinar', R(1)); E.llamar('examinar', R(2));   // al médico lo mira el enfermero, y al revés
    E.poner(['refugiados', 1, 'herido'], true); E.llamar('examinadorDisponible', 0); E.llamar('examinar', R(4));   // con el médico herido, el enfermero
    E.poner(['refugiados', 2, 'cuarentena'], true); E.llamar('examinadorDisponible', 0); E.llamar('examinar', R(5));   // no queda quien examine
    E.poner(['refugiados', 1, 'herido'], false);
    const enLaPuerta = E.meter('llegadas', { sano: true });
    E.llamar('ponerVendaje', { ref: enLaPuerta.id }); E.llamar('examinar', { ref: enLaPuerta.id });
    for (let i = 0; i < 60; i++) {
      const k = [0, 3, 4, 5][i % 4];
      E.poner(['refugiados', k, 'examen'], null); E.poner(['refugiados', k, 'mordido'], i % 3 === 0);
      if (i % 10 === 0) E.poner(['refugiados', 1, 'cuarentena'], i % 20 === 0);   // a ratos examina el enfermero
      if (i === 30) E.poner(['refugiados', 2, 'cuarentena'], false);
      E.llamar('examinar', R(k));
    }
    E.cerrar();
  }

  { // 4 · Echar: a un adulto, a un mordido (se supiera o no) y a un niño; con gente dentro o siendo el último; con el barco fondeado
    const E = escenario('echar', 23, 'infinito'), S = E.S;
    const decision = { estado: 'embarca', pedido: false };
    let n = 0;
    for (const quedaGente of [true, false]) for (const caso of ['adulto', 'confirmado', 'mordido', 'nino']) for (const g of ['f', 'm']) {
      E.poner(['refugiados'], []);
      const r = E.meter('refugiados', SOLO_ADULTO);
      if (quedaGente) { E.meter('refugiados', SOLO_ADULTO); E.meter('refugiados'); }
      E.poner(['refugiados', 0, 'g'], g);
      if (caso === 'nino') hacerNino(E, 0);
      if (caso === 'confirmado' || caso === 'mordido') E.poner(['refugiados', 0, 'mordido'], true);
      if (caso === 'confirmado') E.poner(['refugiados', 0, 'confirmado'], 'mordedura');
      // El barco: sin fondear, fondeado sin decisiones todavía, y con las de todos (la del que se va se borra)
      E.poner(['barco'], n % 3 === 0 ? null : n % 3 === 1 ? { paso: 2 } : { paso: 1, cobro: 0, pasaje: 0, rep: 0, embarcados: 0, descubiertos: 0,
        decisiones: Object.fromEntries(S.refugiados.map(x => [x.id, decision]).concat([[r.id + 40, decision], [3, decision]])) });
      n++;
      E.llamar('echar', r.id); E.llamar('echar', r.id);   // la segunda vez ya no está
    }
    E.llamar('echar', 0); E.llamar('echar', null); E.llamar('echar', 'uno');
    const ultimo = E.meter('refugiados', SOLO_ADULTO);
    E.poner(['fin'], { causa: 'hambre', dias: 3, adultos: 0, ninos: 0, puntos: 3 });
    E.llamar('echar', ultimo.id);   // con la partida acabada no se echa a nadie
    E.cerrar();
  }

  { // 5 · Puntuación, resumen, reputación y final
    const E = escenario('puntuación, resumen y final', 5, 'campana');
    const resumenes = () => { E.llamar('puntuacion'); E.llamar('resumenPartida'); E.llamar('resumenPartida', '2026-12-04'); E.llamar('resumenPartida', ''); E.llamar('resumenPartida', null); };
    resumenes();
    E.poner(['noches'], 12); E.poner(['stats', 'adultosEmbarcados'], 3); E.poner(['stats', 'ninosEmbarcados'], 2); E.poner(['stats', 'ganado'], 730); E.poner(['capitulo'], 2);
    const nota = (dia, luz) => ({ dia, luz, demanda: 1 + dia % 4, horda: 2.5 * dia, defensa: 6, dano: 0, dinero: 100 + 30 * dia });
    for (const luces of [[null], [0], [2, null, 1, 2], [1, 2], [4, 3, 3], [null, null], [1, 1, 2, 1, 1, 1, 1], [3, 0, 0], [2, 4, 4, 1, 0, 3, 2, 2, 1, null, 4]]) {
      E.poner(['diario'], luces.map((luz, i) => nota(i + 1, luz)));
      resumenes();
    }
    for (const d of [5, -3.5, 1000, -40, -59.5, -0.5, -1000, 5, 0]) E.llamar('cambiarRep', d);   // con 0 o menos, despedido, y ya no se quita
    E.poner(['despedido'], false); E.poner(['reputacion'], 0.25); E.llamar('cambiarRep', -0.25);
    E.llamar('terminar', 'despido'); resumenes();
    E.poner(['noches'], 40); E.llamar('terminar', 'torre'); resumenes();
    E.cerrar();
  }

  // 6 · Partidas revueltas: de todo, en cualquier orden y con los datos que salgan
  const OPCIONES = [undefined, undefined, {}, { adulto: true }, { sano: true }, SOLO_ADULTO, { adulto: false, sano: false }];
  const CANTIDADES = [-1000, -30, -10, -5, -2.5, -0.5, 0, 0.4, 3, 5, 15, 40, 1000];
  const CAUSAS = ['una mala noche', 'el viento no para', 'ha llegado carta', 'se acabó el café'];
  for (let i = 0; i < 36; i++) {
    const E = escenario(`partida revuelta ${i + 1}`, entero(1, 4000000000), i % 2 ? 'campana' : 'infinito'), S = E.S;
    const idDentro = () => (S.refugiados.length && !suerte(0.1) ? elige(S.refugiados).id : elige([0, 999, -1]));
    if (i % 3 === 0) {   // con quien sepa de heridas
      E.meter('refugiados', SOLO_ADULTO); E.meter('refugiados', SOLO_ADULTO);
      E.poner(['refugiados', 1, 'exp'], 'medico'); E.poner(['refugiados', 2, 'exp'], 'enfermero');
    }
    for (let n = 0; n < 80; n++) {
      const listas = ['refugiados', 'refugiados', 'refugiados', 'llegadas', 'muelle'].filter(l => S[l].length);
      const lista = listas.length ? elige(listas) : null, indice = lista ? entero(0, S[lista].length - 1) : 0;
      const r = lista ? S[lista][indice] : null, R = r ? { ref: r.id } : null;
      let x = entero(0, 31);
      if (!r && x >= 6 && x <= 18) x = 0;   // sin nadie, lo que pide a alguien es acoger
      switch (x) {
        case 0: case 1: case 2:
          if (S.refugiados.length < 8) E.meter('refugiados', elige(OPCIONES)); else E.llamar('echar', idDentro());
          break;
        case 3: { const l = elige(['llegadas', 'muelle']); if (S[l].length < 3) E.meter(l, elige(OPCIONES)); else E.llamar('personas'); break; }
        case 4: {
          const [ruta, valor] = elige([[['hoy', 'lluvia'], suerte(0.5)], [['hoy', 'bancoPeces'], suerte(0.5)], [['dia'], entero(0, 760)], [['medicinas'], entero(0, 2)],
            [['guardia'], suerte(0.5)], [['mudo'], suerte(0.2)], [['noches'], entero(0, 400)], [['stats', 'adultosEmbarcados'], entero(0, 9)], [['stats', 'ninosEmbarcados'], entero(0, 9)],
            [['diario'], Array.from({ length: entero(0, 5) }, (_, d) => ({ dia: d + 1, luz: suerte(0.2) ? null : entero(0, 4) }))]]);
          E.poner(ruta, valor);
          break;
        }
        case 5: {
          const decisiones = Object.fromEntries(S.refugiados.concat(S.muelle).filter(() => suerte(0.7)).map(p => [p.id, { estado: suerte(0.5) ? 'embarca' : 'queda', pedido: suerte(0.3) }]));
          E.poner(['barco'], elige([null, { paso: 2 }, { paso: 1, cobro: 0, pasaje: 0, rep: 0, embarcados: 0, descubiertos: 0, decisiones }]));
          break;
        }
        case 6: case 7: case 8: {
          const campo = elige(['gripe', 'mordido', 'turnos', 'cuarentena', 'herido', 'moral', 'confianza', 'vendaje', 'examen', 'tarea', 'exp', 'confirmado', 'g']);
          const valor = {
            gripe: () => entero(0, 2), mordido: () => suerte(0.5), turnos: () => entero(0, 3), cuarentena: () => suerte(0.5), herido: () => suerte(0.5),
            moral: () => elige([0, 100, 19.5, entero(0, 100), entero(0, 99) + 0.5]), confianza: () => entero(0, 100), vendaje: () => suerte(0.5),
            examen: () => elige([null, 'limpio', 'mordedura']), tarea: () => (r.tipo === 'nino' ? null : elige(N.tareasDe(r).concat('defender'))),
            exp: () => (r.tipo === 'nino' ? null : elige(EXPS)), confirmado: () => elige([null, 'mordedura', 'limpio']), g: () => elige(['f', 'm'])
          }[campo]();
          E.poner([lista, indice, campo], valor);
          break;
        }
        case 9: for (const f of ['tipoDe', 'presentacion', 'pasadoDe', 'notaDe', 'exp', 'tareasDe', 'eficacia', 'puedeTrabajar', 'tieneFiebre']) E.llamar(f, R); break;
        case 10: {
          const t = elige(TAREAS_Y_MAS);
          E.llamar('factorTarea', R, suerte(0.1) ? null : t); E.llamar('describirTarea', t, R); E.llamar('rendimientoTarea', R, t); E.llamar('textoRendimiento', R, t);
          break;
        }
        case 11: E.llamar('cambiarMoral', R, elige(CANTIDADES)); break;
        case 12: E.llamar('cambiarConfianza', R, elige(CANTIDADES)); break;
        case 13: E.llamar('ponerVendaje', R); break;
        case 14: case 15: E.llamar('herir', R, ...elige([[], [], [null], ['tropezó en la escalera'], ['']])); break;
        case 16: E.llamar('sanar', R); break;
        case 17: E.llamar('morder', R); break;
        case 18: E.llamar('examinar', suerte(0.1) ? null : R); break;
        case 19: E.llamar('porId', idDentro()); break;
        case 20: if (S.refugiados.length > 2 || suerte(0.3)) E.llamar('echar', idDentro()); else E.llamar('camasLibres'); break;
        case 21: { const p = E.llamar('porId', idDentro()); E.llamar('asignarTarea', p ? p.id : 0, p && suerte(0.6) ? elige(N.tareasDe(p).concat('descansar')) : elige(TAREAS_Y_MAS)); break; }
        case 22: E.llamar('ponerCuarentena', idDentro(), suerte(0.5)); break;
        case 23: E.llamar('curarConMedicina', idDentro()); break;
        case 24: if (suerte(0.3)) E.llamar('quitar', suerte(0.2) ? null : R); else E.llamar('examinadorDisponible', idDentro()); break;
        case 25: E.llamar('examinadorDisponible', idDentro()); break;
        case 26: case 27: {
          let refs = S.refugiados.filter(() => suerte(0.6)).map(p => p.id);
          if (suerte(0.25)) refs = S.refugiados.map(p => p.id);                       // todos los de dentro
          if (suerte(0.3)) refs.splice(entero(0, refs.length), 0, suerte(0.5) ? null : 999);   // un hueco, o alguien que no está
          if (suerte(0.2)) refs.push(...S.llegadas.map(p => p.id));
          E.llamar('moralGrupo', { refs }, elige(CANTIDADES), elige(CAUSAS), ...elige([[], [], [''], ['los demás'], ['los de la cocina'], [null]]));
          break;
        }
        case 28: E.llamar('moralTodos', elige(CANTIDADES), elige(CAUSAS), ...elige([[], [null], [R || null], [{ ref: 999 }]])); break;
        case 29: E.llamar('elegirExperiencia'); E.llamar('camasLibres'); E.llamar('personas'); break;
        case 30: E.llamar('puntuacion'); E.llamar('resumenPartida', ...elige([[], ['2026-12-04'], ['']])); break;
        default: E.llamar('cambiarRep', elige([-30, -7.5, -5, 3, 6, 0, 200]));
      }
    }
    if (suerte(0.5)) {
      E.llamar('terminar', elige(['despido', 'hambre', 'sed', 'torre', 'contrato']));
      E.llamar('echar', idDentro()); E.llamar('puntuacion'); E.llamar('resumenPartida', 'fin');
    }
    E.cerrar();
  }

  /* ---------- dia.ts y eventos.ts, con lo que usan de noche.ts (revisarTareas) y de barco.ts (llegaBarco) ----------
     El comparador no pasa todavía del primer día (para en la primera función de la noche o del barco), y hay ramas que
     una partida corriente casi nunca pisa: aquí se llega a todas. Al final se comprueba que ha salido cada frase. */
  const primeroDelDia = partida.escenarios.length;
  // Una persona escrita a mano, con las claves de crearRefugiado en su orden: así un solo paso pone a todos los de dentro
  let idFicha = 100;
  const ficha = (nombre, campos) => Object.assign({ id: idFicha++, nombre, g: 'f', tipo: 'adulto', exp: 'ninguna', moral: 50, confianza: 30, tarea: 'defender',
    herido: false, diasHerido: 0, vendaje: false, diasVendaje: 0, excusa: '', zona: '', mordido: false, turnos: 0, gripe: 0,
    cuarentena: false, examen: null, examenDe: '', examenAcierto: 0, confirmado: null, secreto: 'Dice que el mar le debe una.', secretoVisto: false, naufrago: false }, campos);
  const hombre = (nombre, campos) => ficha(nombre, Object.assign({ g: 'm' }, campos));
  const nino = (nombre, campos) => ficha(nombre, Object.assign({ tipo: 'nino', exp: null, tarea: null }, campos));
  const M0 = { mordido: true, turnos: 0 };   // quien se transforma esta noche
  const VENDADO = { vendaje: true, diasVendaje: 4, excusa: 'un anzuelo', zona: 'la mano' };
  const RECURSOS = Object.keys(N.CONFIG.barco.precios);
  let semillaRng = 5000;   // cada generador inyectado, con su semilla

  { // 7 · La fecha con la que empieza el parte y lo que cambia cada estación
    const E = escenario('día · la fecha y las estaciones', 3, 'infinito');
    for (const t of ['otoño', 'x', '', 'ñandú', 'Ya', 'élite', '1 de 7']) E.llamar('mayuscula', t);
    for (const e of Object.keys(N.CONFIG.estaciones)) E.llamar('efectosEstacion', e);
    // Con las cifras de hoy no salen las frases de una sola cosa ni de dos: se cambian las del verano
    for (const [agua, pesca, bayas] of [[1, 1, 1], [1, 1, 0.5], [1, 0.8, 1], [0.5, 1, 1], [1, 1, 0], [1, 1, -1], [0.5, 0.8, 1], [0.5, 1, 0], [1, 1.25, 2], [1.5, 2, 3], [0.5, 0.8, 0]]) {
      E.config(['estaciones', 'verano', 'agua'], agua); E.config(['estaciones', 'verano', 'pesca'], pesca); E.config(['estaciones', 'verano', 'bayas'], bayas);
      E.llamar('efectosEstacion', 'verano');
    }
    E.restaurar();
    // El año: el primer día, uno cualquiera, el último de cada estación y el primero de la siguiente, el 365 y el año 2
    for (const dia of [1, 2, 3, 7, 8, 91, 92, 93, 182, 183, 273, 274, 364, 365, 366, 367, 372, 457, 730, 731]) { E.poner(['dia'], dia); E.llamar('decirFecha'); }
    E.cerrar();
  }

  { // 8 · Amanecer
    const E = escenario('día · amanecer', 12, 'campana'), S = E.S;
    E.llamar('morning'); E.llamar('morning');   // morning no mira la fase: otro día
    E.poner(['evento'], { id: 'banco' }); E.poner(['llegadas'], [ficha('Paz')]); E.poner(['informe'], [{ d: 2, t: 'De ayer', c: '' }]);
    E.poner(['hoy'], { lluvia: true, niebla: true, bancoPeces: true, hordaExtra: 5, radio: true, cocina: true, guardiaSinCenar: true });
    E.llamar('morning');                        // lo de ayer se borra
    for (const muelle of [[], [ficha('Olga')], [ficha('Olga'), hombre('Hugo')], [ficha('Olga'), hombre('Hugo'), ficha('Inés')]]) {   // el día del barco
      E.poner(['dia'], S.barcoDia - 1); E.poner(['muelle'], muelle); E.llamar('morning'); E.llamar('esDiaDeBarco');
    }
    E.poner(['muelle'], []);
    E.poner(['dia'], S.barcoDia + 3); E.llamar('morning'); E.llamar('esDiaDeBarco');   // con el barco retrasado (pasado su día), también
    E.poner(['barcoDia'], 98); E.llamar('esDiaDeBarco');
    E.poner(['dia'], 91); E.llamar('morning');     // empieza el verano
    E.poner(['dia'], 364); E.llamar('morning');    // el último día del año
    E.llamar('morning');                           // y el primero del siguiente (morning no acaba la campaña: eso es de la noche)
    E.poner(['despedido'], true); E.llamar('morning');   // la carta de despido
    E.llamar('morning');                                  // con la partida acabada ya no amanece
    E.cerrar();
  }

  { // 9 · El naufragio tras una noche a oscuras
    const E = escenario('día · naufragio', 21, 'infinito');
    E.llamar('naufragio');   // sin noche a oscuras no hay nada
    // Las tiradas: ¿hay restos?, cuántos materiales, qué frase y ¿hay superviviente? (y, si lo hay, las de crearRefugiado)
    for (const [frase, superviviente] of [[0, 0.9], [1, 0.9], [2, 0.9], [0, 0.1], [1, 0.2], [2, 0.49], [1, 0.5]]) for (const materiales of [0.1, 0.9]) {
      E.poner(['apagadaAnoche'], true); E.rng([0.1, materiales, (frase + 0.5) / 3, superviviente], semillaRng++); E.llamar('naufragio');
    }
    for (const x of [0.3, 0.25, 0.2499]) { E.poner(['apagadaAnoche'], true); E.rng([x, 0.5, 0.5, 0.9], semillaRng++); E.llamar('naufragio'); }   // justo en el borde de la probabilidad
    E.rng(null);
    E.poner(['llegadas'], []);
    for (let i = 0; i < 30; i++) { E.poner(['apagadaAnoche'], true); E.llamar('naufragio'); }   // con el azar de la partida: la reputación baja hasta el despido
    E.cerrar();
  }

  { // 10 · Cómo se acaba con un transformado: tú, uno que estaba despierto o entre varios
    const E = escenario('día · el final de un transformado', 31, 'campana');
    const noPueden = [nino('Mar'), ficha('Sol', { cuarentena: true }), hombre('Teo', { herido: true }), ficha('Eva', M0)];
    const pueden = [ficha('Ana'), hombre('Íñigo'), ficha('Noa', { mordido: true, turnos: 2 }), hombre('Leo'), ficha('Irene')];
    for (const cuantos of [0, 1, 2, 3, 5]) for (const z of [{ nombre: 'Zoe', g: 'f' }, { nombre: 'Blas', g: 'm' }]) {
      E.poner(['refugiados'], noPueden.slice(0, 2).concat(pueden.slice(0, cuantos), noPueden.slice(2)));
      const victima = cuantos > 1 && z.g === 'f' ? { ref: pueden[0].id } : null;   // la víctima no cuenta entre los que pueden
      for (const modo of [0.1, 0.5, 0.9]) for (const quien of [0.2, 0.7]) for (const frase of [0.3, 0.8]) {
        E.rng([modo, quien, frase], semillaRng++); E.llamar('cierreTransformado', z, victima);
      }
    }
    E.rng(null);
    E.cerrar();
  }

  { // 11 · El parte de la mañana, caso a caso
    const E = escenario('día · el parte de la mañana', 41, 'infinito'), S = E.S;
    const parte = (refugiados, muelle, cola) => {
      E.poner(['refugiados'], refugiados); E.poner(['muelle'], muelle || []);
      if (cola) E.rng(cola, semillaRng++);
      E.llamar('parteDeLaManana');
      if (cola) E.rng(null);
    };
    // 0 · En el muelle, esperando un barco retrasado
    parte([ficha('Ana')], [ficha('Olga', M0)]);
    parte([ficha('Ana')], [ficha('Olga', M0), hombre('Hugo'), ficha('Inés', { mordido: true, turnos: -1 }), hombre('Blas', { mordido: true, turnos: 1 })]);
    // 1 · Dentro: en cuarentena; a solas (se sabía, llevaba vendaje o tenía fiebre); con alguien al lado, que muere o queda mordido
    parte([ficha('Ana'), hombre('Zoilo', Object.assign({ cuarentena: true }, M0)), nino('Mar')]);
    parte([hombre('Zoilo', Object.assign({ confirmado: 'mordedura' }, M0))], [], [0.5, 0.1]);
    parte([ficha('Zoe', Object.assign({ vendaje: true, diasVendaje: 2 }, M0)), ficha('Sol', { cuarentena: true })], [], [0.5, 0.9]);
    parte([ficha('Zoe', M0), hombre('Zoilo', M0)], [], [0.5, 0.1, 0.5, 0.9]);   // dos a la vez y nadie más: cada uno, a solas
    for (const [muere, g] of [[0.1, 'f'], [0.9, 'f'], [0.1, 'm'], [0.9, 'm'], [0.49, 'f'], [0.5, 'm']]) for (const v of [0.1, 0.6]) {
      parte([ficha('Ana'), hombre('Íñigo'), ficha('Zoe', Object.assign({ g, vendaje: v > 0.5, confirmado: muere === 0.49 ? 'mordedura' : null }, M0)), nino('Mar'), hombre('Leo', { herido: true })], [], [v, muere]);
    }
    parte([ficha('Noa', { mordido: true, turnos: 3, vendaje: true }), ficha('Zoe', M0)], [], [0.1, 0.9]);   // muerden a una mordida: le quedan menos noches, no más
    parte([ficha('Noa', { mordido: true, turnos: 1 }), hombre('Zoilo', M0), hombre('Leo')], [], [0.1, 0.9]);
    // 2 · Heridos sin curar: al cuarto día mueren
    parte([ficha('Ana', { herido: true }), hombre('Leo', { herido: true, diasHerido: 2 }), ficha('Paz', { herido: true, diasHerido: 3 }), nino('Mar', { herido: true, diasHerido: 3 }),
      hombre('Teo', { herido: true, diasHerido: 7, cuarentena: true })]);
    // 3 · Marchas: con la moral por los suelos, la mitad de las veces; a veces, llevándose algo
    const tristes = () => [ficha('Ana', { moral: 19 }), hombre('Leo', { moral: 19.5 }), ficha('Paz', { moral: 20 }), nino('Mar', { moral: 0 }), hombre('Teo', { moral: 0, herido: true }),
      ficha('Sol', { moral: 0, cuarentena: true }), hombre('Blas', { moral: 0 })];
    parte(tristes(), [], [0.1, 0.9, 0.6, 0.1, 0.9]);     // se van Ana y Blas con las manos vacías; Leo se lo piensa y se queda
    parte(tristes(), [], [0.49, 0.3, 0.5, 0.499, 0.31]);   // en el borde de las dos probabilidades
    /** Quien se va se lleva algo de ese recurso (la tirada dice cuánto). */
    const robo = (recurso, tirada) => {
      const hay = RECURSOS.filter(k => S[k] > 0);
      if (hay.indexOf(recurso) < 0) throw new Error(`esperados-js: no queda ${recurso} que robar`);
      parte([hombre('Blas', { moral: 5 }), ficha('Ana')], [], [0.1, 0.1, (hay.indexOf(recurso) + 0.5) / hay.length, tirada]);
    };
    RECURSOS.forEach((k, i) => robo(k, [0.1, 0.5, 0.9][i % 3]));   // de medicinas solo hay una: «Falta 1»
    E.poner(['municion'], 1); robo('municion', 0.5);               // «Falta 1 cartucho»
    E.poner(['comida'], 2.5); robo('comida', 0.9); E.poner(['agua'], 1); robo('agua', 0.1);
    for (const k of RECURSOS) E.poner([k], 0);
    parte([hombre('Blas', { moral: 5 }), ficha('Ana', { moral: 3 })], [], [0.1, 0.2]);   // con la despensa vacía no hay qué llevarse (ni se tira)
    for (const k of RECURSOS) E.poner([k], N.CONFIG.inicio[k]);
    // 4 · Gripes que pasan y vendajes que cierran
    parte([ficha('Ana', { gripe: 1 }), hombre('Leo', { gripe: 2 }), ficha('Paz', { gripe: 1, mordido: true, turnos: 1 }), ficha('Noa', { gripe: 1, mordido: true, turnos: 2 }),
      hombre('Teo', { vendaje: true, diasVendaje: 1 }), ficha('Sol', { vendaje: true, diasVendaje: 4 })]);
    parte([hombre('Blas', { vendaje: true, diasVendaje: 1, mordido: true, turnos: 2 }), ficha('Eva', { vendaje: true, diasVendaje: 0, gripe: 1, examen: 'mordedura' })]);
    // Y de todo a la vez, con lo que salga y el azar de la partida
    for (let i = 0; i < 80; i++) {
      const alguien = (j, enElMuelle) => {
        const g = elige(['f', 'm']), mordido = suerte(enElMuelle ? 0.5 : 0.35), vendaje = suerte(0.3);
        return (suerte(0.15) ? nino : ficha)(N.NOMBRES[g][j], { g, moral: elige([5, 15, 19, 20, 45, 80]), herido: suerte(0.2), diasHerido: entero(0, 4), mordido, turnos: mordido ? entero(0, 2) : 0,
          gripe: suerte(0.25) ? entero(1, 2) : 0, cuarentena: suerte(0.15), vendaje, diasVendaje: vendaje ? entero(1, 4) : 0, confirmado: elige([null, null, 'mordedura', 'limpio']) });
      };
      if (suerte(0.2)) E.poner([elige(RECURSOS)], elige([0, 0, 1, 2.5, 12]));
      parte(Array.from({ length: entero(0, 6) }, (_, j) => alguien(j, false)), Array.from({ length: entero(0, 2) }, (_, j) => alguien(10 + j, true)));
    }
    E.cerrar();
  }

  { // 12 · Las llegadas: cuántos llegan, acoger, rechazar y hacer sitio
    const E = escenario('día · llegadas', 51, 'campana'), S = E.S;
    for (const c of [1, 2, 5, 9, 10, 11, 12, 30, 53]) { E.poner(['capitulo'], c); E.llamar('probLlegadas'); }
    for (const [capitulo, tiradas] of [[1, [0, 0.1499, 0.15, 0.5, 0.7499, 0.75, 0.99]], [12, [0, 0.03, 0.04, 0.18, 0.19, 0.99]]]) for (const x of tiradas) {
      E.poner(['capitulo'], capitulo); E.poner(['llegadas'], []); E.rng([x], semillaRng++); E.llamar('generarLlegadas');
    }
    E.rng(null);
    E.poner(['capitulo'], 1);
    const dentro = k => [ficha('Ana'), hombre('Leo'), ficha('Paz'), hombre('Teo'), ficha('Sol'), hombre('Blas')].slice(0, k);
    const quienes = () => [ficha('Rosa'), hombre('Hugo', VENDADO), nino('Mar'), nino('Pau', { g: 'm' }), ficha('Inés', VENDADO), hombre('Elías')];
    const puerta = (k, dia) => {
      E.poner(['dia'], dia); E.poner(['refugiados'], dentro(k)); E.poner(['llegadas'], quienes()); E.poner(['muelle'], []);
      E.poner(['evento'], null); E.poner(['barco'], null); E.poner(['fase'], 'llegadas');
    };
    // Fuera de fase y sin nadie en la puerta
    E.poner(['llegadas'], quienes()); E.llamar('resolverLlegada', true); E.llamar('hacerSitio', S.refugiados[0].id); E.llamar('continuarParte'); E.llamar('siguienteLlegada');
    E.poner(['llegadas'], []); E.llamar('resolverLlegada', true); E.llamar('resolverLlegada', false); E.llamar('hacerSitio', S.refugiados[0].id);
    // Acoger y rechazar: con sitio, sin nadie dentro, con el faro lleno y el día del barco (ese día esperan en el muelle)
    for (const [k, diaDeBarco] of [[0, false], [3, false], [6, false], [0, true], [6, true]]) for (const acoger of [true, false]) {
      puerta(k, diaDeBarco ? S.barcoDia : 1);
      for (let i = 0; i < 7 && S.fase === 'llegadas'; i++) {
        E.llamar('penaRechazo', { ref: S.llegadas[0].id }); E.llamar('camasLibres');
        E.llamar('resolverLlegada', i % 3 === 2 ? !acoger : acoger);
      }
    }
    puerta(2, 1);
    for (const acoger of [1, 0, 'sí', null, '', 2.5]) E.llamar('resolverLlegada', acoger);   // lo que no es true ni false
    // Tras el último de la puerta viene el evento (o el día, o el barco)
    for (const dia of [1, S.barcoDia]) { puerta(1, dia); E.poner(['llegadas'], [ficha('Rosa')]); E.rng([0.9], semillaRng++); E.llamar('resolverLlegada', true); E.rng(null); }
    puerta(1, 1); E.poner(['fase'], 'parte'); E.llamar('continuarParte');
    puerta(1, 1); E.poner(['fase'], 'parte'); E.poner(['llegadas'], []); E.llamar('continuarParte');
    // Hacer sitio: sin camas, echar a uno para que entre quien espera
    puerta(6, 1);
    E.llamar('hacerSitio', 999); E.llamar('hacerSitio', null); E.llamar('hacerSitio', S.llegadas[0].id);   // nadie de dentro con ese id
    E.llamar('hacerSitio', S.refugiados[2].id); E.llamar('hacerSitio', S.refugiados[0].id); E.llamar('hacerSitio', S.refugiados[5].id);
    E.poner(['refugiados'], dentro(5)); E.llamar('hacerSitio', S.refugiados[0].id);   // con una cama libre no se echa a nadie
    E.poner(['refugiados'], dentro(6)); E.poner(['dia'], S.barcoDia); E.llamar('hacerSitio', S.refugiados[0].id);   // ni el día del barco
    E.poner(['dia'], 1); E.poner(['fase'], 'dia'); E.llamar('hacerSitio', S.refugiados[0].id);
    E.poner(['fase'], 'llegadas'); E.poner(['llegadas'], []); E.llamar('hacerSitio', S.refugiados[0].id);
    E.cerrar();
  }

  { // 13 · El día del guardián: empezar el día, la luz y las acciones
    const E = escenario('día · el día del guardián', 61, 'infinito'), S = E.S;
    // empezarDia: las acciones (una menos con el tobillo abierto) y la luz que la lámpara o el carbón ya no dan
    for (const [herido, luz, lampara, combustible] of [[0, 2, 100, 20], [2, 4, 40, 20], [1, 4, 100, 1], [0, 3, 0, 20], [0, 4, 100, 0], [3, 0, 100, 20]]) {
      E.poner(['guardian', 'heridoDias'], herido); E.poner(['luz'], luz); E.poner(['lampara'], lampara); E.poner(['combustible'], combustible);
      E.llamar('empezarDia');
    }
    E.poner(['guardian', 'heridoDias'], 0);
    for (const lampara of [-5, 0, 1, 49.5, 50, 100]) for (const combustible of [0, 0.5, 1, 2.5, 3, 4, 20]) {
      E.poner(['lampara'], lampara); E.poner(['combustible'], combustible); E.llamar('nivelMaximo');
      E.llamar('fijarLuz', elige([-1, 0, 1, 2, 3, 4, 5, 9, 2.5, 3.49, 0.5, -0.4, 1.5]));
    }
    E.poner(['lampara'], 100); E.poner(['combustible'], 20);
    for (const nivel of [-3, -0.5, -0.4, 0, 0.49, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.4, 4.5, 7]) E.llamar('fijarLuz', nivel);
    for (const n of [0, 1, 2, 3, 7]) { E.poner(['apagadasCapitulo'], n); E.llamar('costeApagada'); }
    E.poner(['apagadasCapitulo'], 0);

    E.poner(['refugiados'], [ficha('Ana')]);
    const ACCIONES = [['accionReparar', 'vallas'], ['accionLampara'], ['accionPescar'], ['accionAgua'], ['accionRebuscar'], ['accionHablar', S.refugiados[0].id]];
    // No se puede actuar fuera de la fase de día, sin acciones o con la partida acabada
    E.poner(['vallas'], 50); E.poner(['lampara'], 50);
    for (const [fase, acciones, fin] of [['parte', 3, null], ['dia', 0, null], ['dia', 3, { causa: 'hambre', dias: 3, adultos: 0, ninos: 0, puntos: 3 }], ['noche', 3, null], ['dia', 1, null]]) {
      E.poner(['fase'], fase); E.poner(['acciones'], acciones); E.poner(['fin'], fin);
      E.llamar('puedeActuar');
      for (const a of ACCIONES) E.llamar(...a);   // en el último caso solo queda una acción: la gasta la primera
    }
    const dia = () => { E.poner(['fase'], 'dia'); E.poner(['acciones'], 99); };
    dia();
    for (const e of ['vallas', 'puertas', 'torre']) for (const v of [0, 50, 84.5, 85, 90, 99, 100, 120]) { E.poner([e], v); E.poner(['materiales'], 5); E.llamar('accionReparar', e); }
    for (const e of ['tejado', '', null, 0, 'Vallas', 'lampara', 'dinero']) E.llamar('accionReparar', e);   // lo que no es una estructura
    E.poner(['vallas'], 10);
    for (const m of [0, 1, 1.5, 2, 3]) { E.poner(['materiales'], m); E.llamar('accionReparar', 'vallas'); }
    for (const l of [0, 85, 90, 95, 99.5, 100, 130]) for (const m of [0, 1, 4]) { E.poner(['lampara'], l); E.poner(['materiales'], m); E.llamar('accionLampara'); }
    // Pescar y recoger agua: en cada estación, con lluvia y sin ella, con banco de peces y sin él
    for (const d of [1, 100, 200, 300]) for (const lluvia of [false, true]) for (const banco of [false, true]) {
      E.poner(['dia'], d); E.poner(['hoy', 'lluvia'], lluvia); E.poner(['hoy', 'bancoPeces'], banco);
      for (const que of ['pescar', 'agua']) { E.llamar('rendimientoAccion', que); E.llamar('rendimientoEstacion', que); }
      E.llamar('accionPescar'); E.llamar('accionAgua'); E.llamar('accionPescar'); E.llamar('accionAgua');
    }
    E.rng([], semillaRng++); E.poner(['dia'], 100); for (let i = 0; i < 12; i++) E.llamar(i % 2 ? 'accionPescar' : 'accionAgua'); E.rng(null);   // con un generador inyectado
    // Una cuenta que casi sale entera (por los decimales) cuenta como entera, y no se tira del azar
    for (const pesca of [0.33333333333, 0.3333333, 1 / 3, 0.6666666667, 1.0000000001, 0.999]) { E.config(['estaciones', 'verano', 'pesca'], pesca); E.llamar('rendimientoAccion', 'pescar'); E.llamar('accionPescar'); }
    E.restaurar();
    E.poner(['dia'], 1); E.poner(['hoy', 'lluvia'], false); E.poner(['hoy', 'bancoPeces'], false);
    // Rebuscar: qué trae, cuánto y si vuelve con el tobillo abierto
    for (let i = 0; i < 3; i++) for (const herida of [0.1, 0.19, 0.2, 0.9]) { E.rng([(i + 0.5) / 3, herida / 1.1, herida], semillaRng++); E.llamar('accionRebuscar'); }
    E.rng(null);
    for (let i = 0; i < 30; i++) E.llamar('accionRebuscar');
    // Hablar: el secreto del vendaje, el secreto de cada uno y la charla de cualquier día
    const charla = (r, cola) => {
      E.poner(['refugiados'], [ficha('Ana'), r]); dia();
      E.rng(cola, semillaRng++); E.llamar('accionHablar', r.id); E.rng(null);
    };
    for (const secreto of [0.1, 0.9]) for (const frase of [0.1, 0.5, 0.9]) {
      charla(hombre('Leo', Object.assign({ mordido: true, turnos: 2 }, VENDADO)), [secreto, frase]);
      charla(ficha('Paz', VENDADO), [secreto, frase]);
      charla(ficha('Eva', Object.assign({ confirmado: 'limpio' }, VENDADO)), [secreto, frase]);   // lo del vendaje ya se sabe: cuenta su secreto
      charla(hombre('Teo', { secretoVisto: true }), [secreto, frase]);                           // ya lo contó: la charla de cualquier día
      charla(ficha('Sol', { cuarentena: true }), [secreto, frase]);
      charla(hombre('Blas', { cuarentena: true, secretoVisto: true, tipo: 'nino', exp: null, tarea: null }), [secreto, frase]);
      charla(nino('Mar', { secreto: 'Guarda una canica azul.' }), [secreto, frase]);
      charla(nino('Pau', { g: 'm', secretoVisto: true, moral: 95, confianza: 95 }), [secreto, frase]);
    }
    charla(ficha('Paz', VENDADO), [0.29, 0.5]); charla(ficha('Paz', VENDADO), [0.3, 0.5]);   // el borde de la probabilidad
    dia();
    for (const id of [999, 0, null, 'Ana']) E.llamar('accionHablar', id);
    for (let i = 0; i < 12; i++) E.llamar('accionHablar', S.refugiados[i % 2].id);   // con el azar de la partida, hasta el tope de moral y de confianza
    // Curarse el tobillo: con una medicina, de día (no gasta acción)
    for (const [fase, herido, medicinas, acciones] of [['dia', 2, 1, 0], ['dia', 0, 1, 3], ['dia', 2, 0, 3], ['dia', 1, 0.5, 3], ['parte', 2, 1, 3], ['dia', 1, 3, 3], ['dia', 1, 2, 3]]) {
      E.poner(['fase'], fase); E.poner(['guardian', 'heridoDias'], herido); E.poner(['medicinas'], medicinas); E.poner(['acciones'], acciones);
      E.llamar('accionCurarGuardian');
    }
    E.cerrar();
  }

  { // 14 · Los eventos, uno a uno, con cada una de sus opciones
    const E = escenario('día · los eventos', 71, 'campana'), S = E.S;
    for (const c of [1, 2, 8, 9, 10, 30, 53]) { E.poner(['capitulo'], c); E.llamar('probEventoHostil'); }
    E.poner(['capitulo'], 1);
    E.llamar('adultosDentro'); E.llamar('candidatosFiebre');
    E.poner(['refugiados'], [ficha('Ana'), nino('Mar'), hombre('Leo', { cuarentena: true }), ficha('Paz', { gripe: 1 }), hombre('Teo', { mordido: true, turnos: 1 }), ficha('Sol', { mordido: true, turnos: 2 }),
      hombre('Blas', { confirmado: 'mordedura', mordido: true, turnos: 3 })]);
    E.llamar('adultosDentro'); E.llamar('candidatosFiebre');
    // Las condiciones: qué eventos pueden salir según lo que hay en el faro
    const condiciones = (ruta, valores) => { for (const v of valores) { E.poner(ruta, v); E.llamar('condicionesDeEventos'); } };
    condiciones(['demanda'], [1, 3, 4]); condiciones(['lampara'], [0, 1, 49, 100]); condiciones(['combustible'], [0, 1, 20]); condiciones(['comida'], [0, 1.5, 2, 15]);
    condiciones(['dia'], [S.barcoDia, S.barcoDia + 1, 1]);
    condiciones(['refugiados'], [[], [ficha('Ana')], [ficha('Ana'), hombre('Leo')], [ficha('Ana'), hombre('Leo', { herido: true })], [ficha('Ana'), hombre('Leo', { cuarentena: true })], [ficha('Ana'), nino('Mar')],
      [ficha('Ana', { gripe: 2 }), nino('Mar', { confirmado: 'mordedura' })], [ficha('Ana'), hombre('Leo'), ficha('Paz'), hombre('Teo'), ficha('Sol'), hombre('Blas')]]);

    /** Hace que tirarEvento saque ese evento: hay evento, es hostil o no, y la tirada que lo elige entre los candidatos; después, las de «extra». */
    const forzar = (id, hostil, extra) => {
      let cand = N.EVENTS.filter(e => e.hostil === hostil && e.condicion(S));
      if (!cand.length) cand = N.EVENTS.filter(e => e.condicion(S));
      const i = cand.findIndex(e => e.id === id);
      if (i < 0) throw new Error(`esperados-js: el evento «${id}» no puede salir aquí`);
      E.poner(['fase'], 'parte'); E.poner(['evento'], null); E.poner(['barco'], null);
      E.rng([0, hostil ? 0 : 0.999999, (i + 0.5) / cand.length].concat(extra || []), semillaRng++);
      E.llamar('tirarEvento'); E.rng(null);
      if (!S.evento || S.evento.id !== id) throw new Error(`esperados-js: tenía que salir «${id}» y ha salido «${S.evento && S.evento.id}»`);
    };
    const elegir = (...indices) => { for (const i of indices) E.llamar('elegirEvento', i); };
    const hoy = campos => E.poner(['hoy'], Object.assign({ lluvia: false, niebla: false, bancoPeces: false, hordaExtra: 0, radio: false, cocina: false, guardiaSinCenar: false }, campos));

    // Sin evento: el día sigue (o llega el barco, si toca)
    E.poner(['refugiados'], [ficha('Ana'), hombre('Leo')]);
    for (const x of [0.5, 0.9]) for (const dia of [1, S.barcoDia]) { E.poner(['dia'], dia); E.poner(['fase'], 'parte'); E.poner(['barco'], null); E.rng([x], semillaRng++); E.llamar('tirarEvento'); E.rng(null); }
    E.poner(['dia'], 1); E.poner(['barco'], null);
    E.llamar('elegirEvento', 0);                                                  // fuera de la fase de evento
    E.poner(['fase'], 'evento'); E.poner(['evento'], null); E.llamar('elegirEvento', 0);   // en la fase, pero sin evento
    E.llamar('trasEvento'); E.poner(['dia'], S.barcoDia); E.llamar('trasEvento'); E.poner(['dia'], 1); E.poner(['barco'], null);

    // Niebla, banco de peces, horda, grieta y radio: sin decisión («Seguir»; cualquier opción los cierra)
    for (const demanda of [1, 2, 3]) { E.poner(['demanda'], demanda); forzar('niebla', false); elegir(demanda === 2 ? 7 : 0); }
    forzar('banco', false); elegir(-1);
    forzar('horda', true); elegir(null); hoy({ hordaExtra: 5 }); forzar('horda', true); elegir(0);
    for (const lampara of [100, 15, 20.5]) { E.poner(['lampara'], lampara); forzar('grieta', true); elegir(0); }
    E.poner(['lampara'], 100);
    for (const demanda of [1, 4]) { E.poner(['demanda'], demanda); forzar('radio', false); elegir(0); }
    // Sin nada hostil que pueda salir (nadie dentro y la lámpara rota), sale uno de los otros aunque la tirada dijera «hostil»
    E.poner(['refugiados'], []); E.poner(['lampara'], 0); E.poner(['demanda'], 2);
    for (const id of ['niebla', 'tormenta', 'herido', 'banco']) { forzar(id, true); elegir(2, 0); }
    E.poner(['refugiados'], [ficha('Ana'), hombre('Leo')]); E.poner(['lampara'], 100);

    // Tormenta: llueva o no, retrasa el barco (hasta dos veces, y nunca el del último día del año)
    for (const lluvia of [false, true]) { hoy({ lluvia }); E.poner(['retrasos'], 0); forzar('tormenta', false); elegir(0); }
    for (const muelle of [[], [ficha('Olga')], [ficha('Olga'), hombre('Íñigo')]]) {   // el día del barco: quien esperaba en el muelle pasa allí la noche
      hoy({}); E.poner(['retrasos'], 0); E.poner(['barcoDia'], 7); E.poner(['dia'], 7); E.poner(['muelle'], muelle);
      forzar('tormenta', false); elegir(0);   // se retrasa: ya no es hoy
      forzar('tormenta', false); elegir(0);   // otra vez: ya no «era hoy»
      forzar('tormenta', false); elegir(0);   // el tercero ya no se retrasa
    }
    E.poner(['retrasos'], 0); E.poner(['barcoDia'], 7); E.poner(['dia'], 9); forzar('tormenta', false); elegir(0);   // con el barco ya atrasado, sigue siendo hoy: llega al cerrar
    E.poner(['barco'], null); E.poner(['retrasos'], 0); E.poner(['barcoDia'], 365); E.poner(['dia'], 364); forzar('tormenta', false); elegir(0);
    E.poner(['dia'], 365); forzar('tormenta', false); elegir(0);
    E.poner(['barco'], null); E.poner(['muelle'], []); E.poner(['dia'], 1); E.poner(['barcoDia'], 7); E.poner(['retrasos'], 0);

    // Herido grave en la puerta. Las tiradas de quien llega: experiencia, género, nombre, moral, secreto, excusa, zona, ¿miente? (y cuántas noches)
    const MEDICA = [0.24, 0.1], ENFERMERO = [0.3, 0.9], SIN_OFICIO = [0.99, 0.1], RESTO = [0.5, 0.5, 0.5, 0.5, 0.5];
    const herido = (quien, miente, medicinas, dentro) => {
      E.poner(['medicinas'], medicinas); E.poner(['refugiados'], dentro);
      forzar('herido', false, quien.concat(RESTO, miente ? [0.05, 0.5] : [0.5]));
    };
    herido(SIN_OFICIO, false, 1, [ficha('Ana')]); elegir(-1, 3, 99, 1.5, null, 0, 0);     // opciones que no existen; después, con medicina
    herido(MEDICA, false, 0, [ficha('Ana')]); elegir(0, 1);                               // sin medicinas la primera opción no vale; entra herida (y sabe curarse)
    E.llamar('ponerCuarentena', S.refugiados[1].id, true); E.llamar('asignarTarea', S.refugiados[1].id, 'curarse');   // quien ha entrado es la misma persona que guarda el evento
    elegir(0);
    herido(ENFERMERO, true, 2, []); elegir(1, 0);                                         // sin nadie dentro; mordido
    herido(SIN_OFICIO, false, 3, [ficha('Ana'), hombre('Leo'), ficha('Paz'), hombre('Teo'), ficha('Sol')]); elegir(1, 0);   // ocupa la última cama
    herido(MEDICA, true, 1, [ficha('Ana'), nino('Mar')]); elegir(2, 0);                   // se le cierra la puerta (lo ven los de dentro)
    herido(ENFERMERO, false, 0, [hombre('Leo')]); elegir(2, 0);
    herido(SIN_OFICIO, false, 0, []); elegir(2, 0);                                       // ídem, sin nadie que lo vea
    for (const [medicinas, k] of [[0, 6], [1, 6], [0, 5], [1, 0]]) {                      // las opciones, llamadas directamente: con el faro lleno no entra
      E.poner(['medicinas'], medicinas); E.poner(['refugiados'], [ficha('Ana'), hombre('Leo'), ficha('Paz'), hombre('Teo'), ficha('Sol'), hombre('Blas')].slice(0, k));
      E.llamar('eventoFn', 'herido', 'opciones', null);
    }

    // Fiebre. Las tiradas: a quién le sube y cuántos días
    const fiebre = (dentro, quien, dias) => { E.poner(['refugiados'], dentro); forzar('fiebre', true, [quien, dias]); };
    const tres = () => [ficha('Ana'), hombre('Leo', VENDADO), nino('Mar')];
    fiebre(tres(), 0.1, 0.1); elegir(3, 0, 0);                         // cuarentena
    fiebre(tres(), 0.5, 0.9); E.llamar('ponerCuarentena', S.evento.datos.id, true); elegir(0, 0);   // ya estaba encerrado
    fiebre(tres(), 0.9, 0.5); elegir(1, 0);                            // se echa a una niña
    fiebre(tres(), 0.5, 0.5); elegir(2, 0);                            // se deja estar
    fiebre([hombre('Leo')], 0.5, 0.5); elegir(1, 0);                   // el único de dentro
    fiebre([ficha('Ana', Object.assign({ mordido: true, turnos: 3 }, VENDADO)), hombre('Leo')], 0.1, 0.5); elegir(1, 0);   // era una mordedura
    fiebre(tres(), 0.1, 0.5); E.llamar('echar', S.evento.datos.id); elegir(0, 0);   // ya no está: no pasa nada
    E.poner(['refugiados'], tres());
    const idsDeLosTres = S.refugiados.map(r => r.id);
    for (const i of [0, 1, 2]) { E.llamar('eventoFn', 'fiebre', 'elegir', i, { id: 999 }); E.llamar('eventoFn', 'fiebre', 'elegir', i, { id: idsDeLosTres[i] }); }   // llamada directamente
    E.llamar('eventoFn', 'fiebre', 'opciones', null);

    // Robo nocturno. Las tiradas: cuántas raciones, ¿el ladrón es de dentro? y quién
    const robo = (dentro, comida, raciones, deDentro, quien) => { E.poner(['refugiados'], dentro); E.poner(['comida'], comida); forzar('robo', true, [raciones, deDentro, quien]); };
    const cuatro = () => [ficha('Ana'), nino('Mar'), hombre('Leo', { confianza: 97 }), ficha('Sol', { cuarentena: true }), hombre('Íñigo')];   // se puede acusar a Ana, a Leo y a Íñigo
    robo(cuatro(), 15, 0.1, 0.1, 0.1); elegir(4, -1, 0, 0);            // 2 raciones, fue Ana y se la acusa: devuelve una
    robo(cuatro(), 15, 0.9, 0.69, 0.5); elegir(1, 0);                  // 4 raciones, fue Leo y se le acusa: devuelve 2
    robo(cuatro(), 15, 0.5, 0.1, 0.9); elegir(0, 0);                   // 3 raciones, fue Íñigo y se acusa a Ana
    robo(cuatro(), 15, 0.5, 0.7, 0.5); elegir(2, 0);                   // nadie de dentro: cualquier acusación es injusta
    robo(cuatro(), 15, 0.5, 0.1, 0.5); elegir(3, 0);                   // no se acusa a nadie
    robo(cuatro(), 2.5, 0.9, 0.1, 0.1); elegir(0, 0);                  // no había ni 4 raciones: se llevan las que hay
    robo([ficha('Ana'), hombre('Leo')], 2, 0.5, 0.1, 0.9); elegir(1, 0);
    robo(cuatro(), 15, 0.5, 0.1, 0.1); E.llamar('echar', S.refugiados[0].id); elegir(0, 0);   // a quien se iba a acusar ya no está
    robo(cuatro(), 15, 0.5, 0.1, 0.1);
    for (const i of [7, -1, 3]) E.llamar('eventoFn', 'robo', 'elegir', i, { n: 3, ladron: null });   // llamada directamente con una opción que no acusa a nadie
    E.llamar('eventoFn', 'robo', 'opciones', null); elegir(3, 0);

    // Pelea. Las tiradas: quién y con quién
    const pelea = (dentro, a, b) => { E.poner(['refugiados'], dentro); forzar('pelea', true, [a, b]); };
    const ellas = () => [ficha('Ana'), ficha('Paz')], ellos = () => [hombre('Leo'), nino('Mar'), hombre('Íñigo'), ficha('Sol', { herido: true }), ficha('Irene'), hombre('Teo', { cuarentena: true })];
    pelea(ellas(), 0.1, 0.5); elegir(3, 0, 0);       // las dos (y son «todos»)
    pelea(ellas(), 0.9, 0.5); elegir(1, 0);
    pelea(ellas(), 0.1, 0.5); elegir(2, 0);
    pelea(ellos(), 0.1, 0.1); elegir(0, 0);          // Leo e Íñigo
    pelea(ellos(), 0.5, 0.9); elegir(1, 0);          // Íñigo e Irene
    pelea(ellos(), 0.9, 0.1); elegir(2, 0);          // Irene y Leo
    pelea(ellos(), 0.1, 0.9); E.llamar('echar', S.evento.datos.b); elegir(0, 0);   // uno de los dos ya no está: no pasa nada
    pelea(ellos(), 0.1, 0.9); E.llamar('eventoFn', 'pelea', 'opciones', { a: S.evento.datos.b, b: S.evento.datos.a });
    for (const i of [0, 1, 2]) E.llamar('eventoFn', 'pelea', 'elegir', i, { a: 999, b: S.evento.datos.a });
    elegir(0, 0);
    E.cerrar();
  }

  { // 15 · Las tareas que hoy no servirían de nada (lo que empezarDia usa de noche.ts)
    const E = escenario('día · tareas imposibles', 81, 'infinito'), S = E.S;
    for (const [v, p, t] of [[100, 100, 100], [99, 100, 100], [100, 50, 100], [100, 100, 0], [50, 50, 50], [60, 50, 50], [60, 70, 50], [120, 99.5, 100], [10, 10, 5]]) {
      E.poner(['vallas'], v); E.poner(['puertas'], p); E.poner(['torre'], t); E.llamar('estructuraMasDebil');
    }
    E.poner(['vallas'], 100); E.poner(['puertas'], 100); E.poner(['torre'], 100);
    const TODAS = Object.keys(N.TAREAS).concat('nada', null);
    /** Cada tarea, para cada uno de los de dentro. */
    const mirar = (tareas) => { for (const r of S.refugiados) for (const t of tareas || TODAS) E.llamar('tareaImposible', { ref: r.id }, t); };
    const cazador = (nombre, campos) => hombre(nombre, Object.assign({ exp: 'cazador', tarea: 'cazar' }, campos));
    // Con todo entero y la despensa llena: no hay nada que reparar ni que mantener; curar, solo si alguien sale al monte
    E.poner(['refugiados'], [ficha('Ana'), cazador('Leo')]); mirar();
    E.llamar('quienHace', ['cazar']); E.llamar('quienHace', ['cazar', 'defender']); E.llamar('quienHace', ['cazar', 'defender'], { ref: S.refugiados[0].id }); E.llamar('quienHace', []); E.llamar('quienHace', ['pescar'], null);
    // Sin materiales, sin cartuchos y sin comida, con cosas rotas
    E.poner(['materiales'], 0); E.poner(['municion'], 0); E.poner(['comida'], 0); E.poner(['vallas'], 50); E.poner(['lampara'], 50); mirar();
    // …pero si otro sale a rebuscar, puede que traiga lo que falta (para el propio rebuscador, no)
    E.poner(['refugiados'], [ficha('Ana', { tarea: 'rebuscar' }), cazador('Leo'), ficha('Paz', { tarea: 'rebuscar', cuarentena: true })]); mirar();
    E.poner(['refugiados'], [ficha('Ana'), cazador('Leo')]);
    for (const municion of [1, 3, 4, 4.5, 5]) { E.poner(['municion'], municion); mirar(['cazar', 'cocinar']); }
    for (const materiales of [0.5, 1, 5, 6]) { E.poner(['materiales'], materiales); mirar(['reparar', 'lampara', 'reforzar']); }
    for (const refuerzos of [2, 3, 4]) { E.poner(['refuerzos'], refuerzos); mirar(['reforzar']); }
    E.poner(['refuerzos'], 0);
    for (const dia of [1, 100, 200, 273, 274, 300, 365, 366]) { E.poner(['dia'], dia); mirar(['bayas']); }   // en invierno no hay bayas
    E.poner(['dia'], 1);
    // Curar: con un herido (que no sea uno mismo) o con alguien que salga a tierra o al monte
    const medica = campos => ficha('Ana', Object.assign({ exp: 'medico', tarea: 'curar' }, campos));
    for (const otros of [[], [hombre('Teo', { herido: true })], [hombre('Teo', { tarea: 'rebuscar' })], [hombre('Teo', { tarea: 'rebuscar', exp: 'chatarrero' })], [hombre('Teo', { tarea: 'rebuscar', cuarentena: true })],
      [cazador('Leo')], [cazador('Leo', { herido: true, tarea: 'defender' })], [nino('Mar')], [cazador('Leo', { tarea: 'defender' })]]) {
      E.poner(['refugiados'], [medica()].concat(otros)); mirar(['curar']);
    }
    E.poner(['refugiados'], [medica({ herido: true })]); mirar(['curar']);
    // Cocinar: cocina el primero de la lista; y sin comida, solo si alguien la trae
    const cocinero = (nombre, campos) => ficha(nombre, Object.assign({ exp: 'cocinero', tarea: 'cocinar' }, campos));
    E.poner(['comida'], 15);
    for (const dentro of [[cocinero('Rosa'), cocinero('Olga')], [cocinero('Rosa', { cuarentena: true }), cocinero('Olga')], [cocinero('Rosa', { herido: true }), cocinero('Olga', { tarea: 'defender' }), cocinero('Julia')]]) {
      E.poner(['refugiados'], dentro); mirar(['cocinar']);
    }
    for (const [comida, municion, otros] of [[0, 100, []], [0, 100, [hombre('Teo', { tarea: 'pescar' })]], [0, 100, [hombre('Teo', { tarea: 'bayas' })]], [0, 100, [cazador('Leo')]], [0, 0, [cazador('Leo')]],
      [0, 0, [cazador('Leo'), hombre('Teo', { tarea: 'rebuscar' })]], [0, 4, [cazador('Leo')]], [-1, 5, [cazador('Leo')]], [0.5, 0, []], [0, 100, [hombre('Teo', { tarea: 'pescar', herido: true })]]]) {
      E.poner(['comida'], comida); E.poner(['municion'], municion); E.poner(['refugiados'], [cocinero('Rosa')].concat(otros)); mirar(['cocinar']);
    }
    // revisarTareas: quien no puede hacer lo suyo, descansa; y eso puede dejar sin sentido la tarea de otro
    const revisar = (dentro) => { E.poner(['refugiados'], dentro); E.llamar('revisarTareas'); E.llamar('revisarTareas'); };
    E.poner(['comida'], 0); E.poner(['municion'], 0); E.poner(['materiales'], 0); E.poner(['lampara'], 100); E.poner(['vallas'], 100);
    revisar([medica(), cazador('Leo')]);                               // el cazador no sale; la médica ya no tiene por quién estar de guardia
    revisar([cazador('Leo'), medica()]);
    revisar([medica(), cazador('Leo'), cocinero('Rosa'), ficha('Paz', { tarea: 'reparar' }), hombre('Teo', { tarea: 'lampara', exp: 'mecanico' }), ficha('Sol', { tarea: 'reforzar', exp: 'carpintero' }),
      nino('Mar'), hombre('Blas', { tarea: 'cazar', exp: 'cazador', cuarentena: true }), ficha('Eva', { tarea: 'curarse', exp: 'medico', herido: true }), hombre('Hugo', { tarea: 'descansar' }), ficha('Noa', { tarea: 'pescar' })]);
    E.poner(['dia'], 300); revisar([ficha('Paz', { tarea: 'bayas' }), hombre('Teo', { tarea: 'bayas', exp: 'recolector' }), ficha('Noa', { tarea: 'agua' })]);
    // Con otra tarea por defecto, la frase cambia (y quien ya la tiene no se toca)
    E.config(['tareaSiImposible'], 'pescar'); revisar([medica(), cazador('Leo'), ficha('Noa', { tarea: 'pescar' }), ficha('Paz', { tarea: 'bayas' })]);
    E.config(['tareaSiImposible'], 'agua'); revisar([cazador('Leo'), ficha('Paz', { tarea: 'bayas' })]);
    E.restaurar();
    // Y por su camino: al empezar el día
    E.poner(['refugiados'], [medica(), cazador('Leo'), ficha('Paz', { tarea: 'bayas' })]); E.llamar('empezarDia');
    E.cerrar();
  }

  { // 16 · La llegada del barco (lo que trasEvento usa de barco.ts)
    const E = escenario('día · llega el barco', 91, 'campana'), S = E.S;
    for (const [cobro, guardia, dentro, muelle] of [[0, false, [], []], [1, true, [ficha('Ana')], [hombre('Hugo')]],
      [230, false, [ficha('Ana', { id: 40 }), hombre('Leo', { id: 7 })], [ficha('Olga', { id: 12 }), hombre('Íñigo', { id: 3 })]], [95.5, true, [nino('Mar')], []]]) {
      E.poner(['cobroPendiente'], cobro); E.poner(['guardia'], guardia); E.poner(['refugiados'], dentro); E.poner(['muelle'], muelle); E.poner(['apagadasCapitulo'], 2);
      E.llamar('llegaBarco');
    }
    E.poner(['barco'], null); E.poner(['dia'], S.barcoDia); E.poner(['cobroPendiente'], 60); E.llamar('trasEvento');   // por su camino: el día del barco, tras el evento
    E.llamar('echar', S.refugiados[0].id);   // echar a alguien con el barco fondeado borra su decisión
    E.cerrar();
  }

  // 17 · Días enteros, uno detrás de otro, con lo que salga. La noche todavía no está portada: entre un día y el siguiente
  // se pone a mano lo que la noche (o el barco) habría cambiado, y de paso lo que cuesta ver en una partida corriente.
  const opcionesElegidas = {};   // evento (y opción, si pide una decisión) → cuántas veces
  for (let g = 0; g < 16; g++) {
    const E = escenario(`día · días seguidos ${g + 1}`, entero(1, 4000000000), g % 2 ? 'campana' : 'infinito'), S = E.S;
    if (g % 5 === 4) E.rng([], semillaRng++);   // una de cada cinco, con un generador inyectado toda la partida
    if (g % 3 === 1) { const dia = elige([85, 176, 267, 357]); E.poner(['dia'], dia); E.poner(['barcoDia'], N.diaDelBarco(dia + 1)); }   // cerca de un cambio de estación o del final del año
    for (let d = 0; d < 22 && !S.fin; d++) {
      if (d) {   // la «noche»
        E.poner(['fase'], 'noche'); E.poner(['registro'], []);
        if (S.barco) { E.poner(['barco'], null); E.poner(['barcoDia'], N.diaDelBarco(S.dia + 1)); E.poner(['retrasos'], 0); if (suerte(0.7)) E.poner(['muelle'], []); }
        if (suerte(0.3)) E.poner(['apagadaAnoche'], true);
        if (suerte(0.3)) E.poner([elige(RECURSOS.concat('lampara', 'vallas', 'puertas', 'torre'))], elige([0, 0, 1, 3, 12, 40, 60, 100]));
        if (suerte(0.15)) E.poner(['cobroPendiente'], entero(0, 400));
        if (suerte(0.1)) E.poner(['guardia'], !S.guardia);
        if (suerte(0.1)) E.poner(['guardian', 'heridoDias'], entero(0, 2));
        if (suerte(0.03)) E.poner(['reputacion'], entero(1, 12));
        for (const lista of ['refugiados', 'muelle']) S[lista].forEach((r, i) => {
          if (!suerte(lista === 'muelle' ? 0.5 : 0.3)) return;
          const campo = elige(['moral', 'moral', 'herido', 'mordido', 'mordido', 'gripe', 'cuarentena', 'tarea', 'exp', 'diasVendaje']);
          if (campo === 'mordido') { E.poner([lista, i, 'mordido'], true); E.poner([lista, i, 'turnos'], entero(0, 1)); return; }
          if ((campo === 'tarea' || campo === 'exp') && r.tipo === 'nino') return;
          E.poner([lista, i, campo], { moral: () => elige([3, 10, 19, 25, 60]), herido: () => !r.herido, gripe: () => entero(0, 2), cuarentena: () => !r.cuarentena,
            tarea: () => elige(Object.keys(N.TAREAS)), exp: () => elige(EXPS), diasVendaje: () => entero(0, 2) }[campo]());
        });
      }
      E.llamar('morning');
      if (S.fin) break;
      E.llamar('condicionesDeEventos'); E.llamar('probLlegadas'); E.llamar('probEventoHostil');
      if (suerte(0.1)) { const f = elige(['resolverLlegada', 'elegirEvento', 'accionPescar', 'hacerSitio']); if (f === 'accionPescar') E.llamar(f); else E.llamar(f, 0); }   // fuera de fase: no pasa nada
      E.llamar('continuarParte');
      for (let i = 0; S.fase === 'llegadas'; i++) {
        const r = S.llegadas[0], x = rng();
        E.llamar('penaRechazo', { ref: r.id });
        if (r.vendaje && suerte(0.5)) E.llamar('examinar', { ref: r.id });
        if (i > 8) E.llamar('resolverLlegada', false);
        else if (x < 0.2) E.llamar('hacerSitio', S.refugiados.length ? elige(S.refugiados).id : 0);
        else E.llamar('resolverLlegada', x < 0.85);
      }
      for (let i = 0; S.fase === 'evento'; i++) {
        const e = S.evento, ops = e.opciones;
        if (suerte(0.1)) E.llamar('elegirEvento', ops.length + entero(0, 1));   // una opción que no existe (si no hay decisión, lo cierra igual)
        if (S.fase !== 'evento') break;
        const validas = ops.map((o, k) => k).filter(k => !ops[k].off);
        const k = i > 5 ? validas[0] : entero(0, ops.length - 1);            // a veces, una que hoy no se puede elegir
        if (e.decision && !ops[k].off) { const clave = `${e.id} ${e.id === 'robo' ? (ops[k].id ? 'acusa' : 'calla') : k}`; opcionesElegidas[clave] = (opcionesElegidas[clave] || 0) + 1; }
        if (!e.decision && !e.resultado.length) opcionesElegidas[e.id] = (opcionesElegidas[e.id] || 0) + 1;
        E.llamar('elegirEvento', k);
      }
      if (S.fase !== 'dia') continue;   // ha llegado el barco: el día acaba aquí
      E.llamar('nivelMaximo'); E.llamar('puedeActuar');
      for (let n = entero(0, 5); n > 0; n--) {
        const a = elige(['accionHablar', 'accionAgua', 'accionPescar', 'accionLampara', 'accionReparar', 'accionRebuscar', 'accionCurarGuardian', 'rendimientoAccion']);
        if (a === 'accionReparar') E.llamar(a, suerte(0.1) ? 'tejado' : elige(['vallas', 'puertas', 'torre']));
        else if (a === 'accionHablar') E.llamar(a, S.refugiados.length && !suerte(0.1) ? elige(S.refugiados).id : 0);
        else if (a === 'rendimientoAccion') E.llamar(a, elige(['pescar', 'agua']));
        else E.llamar(a);
      }
      E.llamar('fijarLuz', elige([0, 1, 2, 3, 4, S.demanda, S.demanda, 5, -1, 2.5]));
      E.llamar('costeApagada');
      if (suerte(0.3) && S.refugiados.length) { const r = elige(S.refugiados); E.llamar('tareaImposible', { ref: r.id }, r.tarea); }
    }
    E.rng(null);
    E.cerrar();
  }

  // Lo que tienen que haber pisado los escenarios del día: un trozo de cada frase de dia.ts y eventos.ts (y de lo que usan
  // de noche.ts y barco.ts), y cada evento con cada una de sus opciones en los días seguidos. Si falta algo, se dice y
  // no se escribe el archivo. (En «escrito», lo que es texto dentro de otro texto lleva las comillas como \".)
  {
    const escrito = JSON.stringify(partida.escenarios.slice(primeroDelDia));
    const FRASES = [
      // morning y la fecha
      'Una lancha en el muelle. No trae víveres', 'Hoy se espera el barco de suministros.\\"', ' sigue en el muelle, mirando el horizonte', ' siguen en el muelle, mirando el horizonte',
      'Año 2. Semana 1, día 1 de 7. Primavera.', 'Semana 53: el último día del año. Invierno.', ', día 3 de 7. Primavera.', '. Verano.', '. Otoño.',
      'Empieza el verano', 'Empieza el otoño', 'Empieza el invierno', 'Empieza la primavera', 'Recoger agua rinde ×0,5; la pesca, ×0,8 y las bayas, ×0,5.', 'y no hay bayas.',
      'El agua, la pesca y las bayas rinden lo de siempre.', '\\"Las bayas, ×0,5.\\"', '\\"La pesca, ×0,8.\\"', '\\"No hay bayas.\\"', '\\"Recoger agua rinde ×0,5 y la pesca, ×0,8.\\"',
      // naufragio
      'La marea ha dejado tablones', 'Al alba la cala está llena', 'Un casco abierto contra los bajos', 'Antes del mediodía la Compañía ya lo sabe', 'agarrada a un madero', 'agarrado a un madero',
      // el final de un transformado
      ' estaba despierta: ', ' estaba despierto: ', ' esperó detrás de la puerta con el hacha de la leña', ' acorralaron contra el fogón y acabaron con ella', ' acorralaron contra el fogón y acabaron con él',
      ' sujetaron contra el suelo', 'Entre Ana e Íñigo lo ', 'Ana, Íñigo y Noa lo ', 'Bajaste tú, con el hacha de incendios. ', 'y acabar con ella al pie', 'y acabar con él al pie', 'lo enterraste al alba', 'la enterraste al alba',
      // el parte de la mañana
      'En la caseta del muelle, ', 'hacha de incendios; los demás del muelle miraban desde las rocas.', 'Bajaste tú, con el hacha de incendios.\\"', 'De madrugada, golpes en el cuarto cerrado',
      'una noche entera oyendo a ', 'Todos sabíais que iba a pasar.', 'Lo del vendaje era mentira.', 'La fiebre no era un catarro.', ' se transformó a solas, en la oscuridad', ' dormía al lado: no llegó a gritar',
      ' se la quitó de encima con una silla', ' se lo quitó de encima con una silla', ' se transformó dentro', ' no ha despertado. La herida olía mal', 'la muerte de ', ' se ha ido antes del alba',
      'Falta 1 de medicinas', 'Falta 1 cartucho', 'Faltan 20 cartuchos', 'Faltan 2.5 de comida', 'La cama de ', 'Nadie la oyó salir', 'Nadie lo oyó salir', ' le ha bajado la fiebre', ' se ha quitado el vendaje',
      // llegadas
      ', con su vendaje en la mano, se sienta en el muelle', ' se sienta en el muelle, de cara al mar', ' entra. Lleva un vendaje en la mano; dice que es por un anzuelo.', ', sin oficio conocido, cruza la puerta',
      ', niña, cruza la puerta', 'Se queda mirando la puerta cerrada. Dentro nadie dice nada.', 'Se queda mirando la puerta cerrada.\\"', ' asiente despacio y vuelve por donde vino. Los de dentro lo han visto.',
      ' asiente despacio y vuelve por donde vino.\\"', ', una niña.', ', un niño.', ': rechazaste a ', 'Moral −2 a ', 'Moral −6 a ', 'Moral −5 a ', 'Moral −15 a ',
      // el día del guardián
      'Clavas tablones en las vallas', 'Clavas tablones en las puertas', 'Clavas tablones en la torre', 'Limpias la lente', 'Los peces casi saltan al cubo', 'Dos horas de caña bajo la lluvia',
      'Dos horas de caña en las rocas', 'Pones todos los cubos bajo el canalón', 'Vacías el aljibe', 'Cruzas el istmo con la marea baja. Vuelves con ', ' cartuchos. Y con un tobillo abierto: 2 días',
      ' de materiales.\\"', ' de carbón.', 'Son dientes. «No me eches de noche»', ' se quita el vendaje para que lo veas: fue un anzuelo, de verdad', ' un buen rato, a través de la puerta. ', ' un buen rato. Guarda una canica azul.',
      ' a través de la puerta cerrada. Contesta.', 'Te sientas en el suelo, al otro lado de la puerta de ', ' cómo gira la lente', ' cómo se llamaba su gato', ' un barco con un trozo de corcho',
      'Habláis del mar, que es hablar de todo', ' te cuenta cómo era su calle', 'Compartes tu tabaco con ', 'has hablado con ella (confianza +10)', 'has hablado con él (confianza +10)', 'Te coses el tobillo',
      // eventos
      'Niebla. A media tarde la niebla', 'demanda 4.', 'Tormenta. La lluvia de la mañana', 'Tormenta. El tiempo cambia de golpe', ' Por radio: el barco de suministros se retrasa un día.\\"',
      'Olga pasará la noche en la caseta', 'Olga e Íñigo pasarán la noche en la caseta', 'Herido grave en la puerta. ', ', médica, se sostiene contra el marco', '−1 medicina · ocupará la cama 2 de 6',
      'No tienes medicinas', 'No hay camas libres', 'Entra herido (3 días para curarle) · ocupará la cama 6 de 6', '−5 de moral a los de dentro', 'Dentro no hay nadie que lo vea', 'Le das la medicina. ',
      'tendrá que coserse sola.', 'tendrá que coserse solo.', 'alguien tendrá que cuidar esa herida.', ' resbala hasta sentarse al otro lado', ', que venía herida', ', que venía herido',
      'Fiebre. ', ' Todavía lleva el vendaje.', 'La moral de los demás lo paga, salvo que fuera mordedura', 'No queda nadie dentro para verlo', ' ya estaba en el cuarto de las redes. Sigue ahí.', 'Le dejas un vaso de agua a ',
      'Robo nocturno. Faltan 2 raciones', 'Faltan 2.5 raciones', 'Acusar a Íñigo', 'No acusar a nadie', 'No dices nada. Cambias el candado de sitio', ' no lo niega. Saca una ración de debajo', ' no lo niega. Saca 2 raciones de debajo',
      'la descubriste con la comida delante de todos', 'lo descubriste con la comida delante de todos', ' vuelca su hatillo delante de todos', ' acusaste sin pruebas', 'a los demás: la acusación sin pruebas contra ',
      'Horda errante. ', 'Banco de peces. ', 'Grieta en la lámpara. ', '−20 de lámpara', 'Radio. Entre la estática', 'Pelea. Gritos en la cocina. ', 'Leo e Íñigo ruedan por el suelo', 'Las separan. Las dos te miran a ti.',
      'Los separan. Los dos te miran a ti.', 'Moral −10 a todos: la pelea.', ': la pelea.', 'Ponerte de parte de ', ' no lo olvidará', 'Las dos confiarán un poco menos en ti', 'Los dos confiarán un poco menos en ti',
      'Subes a la linterna sin decir nada', 'Le das la razón a ', 'le diste la razón en la pelea', 'te pusiste en su contra en la pelea', '{\\"texto\\":\\"Seguir\\"}',
      // tareas imposibles
      'en esta estación no hay bayas', 'las zarzas no dan fruto', 'ya están al máximo (3 de 3)', 'faltan materiales (tenéis 0 de 6)', 'hacen falta 6 materiales y tenéis 5.', 'hace falta 1 material y tenéis 0.5.',
      ' no podrá mantener la lámpara: ', ' no podrá reparar: ', ' no podrá reforzar: ', 'ya está a 100', ' no tiene nada que hacer arriba', 'no hay nada dañado', ' no tiene nada que reparar', 'no hay heridos',
      ' no tiene a quién curar', 'solo queda 1 cartucho', 'solo quedan 3 cartuchos (hacen falta 5)', 'no quedan cartuchos', 'ya cocina Rosa', ' no hará falta en la cocina', 'no hay comida', ' no podrá cocinar',
      ' Hoy descansa.', ' Hoy le toca: pescar.', ' Hoy le toca: recoger agua.',
      // el barco
      'El barco fondea frente al faro. Bajan el lote y te pagan las noches de luz: 0 chelines.', ': 1 chelín.', ': 95.5 chelines.', 'Olga e Íñigo esperan ya en el muelle', 'Hugo espera ya en el muelle',
      'El guardia a sueldo recoge su fusil', '\\"decisiones\\":{\\"3\\":{\\"estado\\":\\"embarca\\",\\"pedido\\":false},\\"7\\":'
    ];
    const faltan = FRASES.filter(f => escrito.indexOf(f) < 0);
    const OPCIONES = ['herido 0', 'herido 1', 'herido 2', 'fiebre 0', 'fiebre 1', 'fiebre 2', 'robo acusa', 'robo calla', 'pelea 0', 'pelea 1', 'pelea 2', 'niebla', 'tormenta', 'horda', 'banco', 'grieta', 'radio'];
    const sinElegir = OPCIONES.filter(o => !opcionesElegidas[o]);
    if (faltan.length || sinElegir.length) {
      throw new Error('esperados-js: los escenarios del día no pasan por todo.' + (faltan.length ? `\n  Frases que no salen (${faltan.length}):\n    ` + faltan.join('\n    ') : '') +
        (sinElegir.length ? `\n  En los días seguidos no se ha elegido: ${sinElegir.join(', ')}` : ''));
    }
    partida.delDia = { escenarios: partida.escenarios.length - primeroDelDia, pasos: partida.escenarios.slice(primeroDelDia).reduce((n, e) => n + e.pasos.length, 0), frases: FRASES.length,
      opciones: OPCIONES.map(o => `${o} ×${opcionesElegidas[o]}`).join(', ') };
  }
}

const esperados = {
  round: paraRound.map(x => [hex(x), hex(Math.round(x))]),
  texto: paraTexto.map(x => [hex(x), String(x)]),
  toFixed: paraFixed.map(x => [hex(x), x.toFixed(1), x.toFixed(2)]),
  imul: paraImul.map(([a, b]) => [a, b, Math.imul(a, b)]),
  div: paraDiv.map(([a, b]) => [a, b, hex(a / b)]),
  mod: paraMod.map(([a, b]) => [hex(a), hex(b), hex(a % b)]),
  orden,
  mulberry32: tiradas,
  azar,
  textos,
  diario,
  partida,
  // Los eventos: su id y sus claves, en su orden (las funciones no viajan en el JSON; pruebas.gd mira que estén)
  eventos: N.EVENTS.map(e => [e.id, Object.keys(e)])
};
const destino = path.join(__dirname, '..', 'pruebas', 'esperados-js.json');
fs.writeFileSync(destino, JSON.stringify(esperados) + '\n');
console.log(`pruebas/esperados-js.json: round ${esperados.round.length}, texto ${esperados.texto.length}, toFixed ${esperados.toFixed.length}, imul ${esperados.imul.length}, ` +
  `div ${esperados.div.length}, mod ${esperados.mod.length}, orden ${entrada.length}, mulberry32 ${Object.keys(tiradas).length} × ${tiradas[0].length}, azar ${azar.pasos.length} pasos, ` +
  `textos (${TABLAS.length} tablas y ${textos.experiencias.length} experiencias), diario (${Object.values(diario).reduce((n, v) => n + (Array.isArray(v) ? v.length : 0), 0)} casos y ${diario.decir.pasos.length} líneas), ` +
  `partida (${partida.nuevas.length + partida.sinNadie.length} partidas nuevas y ${partida.escenarios.length} escenarios con ${partida.escenarios.reduce((n, e) => n + e.pasos.length, 0)} pasos; del día, ${partida.delDia.escenarios} escenarios con ${partida.delDia.pasos} pasos y ${partida.delDia.frases} frases comprobadas), ` +
  `eventos ${esperados.eventos.length}`);
console.log(`  en los días seguidos: ${partida.delDia.opciones}`);
