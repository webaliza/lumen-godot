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
// Y refugiados.ts y partida.ts, también del núcleo compilado (el comparador, de momento, solo alcanza newGame), para
// probar scripts/core/refugiados.gd y scripts/core/partida.gd:
//   partida:    { nuevas: [[[semilla, modo o nada], el estado que da newGame, como texto JSON]…],
//               sinNadie: lo mismo, con CONFIG.inicio.refugiadosAdultos a 0 (sin ninguna tirada: se ve cómo nace S.rng),
//               escenarios: [{ nombre, nueva: [semilla, modo o nada], claves: [las del estado, en su orden],
//               inicio: {clave: texto JSON}, pasos: […], clavesFinal }…] }
//               Un escenario es una partida nueva y una lista de pasos sobre ella. Cada paso dice lo que se hace, lo que
//               devuelve (como texto JSON; «(el estado)» si devuelve la propia partida) y «cambios»: las claves del estado
//               cuyo texto JSON ha cambiado con ese paso, con su texto nuevo (así se ve también que no se toca nada más):
//                 [función, ¿recibe el estado?, [argumentos…], devuelto, cambios, id]   una función de refugiados.ts o de
//                                                    partida.ts; id (si está): lo devuelto es ese refugiado de la partida,
//                                                    el mismo objeto, no una copia
//                 ['=', [ruta…], valor, cambios]     se pone a mano un valor en el estado (S.hoy.lluvia, S.refugiados[2].gripe…)
//                 ['+', lista, [opciones o nada], el refugiado creado, cambios]   S[lista].push(crearRefugiado(S, opciones))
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
  'newGame', 'puntuacion', 'terminar', 'resumenPartida', 'cambiarRep'];
// Tres funciones de refugiados.ts no están en el núcleo compilado (solo las usa la interfaz web, y al compilar el núcleo
// se quedan fuera): van aquí, copiadas tal cual de src/core/refugiados.ts (sin los tipos), y se ejecutan con las tablas
// del propio núcleo.
const SOLO_EN_EL_FUENTE = [
  "const tipoDe = (r) => (r.tipo === 'nino' ? NINO[r.g] : EXPERIENCIAS[r.exp][r.g]);",
  "const pasadoDe = (r) => (r.tipo === 'nino' ? `Viene sol${ao(r)}. No dice de dónde.` : EXPERIENCIAS[r.exp].pasado(r));",
  "function esExclusiva(tarea) { return CONFIG.tareasComunes.indexOf(tarea) < 0; }"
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
    'tareasDe', 'describirTarea', 'notaDe', 'sanar'];
  /** Un valor como va en el archivo: los números con decimales, como {f64: hex}. */
  const conHex = v => JSON.parse(JSON.stringify(v, (k, x) => (typeof x !== 'number' || Number.isSafeInteger(x) ? x : { f64: hex(x) })));
  const copia = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const elige = arr => arr[entero(0, arr.length - 1)], suerte = p => rng() < p;

  /** Una partida nueva sobre la que se van apuntando pasos. */
  function escenario(nombre, semilla, modo) {
    const nueva = modo === undefined ? [semilla] : [semilla, modo];
    const S = N.newGame(...nueva), pasos = [];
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
      cerrar() { partida.escenarios.push({ nombre, nueva, claves, inicio, pasos, clavesFinal: Object.keys(S) }); }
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
  partida
};
const destino = path.join(__dirname, '..', 'pruebas', 'esperados-js.json');
fs.writeFileSync(destino, JSON.stringify(esperados) + '\n');
console.log(`pruebas/esperados-js.json: round ${esperados.round.length}, texto ${esperados.texto.length}, toFixed ${esperados.toFixed.length}, imul ${esperados.imul.length}, ` +
  `div ${esperados.div.length}, mod ${esperados.mod.length}, orden ${entrada.length}, mulberry32 ${Object.keys(tiradas).length} × ${tiradas[0].length}, azar ${azar.pasos.length} pasos, ` +
  `textos (${TABLAS.length} tablas y ${textos.experiencias.length} experiencias), diario (${Object.values(diario).reduce((n, v) => n + (Array.isArray(v) ? v.length : 0), 0)} casos y ${diario.decir.pasos.length} líneas), ` +
  `partida (${partida.nuevas.length + partida.sinNadie.length} partidas nuevas y ${partida.escenarios.length} escenarios con ${partida.escenarios.reduce((n, e) => n + e.pasos.length, 0)} pasos)`);
