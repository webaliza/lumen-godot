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
  'EMPIEZA_ESTACION', 'CLIMA', 'ao', 'le', 'decir', 'lista', 'yNombre', 'sig', 'pct', 'coma', 'gastoBalas', 'balasMedia', 'enBalas', 'cuanto', 'chelines'];
const codigo = fs.readFileSync(path.join(__dirname, '..', 'referencia', 'lumen-core-web-final.cjs'), 'utf8');
const N = new Function('module', 'exports', 'require', `${codigo}\nreturn { ${DE_DENTRO.join(', ')} };`)({ exports: {} }, {}, require);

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
  diario
};
const destino = path.join(__dirname, '..', 'pruebas', 'esperados-js.json');
fs.writeFileSync(destino, JSON.stringify(esperados) + '\n');
console.log(`pruebas/esperados-js.json: round ${esperados.round.length}, texto ${esperados.texto.length}, toFixed ${esperados.toFixed.length}, imul ${esperados.imul.length}, ` +
  `div ${esperados.div.length}, mod ${esperados.mod.length}, orden ${entrada.length}, mulberry32 ${Object.keys(tiradas).length} × ${tiradas[0].length}, azar ${azar.pasos.length} pasos, ` +
  `textos (${TABLAS.length} tablas y ${textos.experiencias.length} experiencias), diario (${Object.values(diario).reduce((n, v) => n + (Array.isArray(v) ? v.length : 0), 0)} casos y ${diario.decir.pasos.length} líneas)`);
