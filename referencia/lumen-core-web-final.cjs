"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/core/index.ts
var index_exports = {};
__export(index_exports, {
  CONFIG: () => CONFIG,
  EVENTS: () => EVENTS,
  EXPERIENCIAS: () => EXPERIENCIAS,
  ORDEN_TAREAS: () => ORDEN_TAREAS,
  TAREAS: () => TAREAS,
  accionAgua: () => accionAgua,
  accionHablar: () => accionHablar,
  accionLampara: () => accionLampara,
  accionPescar: () => accionPescar,
  accionRebuscar: () => accionRebuscar,
  accionReparar: () => accionReparar,
  asignarTarea: () => asignarTarea,
  autoTareas: () => autoTareas,
  avisosDeTareas: () => avisosDeTareas,
  calcularDefensa: () => calcularDefensa,
  camasLibres: () => camasLibres,
  colaDeTareas: () => colaDeTareas,
  comprar: () => comprar,
  comprarDefensa: () => comprarDefensa,
  continuarParte: () => continuarParte,
  costeApagada: () => costeApagada,
  curarConMedicina: () => curarConMedicina,
  describirTarea: () => describirTarea,
  diaDelBarco: () => diaDelBarco,
  echar: () => echar,
  eficacia: () => eficacia,
  elegirEvento: () => elegirEvento,
  embarcar: () => embarcar,
  empezarDia: () => empezarDia,
  esDiaDeBarco: () => esDiaDeBarco,
  esFinDeAnio: () => esFinDeAnio,
  examinar: () => examinar,
  factorEstacion: () => factorEstacion,
  fecha: () => fecha,
  fijarLuz: () => fijarLuz,
  hacerSitio: () => hacerSitio,
  herir: () => herir,
  migrarHistorial: () => migrarHistorial,
  migrarPartida: () => migrarPartida,
  morder: () => morder,
  morning: () => morning,
  motivoAccion: () => motivoAccion,
  mulberry32: () => mulberry32,
  newGame: () => newGame,
  night: () => night,
  nivelMaximo: () => nivelMaximo,
  nombreEstrategia: () => nombreEstrategia,
  notaDe: () => notaDe,
  pedirQuedarse: () => pedirQuedarse,
  penaRechazo: () => penaRechazo,
  personas: () => personas,
  plazasBarco: () => plazasBarco,
  ponerCuarentena: () => ponerCuarentena,
  prevision: () => prevision,
  puntuacion: () => puntuacion,
  rendimientoTarea: () => rendimientoTarea,
  resolverLlegada: () => resolverLlegada,
  resolverTareas: () => resolverTareas,
  resumenPartida: () => resumenPartida,
  revisarTareas: () => revisarTareas,
  runSim: () => runSim,
  runSimCampana: () => runSimCampana,
  sanar: () => sanar,
  ship: () => ship,
  simularPartida: () => simularPartida,
  tareaImposible: () => tareaImposible,
  tareasDe: () => tareasDe,
  textoRendimiento: () => textoRendimiento,
  usarRng: () => usarRng,
  versionAnterior: () => versionAnterior,
  zarpar: () => zarpar
});
module.exports = __toCommonJS(index_exports);

// src/core/config.ts
var CONFIG = {
  version: "0.5.1",
  // Las partidas guardadas con una versión compatible se ponen al día al cargarlas (migrarPartida): las de versionesSinBalas
  // multiplican su munición por balas.porUnidad; las anteriores a calendarioNuevo (v0.4.x) pasan al modo infinito, con su
  // semana y su barco según el calendario. claveGuardado es la clave de localStorage de la v0.4.x (de ahí se importa).
  claveGuardado: "lumen.partida.v041",
  versionesCompatibles: ["0.4.1", "0.4.2", "0.4.3", "0.4.4", "0.4.5", "0.4.6", "0.5.0"],
  calendarioNuevo: "0.5.0",
  versionesSinBalas: ["0.4.1", "0.4.2", "0.4.3", "0.4.4"],
  // Dinero ×10 (v0.4.6): cambio de escala sin más (pagos, pasajes, oferta y precios van ya multiplicados aquí abajo).
  // Lo guardado con una versión anterior a "desde" (partidas e historial) multiplica su dinero por "factor" al cargarlo, una sola vez.
  dineroNuevo: { desde: "0.4.6", factor: 10 },
  // Munición en balas (v0.4.5). Lo que antes era «1 de munición» son ahora porUnidad balas: el botín de rebuscar, los robos y
  // la tienda (que vende paquetes de porUnidad al precio de barco.precios.municion) van multiplicados por esa cifra.
  // Cada uso (un defensor que dispara una noche, una cacería) gasta entre gastoMin y gastoMax balas, al azar. Si quedan
  // menos de las que tocan se gastan las que haya; solo sirven (defensa con munición, salir a cazar) si quedaban al menos minimoUtil.
  balas: { porUnidad: 10, gastoMin: 7, gastoMax: 13, minimoUtil: 5 },
  historial: { clave: "lumen.historial.v04", archivo: "lumen-historial.json", maxPartidas: 60 },
  inicio: {
    combustible: 20,
    comida: 15,
    agua: 15,
    municion: 100,
    materiales: 8,
    medicinas: 1,
    dinero: 100,
    reputacion: 50,
    vallas: 100,
    puertas: 100,
    torre: 100,
    lampara: 100,
    refugiadosAdultos: 1,
    luz: 2
  },
  // registro: líneas del diario que guarda la partida. 300 desde la v0.5.0 (antes, 260): cada mañana empieza ahora con la
  // línea de la fecha (una de cada doce), y con 260 el diario recordaba dos días menos que en la v0.4.6.
  limites: { reputacion: 100, estructura: 100, lampara: 100, moral: 100, confianza: 100, registro: 300 },
  camas: 6,
  guardian: { acciones: 3, diasSinComerMuerte: 3, diasSinBeberMuerte: 2 },
  consumo: { comidaPorPersona: 1, aguaPorPersona: 1 },
  luz: {
    niveles: [
      { nombre: "Apagada", combustible: 0, pago: 0, atraccion: 0 },
      { nombre: "Baja", combustible: 1, pago: 30, atraccion: 1.5 },
      { nombre: "Media", combustible: 2, pago: 60, atraccion: 3 },
      { nombre: "Alta", combustible: 3, pago: 100, atraccion: 4 },
      { nombre: "Máxima", combustible: 4, pago: 150, atraccion: 5 }
    ],
    // Coste de una noche a oscuras (v0.4.1; v0.4.2 lo dobla: −20/−30/−40): crece de barco a barco (1.ª, 2.ª, 3.ª y siguientes) y vuelve al principio cuando llega el barco.
    repApagada: [-20, -30, -40],
    repCumple: 2,
    repNoCumple: -6,
    factorPagoNoCumple: 0.5,
    desgasteLamparaPorNivel: 2,
    umbralLamparaLimitada: 50,
    nivelMaxLamparaLimitada: 3,
    nivelMaxLamparaRota: 0
  },
  demanda: { pesos: [0.4, 0.3, 0.2, 0.1], max: 4 },
  // Calendario (v0.5.0): el año tiene 52 semanas de 7 días y una semana 53 de un solo día (el 365). El capítulo es la semana.
  // estaciones: de qué semana a qué semana va cada una, las dos incluidas.
  calendario: {
    diasPorSemana: 7,
    diasPorAnio: 365,
    estaciones: { primavera: [1, 13], verano: [14, 26], otono: [27, 39], invierno: [40, 53] }
  },
  // Lo que cambia cada estación (v0.5.0, cifras provisionales): lluvia = probabilidad de que llueva cada mañana (antes, 0,15
  // todo el año); agua, pesca y bayas = por cuánto se multiplica lo que rinden (agua y pesca: la acción del guardián y la
  // tarea; bayas: la tarea). Lo que no sale entero se redondea al azar (redondeoAzar).
  estaciones: {
    primavera: { lluvia: 0.25, agua: 1, pesca: 1, bayas: 1 },
    verano: { lluvia: 0.05, agua: 0.5, pesca: 0.8, bayas: 0.5 },
    otono: { lluvia: 0.25, agua: 1, pesca: 1, bayas: 1 },
    invierno: { lluvia: 0.1, agua: 0.5, pesca: 0.5, bayas: 0 }
  },
  // Con la luz apagada no hay asalto y la notoriedad se enfría más deprisa (v0.4).
  notoriedad: { retencion: 0.7, retencionApagada: 0.4 },
  // Naufragio (v0.4): tras una noche a oscuras, restos en la orilla y, a veces, un superviviente.
  naufragio: { prob: 0.25, materialesMin: 2, materialesMax: 4, probSuperviviente: 0.5, rep: -5 },
  horda: { base: 2, porDia: 0.3, azarMin: 0.8, azarMax: 1.2, danoPorPunto: 5, margenPrevision: 0.2 },
  defensa: {
    pasivaBase: 2,
    vallasDivisor: 25,
    pasivaMax: 6,
    refuerzoPasiva: 2,
    maxRefuerzos: 3,
    guardia: 4,
    probHeridaPuertas: 0.25
  },
  moral: {
    inicioMin: 40,
    inicioMax: 70,
    confianzaInicio: 30,
    eficaciaBase: 0.5,
    eficaciaPorMoral: 5e-3,
    sinComida: -10,
    sinAgua: -10,
    asaltoConDano: -5,
    verMorir: -15,
    umbralMarcha: 20,
    probMarcha: 0.5,
    probRoboAlMarchar: 0.3,
    roboMin: 2,
    roboMax: 4,
    echar: -10,
    echarNino: -25,
    echarMordido: 0,
    rechazar: -5,
    rechazarNino: -15,
    factorRechazoSinCamas: 0.4
  },
  acciones: {
    reparar: { puntos: 15, materiales: 2 },
    lampara: { puntos: 10, materiales: 1 },
    pescar: { comida: 3 },
    agua: { agua: 3, factorLluvia: 2 },
    rebuscar: { min: 2, max: 5, recursos: ["materiales", "municion", "combustible"], probHerida: 0.2, diasHerido: 2, accionesPerdidas: 1 },
    hablar: { moral: 15, confianza: 10, probSecreto: 0.3 }
  },
  tareas: {
    defender: { defensa: 2, municion: 2 },
    pescar: { comida: 2 },
    agua: { agua: 2, factorLluvia: 2 },
    // v0.4.4: tarea común, sin riesgo; ninguna experiencia la dobla
    bayas: { comida: 1 },
    rebuscar: { min: 2, max: 5, recursos: ["materiales", "municion", "combustible"], probHerida: 0.2 },
    reparar: { puntos: 10, materiales: 1 },
    descansar: { moral: 10 },
    cazar: { comida: 5, probHerida: 0.15 },
    // las balas que gasta: CONFIG.balas
    curar: { curasPorDefecto: 1 },
    reforzar: { materiales: 6 },
    animar: { moral: 8 },
    lampara: { puntos: 20, materiales: 1 },
    cocinar: { ahorroComida: 0.25, moral: 5 }
  },
  tareasComunes: ["defender", "pescar", "agua", "bayas", "rebuscar", "reparar", "descansar"],
  // Tarea a la que pasa, al empezar el día, quien tenía asignada una que hoy no serviría de nada (v0.4.2).
  tareaSiImposible: "descansar",
  // Experiencias (v0.3): "destaca" = tarea común que rinde ×factor; "exclusiva" = tarea que solo hace esa experiencia.
  experiencias: {
    pescador: { destaca: "pescar", factor: 2 },
    cazador: { exclusiva: "cazar" },
    recolector: { destaca: "bayas", factor: 2 },
    // autocura (v0.4): probabilidad diaria de curarse a sí mismo con la tarea «Curarse», sin medicina.
    medico: { exclusiva: "curar", curas: 2, aciertoExamen: 0.9, autocura: 1 },
    enfermero: { exclusiva: "curar", curas: 1, aciertoExamen: 0.7, autocura: 0.5 },
    combatiente: { destaca: "defender", factor: 2, municion: 3 },
    chatarrero: { destaca: "rebuscar", factor: 1.5, sinRiesgo: true },
    carpintero: { destaca: "reparar", factor: 2, exclusiva: "reforzar" },
    comico: { exclusiva: "animar" },
    mecanico: { exclusiva: "lampara", factorDesgasteLampara: 0.5 },
    cocinero: { exclusiva: "cocinar" },
    ninguna: {}
  },
  // Reparto al llegar: las que no aparecen aquí se reparten "resto" a partes iguales.
  repartoExperiencias: { ninguna: 0.25, medico: 0.05, comico: 0.05, resto: 0.65 },
  heridas: { diasParaMorir: 3, moral: -10 },
  // reduccionPorCapitulo (y eventos.hostilPorCapitulo): por capítulo, que desde la v0.5.0 es la semana del año en curso.
  llegadas: {
    probUno: 0.6,
    probDos: 0.15,
    reduccionPorCapitulo: 0.05,
    minimo: 0.15,
    probNino: 0.2,
    probHeridaVisible: 0.35,
    diasVendaje: 4
  },
  mordedura: {
    probMentira: 0.12,
    nochesMin: 1,
    nochesMax: 3,
    visperaFiebre: 1,
    probMatar: 0.5,
    moralTransformacion: -20,
    moralTransformacionCuarentena: -5
  },
  // cadaDias (v0.5.0): un barco por semana. Es solo la cifra: el día en que llega cada uno lo da el calendario (diaDelBarco:
  // el día 7 de cada semana y el 365). El barco sigue al calendario: ninguna regla lee cadaDias, y cambiarlo aquí no
  // cambiaría nada; lo que manda es calendario.diasPorSemana. Se conserva porque es parte de la CONFIG de la v0.5.0, y una
  // prueba (test/calendario.test.ts) exige que valga lo mismo que calendario.diasPorSemana, para que no diga otra cosa.
  // maxRetrasosPorCapitulo: retrasos que admite cada barco (el nombre viene de cuando el capítulo iba de barco a barco);
  // el que toca el último día del año no se retrasa.
  barco: {
    cadaDias: 7,
    lote: { combustible: 5, comida: 5, agua: 5 },
    pasajeAdulto: { dinero: 80, rep: 3 },
    pasajeNino: { dinero: 200, rep: 6 },
    probDescubrirMordido: 0.5,
    repMordidoDescubierto: -15,
    bonusOferta: 0.2,
    ofertaComida: 3,
    ofertaDinero: 50,
    maxRetrasosPorCapitulo: 2,
    precios: { combustible: 20, comida: 20, agua: 10, municion: 20, materiales: 30, medicinas: 40 },
    // munición: por paquete de balas.porUnidad
    defensa: { refuerzo: { precio: 250 }, guardia: { precio: 300 } }
  },
  eventos: {
    probBase: 0.5,
    probHostilBase: 0.5,
    hostilPorCapitulo: 0.05,
    probHostilMax: 0.9,
    niebla: { demanda: 1 },
    tormenta: { retraso: 1 },
    herido: { moralAgradecido: 70, confianzaAgradecido: 50 },
    fiebre: { diasMin: 1, diasMax: 2 },
    robo: {
      min: 2,
      max: 4,
      minAdultos: 2,
      probLadronDentro: 0.7,
      aciertoMoral: -15,
      aciertoConfianzaOtros: 5,
      errorMoral: -20,
      errorConfianza: -20,
      errorMoralOtros: -5
    },
    horda: { extra: 5 },
    banco: { factor: 2 },
    grieta: { lampara: -20 },
    radio: { nivel: 4, factorPago: 2, repFallo: -8 },
    pelea: { moral: -10, favorMoral: 10, favorConfianza: 10, contraMoral: -10, contraConfianza: -10, neutralConfianza: -5 }
  },
  puntuacion: { porDia: 1, porAdulto: 2, porNino: 5 },
  // Estrategias: un número = luz fija; 'demanda' = la luz que piden esa noche; 'demandaApaga' = lo mismo, pero apaga
  // si la previsión máxima supera la defensa en más de margenApagar; 'ciclo' = cicloNivel durante cicloEncendidas noches y luego apagada.
  sim: {
    partidas: 100,
    maxDias: 300,
    estrategias: [1, 2, 3, 4, "demanda", "demandaApaga", "ciclo"],
    semillaBase: 1e3,
    adaptativa: { margenApagar: 4, evitarDespido: true, cicloNivel: 3, cicloEncendidas: 4, cicloApagadas: 1, nivelCompra: 3 },
    reservaDias: 2,
    lamparaMin: 60,
    repararBajo: 85,
    rebuscarBajo: 70,
    repararTarea: 92,
    descansarMoral: 30,
    medicinaDia: 2,
    cazarMunicionMin: 30,
    cocinarPersonasMin: 4,
    lamparaTarea: 80,
    aguaTareaDias: 2,
    // v0.4.4: el autojugador manda gente a por agua mientras la reserva prevista no llegue a estos días
    retenerAdultos: false,
    compra: { combustibleNochesPorNivel: 7, combustibleMargen: 2, comida: 10, agua: 10, municion: 100, materiales: 12 }
  }
};

// src/core/textos.ts
var NOMBRES = {
  f: ["Marta", "Lucía", "Carmen", "Inés", "Rosa", "Elena", "Pilar", "Nuria", "Sofía", "Aurora", "Teresa", "Julia", "Irene", "Adela", "Candela", "Olalla", "Remedios", "Blanca", "Begoña", "Amparo"],
  m: ["Andrés", "Mateo", "Tomás", "Julián", "Ramón", "Íñigo", "Hugo", "Gabriel", "Vicente", "Samuel", "Fermín", "Joaquín", "Lázaro", "Simón", "Damián", "Elías", "Anselmo", "Bruno", "Ginés", "Nicolás"]
};
var NINO = { f: "Niña", m: "Niño" };
var EXPERIENCIAS = {
  pescador: { f: "Pescadora", m: "Pescador", pasado: (r) => "Dice que pasó media vida en un palangrero y que el mar no le debe nada." },
  cazador: { f: "Cazadora", m: "Cazador", pasado: (r) => "Dice que cazaba jabalíes en el monte, antes de que el monte fuera de ellos." },
  recolector: { f: "Recolectora", m: "Recolector", pasado: (r) => "Dice que conoce cada zarza y cada seta de esta costa." },
  medico: { f: "Médica", m: "Médico", pasado: (r) => `Dice que fue médic${ao(r)} de urgencias en el hospital de la capital.` },
  enfermero: { f: "Enfermera", m: "Enfermero", pasado: (r) => `Dice que fue enfermer${ao(r)} en el hospital comarcal, hasta que hubo que cerrarlo por dentro.` },
  combatiente: { f: "Combatiente", m: "Combatiente", pasado: (r) => "Dice que estuvo en el ejército. No dice hasta cuándo." },
  chatarrero: { f: "Chatarrera", m: "Chatarrero", pasado: (r) => "Dice que vivía de desguazar coches y que sabe dónde mirar." },
  carpintero: { f: "Carpintera", m: "Carpintero", pasado: (r) => "Dice que hacía barcas de madera con su padre." },
  comico: { f: "Cómica", m: "Cómico", pasado: (r) => "Dice que hacía monólogos en bares. Nadie se ríe, todavía." },
  mecanico: { f: "Mecánica", m: "Mecánico", pasado: (r) => "Dice que arreglaba motores de barco en el puerto." },
  cocinero: { f: "Cocinera", m: "Cocinero", pasado: (r) => "Dice que llevaba la cocina de una fonda de carretera." },
  ninguna: { f: "Sin experiencia", m: "Sin experiencia", pasado: (r) => "Dice que trabajaba en una oficina. Que aprende rápido." }
};
var TAREAS = {
  defender: "Defender",
  pescar: "Pescar",
  agua: "Recoger agua",
  bayas: "Recolectar bayas",
  rebuscar: "Rebuscar en tierra",
  reparar: "Reparar",
  descansar: "Descansar",
  cazar: "Cazar",
  curar: "Curar heridos",
  curarse: "Curarse",
  reforzar: "Reforzar vallas",
  animar: "Animar",
  lampara: "Mantener la lámpara",
  cocinar: "Cocinar"
};
var RECURSO = { combustible: "carbón", comida: "comida", agua: "agua", municion: "cartuchos", materiales: "materiales", medicinas: "medicinas", dinero: "chelines" };
var ESTRUCTURA = { vallas: "las vallas", puertas: "las puertas", torre: "la torre" };
var EXCUSAS = ["un clavo oxidado", "un cristal roto", "un anzuelo", "una caída en las rocas", "el alambre de espino", "la hélice de una barca", "una lata mal abierta", "un perro, hace semanas"];
var ZONAS = ["el antebrazo", "la mano", "el hombro", "la pantorrilla", "el costado", "la muñeca"];
var SECRETOS = [
  "Daba clase en un pueblo que ya no existe.",
  "Dejó a su hermano en la carretera. No frenó.",
  "Guarda la llave de una casa a la que no va a volver.",
  "No sabe nadar. Nunca lo ha dicho cerca de un barco.",
  "Cuenta los cartuchos en voz baja antes de dormir.",
  "Lleva una foto doblada en cuatro. No la enseña.",
  "Robó la barca con la que llegó. Su dueño gritaba desde la orilla.",
  "Reza, pero ya no sabe a quién.",
  "Canta bajito cuando cree que nadie escucha.",
  "Lleva tres noches soñando con tierra firme. Se despierta llorando.",
  "Mató a alguien que todavía hablaba.",
  "Escribió una carta para alguien del barco. No se atreve a entregarla.",
  "Tuvo un perro hasta hace un mes. No cuenta cómo acabó.",
  "Dice que oye campanas cuando sopla el viento de tierra."
];
var SECRETOS_NINO = [
  "Pregunta cuándo vuelve su madre. Ya no espera respuesta.",
  "Guarda pan debajo de la almohada, por si acaso.",
  "Ha puesto nombre a todas las gaviotas del faro.",
  "No habla de lo que vio en el puente."
];
var ESTACION = { primavera: "primavera", verano: "verano", otono: "otoño", invierno: "invierno" };
var EMPIEZA_ESTACION = {
  primavera: "Empieza la primavera: vuelven las lluvias y el monte reverdece.",
  verano: "Empieza el verano: los pozos bajan y apenas llueve.",
  otono: "Empieza el otoño: vuelven las lluvias y los días se acortan.",
  invierno: "Empieza el invierno: hiela en el aljibe, el mar se cierra y llueve poco."
};
var CLIMA = {
  seco: [
    "Mar en calma y cielo limpio. Esta noche bastará poca luz.",
    "Marejada y algo de bruma. Los barcos querrán luz Media.",
    "Mar gruesa, bruma cerrada. Pedirán luz Alta.",
    "Cerrazón: no se ve la costa. Solo la Máxima sirve de algo."
  ],
  lluvia: [
    "Mar en calma bajo una lluvia fina. Esta noche bastará poca luz. Hoy recoger agua rinde el doble.",
    "Marejada y chubascos que van y vienen. Los barcos querrán luz Media. Mientras llueva, recoger agua rinde el doble.",
    "Mar gruesa y lluvia racheada. Pedirán luz Alta. Al menos, recoger agua hoy rinde el doble.",
    "Cerrazón y aguacero: no se ve la costa. Solo la Máxima sirve de algo. Al menos, hoy recoger agua rinde el doble."
  ]
};
var ao = (r) => r.g === "f" ? "a" : "o";
var le = (r) => r.g === "f" ? "la" : "lo";

// src/core/azar.ts
var RNG_INYECTADO = null;
function usarRng(fn) {
  RNG_INYECTADO = fn || null;
}
function mulberry32(semilla) {
  let a = semilla >>> 0;
  return function() {
    a = a + 1831565813 | 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function rand(S) {
  if (RNG_INYECTADO) return RNG_INYECTADO();
  S.rng = S.rng + 1831565813 | 0;
  let t = S.rng;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
function rInt(S, a, b) {
  return a + Math.floor(rand(S) * (b - a + 1));
}
function pick(S, arr) {
  return arr[Math.floor(rand(S) * arr.length)];
}
function chance(S, p) {
  return rand(S) < p;
}
function redondeoAzar(S, x) {
  const b = Math.floor(x);
  return b + (chance(S, x - b) ? 1 : 0);
}
function elegirPonderado(S, pesos) {
  const total = pesos.reduce((a, b) => a + b, 0);
  let x = rand(S) * total;
  for (let i = 0; i < pesos.length; i++) {
    x -= pesos[i];
    if (x < 0) return i;
  }
  return pesos.length - 1;
}

// src/core/calendario.ts
function delAnio(dia) {
  return (Math.max(1, dia) - 1) % CONFIG.calendario.diasPorAnio;
}
function inicioDelAnio(dia) {
  return Math.max(1, dia) - delAnio(dia);
}
function fecha(dia) {
  const K = CONFIG.calendario, d = delAnio(dia);
  const semana = Math.floor(d / K.diasPorSemana) + 1;
  let estacion = "invierno";
  for (const e of Object.keys(K.estaciones)) if (semana >= K.estaciones[e][0] && semana <= K.estaciones[e][1]) estacion = e;
  return { anio: Math.floor((Math.max(1, dia) - 1) / K.diasPorAnio) + 1, semana, diaSemana: d % K.diasPorSemana + 1, estacion };
}
function diaDelBarco(dia) {
  const K = CONFIG.calendario;
  return inicioDelAnio(dia) + Math.min(fecha(dia).semana * K.diasPorSemana, K.diasPorAnio) - 1;
}
function factorEstacion(e, que) {
  return CONFIG.estaciones[e][que];
}
function esFinDeAnio(dia) {
  return dia >= 1 && dia % CONFIG.calendario.diasPorAnio === 0;
}

// src/core/diario.ts
function decir(S, texto, clase) {
  if (S.mudo) return;
  const e = { d: S.dia, t: texto, c: clase || "" };
  S.registro.push(e);
  if (S.registro.length > CONFIG.limites.registro) S.registro.shift();
  S.informe.push(e);
}
function lista(nombres) {
  if (nombres.length <= 1) return nombres.join("");
  return nombres.slice(0, -1).join(", ") + yNombre(nombres[nombres.length - 1]);
}
function yNombre(n) {
  return (/^(hi|i|í)/i.test(n) ? " e " : " y ") + n;
}
var sig = (n) => n < 0 ? "−" + Math.abs(n) : "+" + n;
var pct = (x) => Math.round(x * 100) + " %";
var coma = (x) => String(x).replace(".", ",");
function gastoBalas(S) {
  return rInt(S, CONFIG.balas.gastoMin, CONFIG.balas.gastoMax);
}
function balasMedia() {
  return (CONFIG.balas.gastoMin + CONFIG.balas.gastoMax) / 2;
}
function enBalas(recurso, n) {
  return recurso === "municion" ? n * CONFIG.balas.porUnidad : n;
}
function cuanto(recurso, n) {
  return recurso === "municion" ? `${n} ${n === 1 ? "cartucho" : "cartuchos"}` : `${n} de ${RECURSO[recurso]}`;
}
function chelines(n) {
  return `${n} ${n === 1 ? "chelín" : "chelines"}`;
}

// src/core/refugiados.ts
var presentacion = (r) => r.tipo === "nino" ? NINO[r.g].toLowerCase() : r.exp === "ninguna" ? "sin oficio conocido" : EXPERIENCIAS[r.exp][r.g].toLowerCase();
function porId(S, id) {
  return S.refugiados.find((r) => r.id === id) || null;
}
function quitar(S, r) {
  const i = S.refugiados.indexOf(r);
  if (i >= 0) S.refugiados.splice(i, 1);
}
function cambiarMoral(r, d) {
  r.moral = clamp(r.moral + d, 0, CONFIG.limites.moral);
}
function cambiarConfianza(r, d) {
  r.confianza = clamp(r.confianza + d, 0, CONFIG.limites.confianza);
}
function moralGrupo(S, refs, d, causa, etiqueta) {
  refs = refs.filter(Boolean);
  if (!d || !refs.length) return;
  for (const r of refs) cambiarMoral(r, d);
  let quien = lista(refs.map((r) => r.nombre));
  if (refs.length > 1) quien = etiqueta || (refs.length === S.refugiados.length ? "todos" : quien);
  decir(S, `Moral ${sig(d)} a ${quien}: ${causa}.`, "moral");
}
function moralTodos(S, d, causa, salvo) {
  moralGrupo(S, S.refugiados.filter((r) => r !== salvo), d, causa, salvo ? "los demás" : "todos");
}
function eficacia(r) {
  return CONFIG.moral.eficaciaBase + r.moral * CONFIG.moral.eficaciaPorMoral;
}
function puedeTrabajar(r) {
  return r.tipo !== "nino" && !r.herido && !r.cuarentena;
}
function tieneFiebre(r) {
  return r.gripe > 0 || r.mordido && r.turnos <= CONFIG.mordedura.visperaFiebre;
}
function exp(r) {
  return CONFIG.experiencias[r.exp] || CONFIG.experiencias.ninguna;
}
function factorTarea(r, tarea) {
  const e = exp(r);
  return e.destaca === tarea ? e.factor : 1;
}
function tareasDe(r) {
  if (r.tipo === "nino") return [];
  const e = exp(r);
  if (r.herido) return e.autocura ? ["curarse"] : [];
  return CONFIG.tareasComunes.concat(e.exclusiva ? [e.exclusiva] : []);
}
function describirTarea(t, r) {
  const T = CONFIG.tareas, e = r ? exp(r) : {}, f = r ? factorTarea(r, t) : 1;
  switch (t) {
    case "defender":
      return `defensa ${T.defender.defensa * f}, +${e.municion || T.defender.municion} con cartuchos (${CONFIG.balas.gastoMin}–${CONFIG.balas.gastoMax} la noche que dispara)`;
    case "pescar":
      return `+${T.pescar.comida * f} de comida`;
    case "agua":
      return `+${T.agua.agua} de agua (×${coma(T.agua.factorLluvia)} si llueve), sin riesgo`;
    case "bayas":
      return `+${T.bayas.comida * f} de comida, sin riesgo`;
    case "rebuscar":
      return `botín ${T.rebuscar.min}–${T.rebuscar.max}${f > 1 ? " ×" + coma(f) : ""} (×${CONFIG.balas.porUnidad} si son cartuchos), ${e.sinRiesgo ? "sin riesgo" : pct(T.rebuscar.probHerida) + " de herida"}`;
    case "reparar":
      return `+${T.reparar.puntos * f} a lo más dañado, −${T.reparar.materiales} material`;
    case "descansar":
      return `+${T.descansar.moral} de moral`;
    case "cazar":
      return `+${T.cazar.comida} de comida, −${CONFIG.balas.gastoMin}–${CONFIG.balas.gastoMax} cartuchos, ${pct(T.cazar.probHerida)} de herida`;
    case "curar": {
      const n = e.curas || T.curar.curasPorDefecto;
      return `cura ${n} ${n > 1 ? "heridos" : "herido"} al día`;
    }
    case "reforzar":
      return `${T.reforzar.materiales} materiales → +${CONFIG.defensa.refuerzoPasiva} de defensa pasiva permanente`;
    case "animar":
      return `+${T.animar.moral} de moral a todos`;
    case "lampara":
      return `+${T.lampara.puntos} de lámpara, −${T.lampara.materiales} material`;
    case "cocinar":
      return `−${pct(T.cocinar.ahorroComida)} de comida hoy, +${T.cocinar.moral} de moral a todos`;
    case "curarse":
      return `sin medicina: ${e.autocura >= 1 ? "la herida estará cerrada mañana" : pct(e.autocura || 0) + " de cerrar la herida cada día"}; mientras, no atiende a otros`;
  }
  return "";
}
function rendimientoTarea(S, r, t) {
  const T = CONFIG.tareas, e = exp(r), f = factorTarea(r, t), ef = eficacia(r);
  const banco = S.hoy.bancoPeces ? CONFIG.eventos.banco.factor : 1;
  const estacion = fecha(S.dia).estacion;
  const u = (x) => coma(Math.round(x * 10) / 10);
  switch (t) {
    case "defender":
      return { base: `defensa ${T.defender.defensa * f}`, hoy: u(T.defender.defensa * f * ef) };
    case "pescar": {
      const n = T.pescar.comida * f * banco * factorEstacion(estacion, "pesca");
      return { base: `+${u(n)}`, hoy: u(n * ef) };
    }
    case "agua": {
      const n = T.agua.agua * (S.hoy.lluvia ? T.agua.factorLluvia : 1) * factorEstacion(estacion, "agua");
      return { base: `+${u(n)} de agua`, hoy: u(n * ef) };
    }
    case "bayas": {
      const n = T.bayas.comida * f * factorEstacion(estacion, "bayas");
      return { base: `+${u(n)}`, hoy: u(n * ef) };
    }
    case "rebuscar": {
      const n = (x) => Math.max(1, Math.round(x * ef * f));
      return { base: `botín ${Math.round(T.rebuscar.min * f)}–${Math.round(T.rebuscar.max * f)}`, hoy: `${n(T.rebuscar.min)}–${n(T.rebuscar.max)}` };
    }
    case "reparar":
      return { base: `+${T.reparar.puntos * f}`, hoy: String(Math.round(T.reparar.puntos * ef * f)) };
    case "descansar":
      return { base: `+${T.descansar.moral} de moral`, hoy: null };
    case "cazar":
      return { base: `+${T.cazar.comida}`, hoy: u(T.cazar.comida * ef) };
    case "curar": {
      const n = e.curas || T.curar.curasPorDefecto;
      return { base: `${n} ${n > 1 ? "curas" : "cura"}`, hoy: u(n * ef) };
    }
    case "reforzar":
      return { base: `+${CONFIG.defensa.refuerzoPasiva} de defensa fija`, hoy: null };
    case "animar":
      return { base: `+${T.animar.moral} de moral`, hoy: String(Math.round(T.animar.moral * ef)) };
    case "lampara":
      return { base: `+${T.lampara.puntos}`, hoy: String(Math.round(T.lampara.puntos * ef)) };
    case "cocinar":
      return { base: `−${pct(T.cocinar.ahorroComida)} de comida`, hoy: null };
    case "curarse":
      return { base: e.autocura >= 1 ? "sin medicina, mañana en pie" : `sin medicina, ${pct(e.autocura || 0)} al día`, hoy: null };
  }
  return { base: "", hoy: null };
}
function textoRendimiento(S, r, t) {
  const x = rendimientoTarea(S, r, t);
  return x.hoy === null ? x.base : `${x.base} → hoy ≈${x.hoy} (moral ${Math.round(r.moral)})`;
}
function notaDe(r) {
  if (r.tipo === "nino") return "No trabaja ni defiende; come y bebe igual; pasaje ×" + coma(CONFIG.barco.pasajeNino.dinero / CONFIG.barco.pasajeAdulto.dinero);
  const e = exp(r), p = [];
  if (e.destaca) p.push(`Destaca en ${TAREAS[e.destaca].toLowerCase()} (${describirTarea(e.destaca, r)})`);
  if (e.exclusiva) p.push(`Tarea exclusiva: ${TAREAS[e.exclusiva].toLowerCase()} (${describirTarea(e.exclusiva, r)})`);
  if (e.aciertoExamen) p.push(`examina heridas (acierta el ${pct(e.aciertoExamen)})`);
  if (e.autocura) p.push(`si cae herid${ao(r)}, puede curarse sol${ao(r)} sin medicina (${e.autocura >= 1 ? "en un día" : pct(e.autocura) + " cada día"})`);
  if (e.factorDesgasteLampara) p.push("mientras esté en el faro, la lámpara se desgasta la mitad");
  if (!p.length) p.push("Hace cualquier tarea común, sin destacar en ninguna");
  return p.join("; ");
}
function elegirExperiencia(S) {
  const R = CONFIG.repartoExperiencias, claves = Object.keys(CONFIG.experiencias);
  const resto = claves.filter((k) => !(k in R));
  return claves[elegirPonderado(S, claves.map((k) => k in R ? R[k] : R.resto / resto.length))];
}
function camasLibres(S) {
  return CONFIG.camas - S.refugiados.length;
}
function personas(S) {
  return 1 + S.refugiados.length + (S.guardia ? 1 : 0);
}
function examinadorDisponible(S, salvoId) {
  let mejor = null;
  for (const r of S.refugiados) {
    if (!exp(r).aciertoExamen || !puedeTrabajar(r) || r.id === salvoId) continue;
    if (!mejor || exp(r).aciertoExamen > exp(mejor).aciertoExamen) mejor = r;
  }
  return mejor;
}
function crearRefugiado(S, o) {
  o = o || {};
  const L = CONFIG.llegadas, M = CONFIG.moral;
  const esNino = o.adulto ? false : chance(S, L.probNino);
  const tipo = esNino ? "nino" : "adulto";
  const experiencia = esNino ? null : elegirExperiencia(S);
  const g = chance(S, 0.5) ? "f" : "m";
  const enUso = S.refugiados.map((r2) => r2.nombre).concat(S.llegadas.map((r2) => r2.nombre));
  const libres = NOMBRES[g].filter((n) => enUso.indexOf(n) < 0);
  const nombre = pick(S, libres.length ? libres : NOMBRES[g]);
  const r = {
    id: S.sigId++,
    nombre,
    g,
    tipo,
    exp: experiencia,
    moral: rInt(S, M.inicioMin, M.inicioMax),
    confianza: M.confianzaInicio,
    tarea: tipo === "nino" ? null : "defender",
    herido: false,
    diasHerido: 0,
    vendaje: false,
    diasVendaje: 0,
    excusa: "",
    zona: "",
    mordido: false,
    turnos: 0,
    gripe: 0,
    cuarentena: false,
    examen: null,
    examenDe: "",
    examenAcierto: 0,
    confirmado: null,
    secreto: pick(S, esNino ? SECRETOS_NINO : SECRETOS),
    secretoVisto: false,
    naufrago: false
  };
  if (!o.sano && chance(S, L.probHeridaVisible)) ponerVendaje(S, r);
  return r;
}
function ponerVendaje(S, r) {
  const B = CONFIG.mordedura;
  r.vendaje = true;
  r.diasVendaje = CONFIG.llegadas.diasVendaje;
  r.excusa = pick(S, EXCUSAS);
  r.zona = pick(S, ZONAS);
  if (chance(S, B.probMentira)) {
    r.mordido = true;
    r.turnos = rInt(S, B.nochesMin, B.nochesMax);
  }
}
function herir(S, r, causa) {
  if (r.herido) return false;
  r.herido = true;
  r.diasHerido = 0;
  if (exp(r).autocura) r.tarea = "curarse";
  if (causa !== null) moralGrupo(S, [r], CONFIG.heridas.moral, causa || `está herid${ao(r)}`);
  return true;
}
function sanar(r) {
  r.herido = false;
  r.diasHerido = 0;
  if (r.tarea === "curarse") r.tarea = exp(r).exclusiva || "defender";
}
function morder(S, v) {
  const B = CONFIG.mordedura, n = rInt(S, B.nochesMin, B.nochesMax);
  v.turnos = v.mordido ? Math.min(v.turnos, n) : n;
  v.mordido = true;
  v.confirmado = "mordedura";
  moralGrupo(S, [v], CONFIG.heridas.moral, `está mordid${ao(v)}`);
  decir(S, `${v.nombre} está mordid${ao(v)}: se transformará en ${B.nochesMin}–${B.nochesMax} noches, con fiebre la víspera. Cuarentena, echar${le(v)} o arriesgarte.`, "malo");
}
function examinar(S, r) {
  if (!r || !r.vendaje || r.examen) return false;
  const med = examinadorDisponible(S, r.id);
  if (!med) return false;
  const acierto = exp(med).aciertoExamen;
  const verdad = r.mordido ? "mordedura" : "limpio";
  r.examen = chance(S, acierto) ? verdad : verdad === "mordedura" ? "limpio" : "mordedura";
  r.examenDe = med.nombre;
  r.examenAcierto = acierto;
  decir(S, r.examen === "mordedura" ? `${med.nombre} levanta el vendaje de ${r.nombre} y tarda en hablar: «Yo diría que son dientes. No pondría la mano en el fuego».` : `${med.nombre} mira la herida de ${r.nombre}: «Parece lo que dice. Parece».`);
  return true;
}
function echar(S, id) {
  const r = porId(S, id), M = CONFIG.moral;
  if (!r || S.fin) return false;
  quitar(S, r);
  S.stats.echados++;
  if (S.barco && S.barco.decisiones) delete S.barco.decisiones[id];
  if (r.mordido) {
    decir(S, r.confirmado === "mordedura" ? `${r.nombre} cruza la valla sin volverse. Sabe lo que lleva dentro.${S.refugiados.length ? " Nadie te reprocha nada; nadie duerme tampoco." : ""}` : `Al cruzar la valla, a ${r.nombre} se le cae el vendaje. Dientes.${S.refugiados.length ? " Nadie te reprocha nada; nadie duerme tampoco." : " Tenías razón. No consuela."}`, "malo");
    moralTodos(S, M.echarMordido, `echaste a ${r.nombre}, que estaba mordid${ao(r)}`);
  } else if (r.tipo === "nino") {
    decir(S, `${r.nombre} no entiende por qué. Se queda un rato al otro lado de la valla, con su hatillo.${S.refugiados.length ? " En la cena nadie levanta la vista del plato." : " Cenas sin hambre."}`, "malo");
    moralTodos(S, M.echarNino, `echaste a ${r.nombre}, ${r.g === "f" ? "una niña" : "un niño"}`);
  } else {
    decir(S, `${r.nombre} recoge lo suyo sin mirar a nadie. La puerta se cierra detrás.${S.refugiados.length ? " Los demás lo han visto todo." : ""}`, "malo");
    moralTodos(S, M.echar, `echaste a ${r.nombre}`);
  }
  return true;
}
function asignarTarea(S, id, tarea) {
  const r = porId(S, id);
  if (!r || tareasDe(r).indexOf(tarea) < 0) return false;
  r.tarea = tarea;
  return true;
}
function ponerCuarentena(S, id, si) {
  const r = porId(S, id);
  if (!r || r.cuarentena === !!si) return false;
  r.cuarentena = !!si;
  decir(S, si ? `Cierras a ${r.nombre} en el cuarto de las redes. La llave pesa en el bolsillo.` : `Abres el cuarto de las redes. ${r.nombre} sale parpadeando.`);
  return true;
}
function curarConMedicina(S, id) {
  const r = porId(S, id);
  if (!r || !r.herido || S.medicinas < 1) return false;
  S.medicinas--;
  sanar(r);
  decir(S, `Gastas una medicina en ${r.nombre}. Por la tarde ya se tiene en pie.`, "bueno");
  return true;
}

// src/core/partida.ts
function newGame(semilla, modo = "infinito") {
  const I = CONFIG.inicio;
  const S = {
    v: CONFIG.version,
    semilla: semilla >>> 0,
    rng: semilla >>> 0 || 1,
    modo: modo === "campana" ? "campana" : "infinito",
    dia: 0,
    noches: 0,
    anio: 1,
    capitulo: 1,
    fase: "inicio",
    combustible: I.combustible,
    comida: I.comida,
    agua: I.agua,
    municion: I.municion,
    materiales: I.materiales,
    medicinas: I.medicinas,
    dinero: I.dinero,
    reputacion: I.reputacion,
    vallas: I.vallas,
    puertas: I.puertas,
    torre: I.torre,
    lampara: I.lampara,
    notoriedad: 0,
    cobroPendiente: 0,
    luz: I.luz,
    demanda: 1,
    refuerzos: 0,
    guardia: false,
    barcoDia: diaDelBarco(1),
    retrasos: 0,
    guardian: { sinComer: 0, sinBeber: 0, heridoDias: 0 },
    acciones: 0,
    refugiados: [],
    sigId: 1,
    hoy: { lluvia: false, niebla: false, bancoPeces: false, hordaExtra: 0, radio: false, cocina: false, guardiaSinCenar: false },
    llegadas: [],
    muelle: [],
    evento: null,
    barco: null,
    apagadaAnoche: false,
    apagadasCapitulo: 0,
    diario: [],
    informe: [],
    registro: [],
    despedido: false,
    fin: null,
    mudo: false,
    stats: {
      adultosEmbarcados: 0,
      ninosEmbarcados: 0,
      ganado: 0,
      muertos: 0,
      echados: 0,
      marchados: 0,
      acogidos: 0,
      rechazados: 0,
      transformaciones: 0,
      asaltosConDano: 0,
      nochesCumple: 0,
      nochesPorDebajo: 0,
      nochesApagada: 0,
      naufragios: 0
    }
  };
  for (let i = 0; i < I.refugiadosAdultos; i++) S.refugiados.push(crearRefugiado(S, { adulto: true, sano: true }));
  return S;
}
function puntuacion(S) {
  const P = CONFIG.puntuacion;
  return S.noches * P.porDia + S.stats.adultosEmbarcados * P.porAdulto + S.stats.ninosEmbarcados * P.porNino;
}
function terminar(S, causa) {
  S.fin = { causa, dias: S.noches, adultos: S.stats.adultosEmbarcados, ninos: S.stats.ninosEmbarcados, puntos: puntuacion(S) };
  S.fase = "fin";
  return S;
}
function resumenPartida(S, fecha2) {
  const E = S.stats, conLuz = S.diario.filter((n) => n.luz !== null);
  return {
    fecha: fecha2 || "",
    version: CONFIG.version,
    semilla: S.semilla,
    modo: S.modo,
    dias: S.noches,
    puntos: puntuacion(S),
    causa: S.fin ? S.fin.causa : "en curso",
    capitulo: S.capitulo,
    acogidos: E.acogidos,
    rechazados: E.rechazados,
    echados: E.echados,
    muertos: E.muertos,
    marchados: E.marchados,
    adultosEmbarcados: E.adultosEmbarcados,
    ninosEmbarcados: E.ninosEmbarcados,
    dineroGanado: E.ganado,
    luzMedia: conLuz.length ? Math.round(conLuz.reduce((a, n) => a + n.luz, 0) / conLuz.length * 100) / 100 : 0,
    nochesSobreDemanda: E.nochesCumple,
    nochesBajoDemanda: E.nochesPorDebajo,
    nochesApagada: E.nochesApagada,
    asaltosConDano: E.asaltosConDano,
    transformaciones: E.transformaciones,
    diario: S.diario.slice()
  };
}
function cambiarRep(S, d) {
  S.reputacion = clamp(S.reputacion + d, 0, CONFIG.limites.reputacion);
  if (S.reputacion <= 0) S.despedido = true;
}
function versionAnterior(a, b) {
  const p = (v) => String(v || "0").split(".").map((x2) => parseInt(x2, 10) || 0), x = p(a), y = p(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d < 0;
  }
  return false;
}
function migrarPartida(o) {
  if (!o || !Array.isArray(o.refugiados)) return null;
  if (o.v === CONFIG.version) return o;
  if (CONFIG.versionesCompatibles.indexOf(o.v) < 0) return null;
  if (CONFIG.versionesSinBalas.indexOf(o.v) >= 0) o.municion = Math.round((o.municion || 0) * CONFIG.balas.porUnidad);
  if (versionAnterior(o.v, CONFIG.dineroNuevo.desde)) {
    const f = CONFIG.dineroNuevo.factor, x = (n) => Math.round((n || 0) * f);
    o.dinero = x(o.dinero);
    o.cobroPendiente = x(o.cobroPendiente);
    if (o.stats) o.stats.ganado = x(o.stats.ganado);
    if (o.barco) {
      o.barco.cobro = x(o.barco.cobro);
      o.barco.pasaje = x(o.barco.pasaje);
    }
    if (Array.isArray(o.diario)) {
      for (const n of o.diario) if (n && typeof n.dinero === "number") n.dinero = x(n.dinero);
    }
  }
  if (versionAnterior(o.v, CONFIG.calendarioNuevo)) alCalendario(o);
  o.v = CONFIG.version;
  return o;
}
function alCalendario(o) {
  const hoy = Math.max(1, o.dia || 0), f = fecha(hoy);
  const trasElEvento = o.fase === "dia" || o.fase === "noche" || o.fase === "fin";
  o.modo = "infinito";
  o.anio = f.anio;
  o.capitulo = f.semana;
  if (o.barco || o.dia >= o.barcoDia && !trasElEvento) o.barcoDia = hoy;
  else if (!(Array.isArray(o.muelle) && o.muelle.length && o.barcoDia > o.dia)) {
    o.barcoDia = diaDelBarco(hoy);
    if (o.barcoDia === hoy && trasElEvento) o.barcoDia = diaDelBarco(hoy + 1);
  }
}
function migrarHistorial(lista2) {
  const f = CONFIG.dineroNuevo.factor;
  let cambiado = false;
  for (const p of lista2) {
    if (!p || p.dineroX10 || !versionAnterior(p.version, CONFIG.dineroNuevo.desde)) continue;
    if (typeof p.dineroGanado === "number") p.dineroGanado = Math.round(p.dineroGanado * f);
    if (Array.isArray(p.diario)) {
      for (const n of p.diario) if (n && typeof n.dinero === "number") n.dinero = Math.round(n.dinero * f);
    }
    p.dineroX10 = true;
    cambiado = true;
  }
  return cambiado;
}

// src/core/barco.ts
function llegaBarco(S) {
  const C = CONFIG.barco;
  const cobro = S.cobroPendiente;
  S.dinero += cobro;
  S.stats.ganado += cobro;
  S.cobroPendiente = 0;
  for (const k in C.lote) S[k] += C.lote[k];
  const seVaGuardia = S.guardia;
  S.guardia = false;
  S.barco = { paso: 1, cobro, pasaje: 0, rep: 0, embarcados: 0, descubiertos: 0, decisiones: {} };
  S.apagadasCapitulo = 0;
  for (const r of S.refugiados.concat(S.muelle)) S.barco.decisiones[r.id] = { estado: "embarca", pedido: false };
  decir(S, `El barco fondea frente al faro. Bajan el lote y te pagan las noches de luz: ${chelines(cobro)}.`, "bueno");
  if (S.muelle.length) decir(S, `${lista(S.muelle.map((r) => r.nombre))} ${S.muelle.length > 1 ? "esperan" : "espera"} ya en el muelle, con el hatillo al hombro.`);
  if (seVaGuardia) decir(S, "El guardia a sueldo recoge su fusil y sube a la chalupa sin despedirse. Su contrato acababa hoy.");
  S.fase = "barco";
  return S;
}
function probQuedarse(r, conOferta) {
  return clamp((r.moral + r.confianza) / 200 + (conOferta ? CONFIG.barco.bonusOferta : 0), 0, 1);
}
function enElMuelle(S, id) {
  return S.muelle.find((r) => r.id === id) || null;
}
function plazasBarco(S) {
  const B = S.barco;
  if (!B) return 0;
  let quedan = 0;
  for (const r of S.refugiados.concat(S.muelle)) {
    const d = B.decisiones[r.id];
    if (d && d.estado === "queda") quedan++;
  }
  return CONFIG.camas - quedan;
}
function pedirQuedarse(S, id, oferta) {
  const B = S.barco, C = CONFIG.barco, delMuelle = enElMuelle(S, id), r = porId(S, id) || delMuelle;
  if (S.fase !== "barco" || !B || B.paso !== 1 || !r || r.tipo === "nino") return false;
  const d = B.decisiones[id];
  if (!d || d.pedido || plazasBarco(S) <= 0) return false;
  if (oferta === "comida" && S.comida < C.ofertaComida) return false;
  if (oferta === "dinero" && S.dinero < C.ofertaDinero) return false;
  d.pedido = true;
  if (chance(S, probQuedarse(r, !!oferta))) {
    d.estado = "queda";
    if (oferta === "comida") S.comida -= C.ofertaComida;
    if (oferta === "dinero") S.dinero -= C.ofertaDinero;
    decir(S, delMuelle ? `${r.nombre} mira el barco, luego la torre, y deja el hatillo en el suelo. «Total, ya he llegado hasta aquí». Se queda: tendrá cama en cuanto zarpe la chalupa.` : `${r.nombre} mira el barco, luego la torre. «Una semana más», dice. Se queda.`, "bueno");
  } else {
    decir(S, delMuelle ? `${r.nombre} ni se lo piensa. «He venido por el barco, no por el faro». Sube a la pasarela.` : `${r.nombre} niega con la cabeza. «Aquí solo se espera». Sube a la pasarela.`);
  }
  return true;
}
function embarcar(S) {
  const B = S.barco, C = CONFIG.barco;
  if (S.fase !== "barco" || !B || B.paso !== 1) return false;
  let dinero = 0, rep = 0, nA = 0, nN = 0, desc = 0;
  for (const r of S.refugiados.concat(S.muelle)) {
    const d = B.decisiones[r.id];
    if (d && d.estado === "queda") continue;
    const p = r.tipo === "nino" ? C.pasajeNino : C.pasajeAdulto;
    dinero += p.dinero;
    rep += p.rep;
    if (r.tipo === "nino") nN++;
    else nA++;
    if (r.mordido && chance(S, C.probDescubrirMordido)) desc++;
    const i = S.muelle.indexOf(r);
    if (i >= 0) S.muelle.splice(i, 1);
    else quitar(S, r);
  }
  for (const r of S.muelle.splice(0)) S.refugiados.push(r);
  S.dinero += dinero;
  S.stats.ganado += dinero;
  S.stats.adultosEmbarcados += nA;
  S.stats.ninosEmbarcados += nN;
  cambiarRep(S, rep);
  if (nA + nN > 0) decir(S, `Embarcan ${nA + nN}. Desde cubierta, alguien levanta la mano. Pasaje: ${chelines(dinero)} y +${rep} de reputación.`, "bueno");
  else decir(S, "Nadie sube al barco esta vez.");
  if (desc > 0) {
    cambiarRep(S, desc * C.repMordidoDescubierto);
    decir(S, `Antes de perderse de vista, el barco se detiene. Un disparo. La radio escupe tu nombre: embarcaste a un mordido. ${sig(desc * C.repMordidoDescubierto)} de reputación.`, "malo");
  }
  B.pasaje = dinero;
  B.rep = rep;
  B.embarcados = nA + nN;
  B.descubiertos = desc;
  B.paso = 2;
  return true;
}
function comprar(S, recurso, n) {
  const precio = CONFIG.barco.precios[recurso];
  n = n || 1;
  if (S.fase !== "barco" || !S.barco || precio === void 0) return false;
  if (S.dinero < precio * n) return false;
  S.dinero -= precio * n;
  S[recurso] += enBalas(recurso, n);
  return true;
}
function comprarDefensa(S, cual) {
  const D = CONFIG.barco.defensa[cual];
  if (S.fase !== "barco" || !S.barco || !D || S.dinero < D.precio) return false;
  if (cual === "refuerzo") {
    if (S.refuerzos >= CONFIG.defensa.maxRefuerzos) return false;
    S.refuerzos++;
    decir(S, `Los del barco clavan postes y chapa durante dos horas. Vallas reforzadas: +${CONFIG.defensa.refuerzoPasiva} de defensa pasiva, para siempre.`, "bueno");
  } else {
    if (S.guardia) return false;
    S.guardia = true;
    decir(S, `Baja de la chalupa un tipo callado con un fusil viejo. Trae sus propios cartuchos y su saco: no pide cama ni cartuchos. Cobra por adelantado, come de lo tuyo y ${vendraOtroBarco(S) ? "se va con el próximo barco" : "se queda hasta el final del contrato"}.`, "bueno");
  }
  S.dinero -= D.precio;
  return true;
}
function zarpar(S) {
  if (S.fase !== "barco" || !S.barco) return false;
  if (S.barco.paso === 1) embarcar(S);
  S.barcoDia = siguienteBarco(S.dia);
  S.retrasos = 0;
  S.barco = null;
  const faltan = S.barcoDia - S.dia;
  decir(S, S.modo === "campana" && esFinDeAnio(S.dia) ? "El barco leva anclas. Es el último de tu contrato." : `El barco leva anclas. ${faltan === 1 ? "Volverá mañana." : `Volverá en ${faltan} días.`}`);
  empezarDia(S);
  return true;
}
function siguienteBarco(hoy) {
  const deEstaSemana = diaDelBarco(hoy);
  return deEstaSemana > hoy ? deEstaSemana : diaDelBarco(hoy + 1);
}
function vendraOtroBarco(S) {
  return S.modo !== "campana" || (S.fase === "barco" && S.barco ? siguienteBarco(S.dia) : S.barcoDia) <= CONFIG.calendario.diasPorAnio;
}
var ship = { llegar: llegaBarco, pedirQuedarse, embarcar, comprar, comprarDefensa, zarpar, probQuedarse, plazasBarco };

// src/core/eventos.ts
function adultosDentro(S) {
  return S.refugiados.filter((r) => r.tipo !== "nino" && !r.cuarentena);
}
function candidatosFiebre(S) {
  return S.refugiados.filter((r) => !tieneFiebre(r) && !r.cuarentena && r.confirmado !== "mordedura");
}
var EVENTS = [
  {
    id: "niebla",
    titulo: "Niebla",
    hostil: false,
    condicion: (S) => S.demanda < CONFIG.demanda.max,
    aplicar(S) {
      S.hoy.niebla = true;
      S.demanda = Math.min(CONFIG.demanda.max, S.demanda + CONFIG.eventos.niebla.demanda);
      return { texto: `A media tarde la niebla se cierra sobre el canal, más espesa de lo que anunciaba la mañana. Los barcos necesitarán más luz de la prevista: demanda ${S.demanda}.` };
    }
  },
  {
    id: "tormenta",
    titulo: "Tormenta",
    hostil: false,
    condicion: () => true,
    aplicar(S) {
      let t = S.hoy.lluvia ? "La lluvia de la mañana se vuelve temporal antes del mediodía. Cae agua a cántaros: recoger agua rinde el doble. Amainará al anochecer; la demanda de luz no cambia." : "El tiempo cambia de golpe a media mañana: el cielo se cierra y rompe a llover a cántaros. Recoger agua rinde el doble. Amainará al anochecer; la demanda de luz no cambia.";
      S.hoy.lluvia = true;
      if (S.retrasos < CONFIG.barco.maxRetrasosPorCapitulo && !esFinDeAnio(S.barcoDia)) {
        const eraHoy = esDiaDeBarco(S);
        S.barcoDia += CONFIG.eventos.tormenta.retraso;
        S.retrasos++;
        t += " Por radio: el barco de suministros se retrasa un día.";
        if (eraHoy && !esDiaDeBarco(S) && S.muelle.length) t += ` ${lista(S.muelle.map((r) => r.nombre))} ${S.muelle.length > 1 ? "pasarán" : "pasará"} la noche en la caseta del muelle, esperándolo.`;
      }
      return { texto: t };
    }
  },
  {
    id: "herido",
    titulo: "Herido grave en la puerta",
    hostil: false,
    // Solo si hay una cama que darle y no es día de barco (ese día, quien llega espera en el muelle).
    condicion: (S) => camasLibres(S) > 0 && !esDiaDeBarco(S),
    aplicar(S) {
      const r = crearRefugiado(S, { adulto: true, sano: true });
      ponerVendaje(S, r);
      return { texto: `${r.nombre}, ${presentacion(r)}, se sostiene contra el marco. Hay sangre en ${r.zona}. Dice que fue ${r.excusa}. Pide una medicina y un rincón donde tumbarse.`, datos: { ref: r } };
    },
    opciones(S) {
      const lleno = camasLibres(S) <= 0, sinMed = S.medicinas < 1;
      return [
        { texto: "Darle una medicina y abrirle", off: lleno || sinMed, nota: lleno ? "No hay camas libres" : sinMed ? "No tienes medicinas" : `−1 medicina · ocupará la cama ${S.refugiados.length + 1} de ${CONFIG.camas}` },
        { texto: "Abrirle sin medicina", off: lleno, nota: lleno ? "No hay camas libres" : `Entra herido (${CONFIG.heridas.diasParaMorir} días para curarle) · ocupará la cama ${S.refugiados.length + 1} de ${CONFIG.camas}` },
        { texto: "Cerrar la puerta", nota: S.refugiados.length ? `${sig(CONFIG.moral.rechazar)} de moral a los de dentro` : "Dentro no hay nadie que lo vea" }
      ];
    },
    elegir(S, i, d) {
      const r = d.ref, E = CONFIG.eventos.herido;
      if (i === 0) {
        S.medicinas -= 1;
        r.moral = E.moralAgradecido;
        r.confianza = E.confianzaAgradecido;
        S.refugiados.push(r);
        S.stats.acogidos++;
        decir(S, `Le das la medicina. ${r.nombre} te agarra la muñeca un segundo, sin fuerza. Se queda.`, "bueno");
      } else if (i === 1) {
        r.herido = true;
        r.diasHerido = 0;
        if (exp(r).autocura) r.tarea = "curarse";
        S.refugiados.push(r);
        S.stats.acogidos++;
        decir(S, `Dejas pasar a ${r.nombre}. No hay medicina: ${exp(r).autocura ? "tendrá que coserse sol" + ao(r) : "alguien tendrá que cuidar esa herida"}.`);
      } else {
        S.stats.rechazados++;
        decir(S, `Cierras. ${r.nombre} resbala hasta sentarse al otro lado. Al mediodía ya no está.`, "malo");
        moralTodos(S, CONFIG.moral.rechazar, `le cerraste la puerta a ${r.nombre}, que venía herid${ao(r)}`);
      }
    }
  },
  {
    id: "fiebre",
    titulo: "Fiebre",
    hostil: true,
    condicion: (S) => candidatosFiebre(S).length > 0,
    aplicar(S) {
      const F = CONFIG.eventos.fiebre;
      const r = pick(S, candidatosFiebre(S));
      r.gripe = rInt(S, F.diasMin, F.diasMax);
      return { texto: `${r.nombre} amanece ardiendo, tiritando bajo dos mantas. Dice que es un catarro, que mañana estará bien.${r.vendaje ? " Todavía lleva el vendaje." : ""}`, datos: { id: r.id } };
    },
    opciones(S) {
      return [
        { texto: "Cuarentena", nota: "Cuarto cerrado. No trabajará" },
        { texto: "Echarle del faro", nota: S.refugiados.length > 1 ? "La moral de los demás lo paga, salvo que fuera mordedura" : "No queda nadie dentro para verlo" },
        { texto: "Dejarlo estar", nota: "Quizá sea un catarro" }
      ];
    },
    elegir(S, i, d) {
      const r = porId(S, d.id);
      if (!r) return;
      if (i === 0) {
        if (!ponerCuarentena(S, r.id, true)) decir(S, `${r.nombre} ya estaba en el cuarto de las redes. Sigue ahí.`);
      } else if (i === 1) echar(S, r.id);
      else decir(S, `Le dejas un vaso de agua a ${r.nombre} y sigues con lo tuyo.`);
    }
  },
  {
    id: "robo",
    titulo: "Robo nocturno",
    hostil: true,
    // Solo con al menos dos adultos sueltos dentro: con uno solo no hay a quién acusar ni de quién dudar.
    condicion: (S) => S.comida >= CONFIG.eventos.robo.min && adultosDentro(S).length >= CONFIG.eventos.robo.minAdultos,
    aplicar(S) {
      const R = CONFIG.eventos.robo;
      const n = Math.min(S.comida, rInt(S, R.min, R.max));
      S.comida -= n;
      const ladron = chance(S, R.probLadronDentro) ? pick(S, adultosDentro(S)).id : null;
      return { texto: `Faltan ${n} raciones de la despensa. El candado está intacto. Alguien de dentro, o alguien que sabe trepar.`, datos: { n, ladron } };
    },
    opciones(S) {
      const ops = adultosDentro(S).map((r) => ({ texto: `Acusar a ${r.nombre}`, id: r.id }));
      ops.push({ texto: "No acusar a nadie", nota: "La comida no vuelve" });
      return ops;
    },
    elegir(S, i, d) {
      const R = CONFIG.eventos.robo, op = S.evento.opciones[i];
      const r = op && op.id ? porId(S, op.id) : null;
      if (!r) {
        decir(S, "No dices nada. Cambias el candado de sitio. La cena es más corta.");
        return;
      }
      if (d.ladron === r.id) {
        const dev = Math.floor(d.n / 2);
        S.comida += dev;
        for (const o of S.refugiados) if (o !== r) cambiarConfianza(o, R.aciertoConfianzaOtros);
        decir(S, `${r.nombre} no lo niega. Saca ${dev === 1 ? "una ración" : dev + " raciones"} de debajo del colchón; el resto ya no existe. «Tenía hambre», dice. Como todos.`, "bueno");
        moralGrupo(S, [r], R.aciertoMoral, `${le(r)} descubriste con la comida delante de todos`);
      } else {
        cambiarConfianza(r, R.errorConfianza);
        decir(S, `${r.nombre} vuelca su hatillo delante de todos. No hay nada. No vuelve a mirarte en todo el día.`, "malo");
        moralGrupo(S, [r], R.errorMoral, `${le(r)} acusaste sin pruebas`);
        moralTodos(S, R.errorMoralOtros, `la acusación sin pruebas contra ${r.nombre}`, r);
      }
    }
  },
  {
    id: "horda",
    titulo: "Horda errante",
    hostil: true,
    // Sin lámpara que encender no habrá asalto esta noche: la horda pasa de largo.
    condicion: (S) => nivelMaximo(S) > 0,
    aplicar(S) {
      S.hoy.hordaExtra += CONFIG.eventos.horda.extra;
      return { texto: `Desde la galería se ve un grupo grande en la carretera de la costa. Caminan sin rumbo, pero esta noche pasarán cerca: +${CONFIG.eventos.horda.extra} de horda si hay luz que los guíe.` };
    }
  },
  {
    id: "banco",
    titulo: "Banco de peces",
    hostil: false,
    condicion: () => true,
    aplicar(S) {
      S.hoy.bancoPeces = true;
      return { texto: "El agua hierve de plata junto a las rocas. Las gaviotas enloquecen. Hoy, pescar rinde el doble." };
    }
  },
  {
    id: "grieta",
    titulo: "Grieta en la lámpara",
    hostil: true,
    condicion: (S) => S.lampara > 0,
    aplicar(S) {
      S.lampara = clamp(S.lampara + CONFIG.eventos.grieta.lampara, 0, CONFIG.limites.lampara);
      return { texto: `Un chasquido seco arriba. Una grieta cruza la lente de lado a lado: ${sig(CONFIG.eventos.grieta.lampara)} de lámpara.` };
    }
  },
  {
    id: "radio",
    titulo: "Radio",
    hostil: false,
    // Sin nada que encender, la petición no tendría respuesta posible.
    condicion: (S) => nivelMaximo(S) > 0,
    aplicar(S) {
      S.hoy.radio = true;
      S.demanda = CONFIG.eventos.radio.nivel;
      return { texto: `Entre la estática, una voz de mujer: «…sin timón, a la deriva hacia los bajos. Faro, si nos oís: toda la luz que tengáis». Piden Máxima. Pagan doble si cumples; ${sig(CONFIG.eventos.radio.repFallo)} de reputación si no.` };
    }
  },
  {
    id: "pelea",
    titulo: "Pelea",
    hostil: true,
    condicion: (S) => S.refugiados.filter((r) => r.tipo !== "nino" && !r.cuarentena && !r.herido).length >= 2,
    aplicar(S) {
      const ad = S.refugiados.filter((r) => r.tipo !== "nino" && !r.cuarentena && !r.herido);
      const a = pick(S, ad), b = pick(S, ad.filter((x) => x !== a));
      return {
        texto: `Gritos en la cocina. ${a.nombre}${yNombre(b.nombre)} ruedan por el suelo; por una manta, por una palabra, por nada. ${a.g === "f" && b.g === "f" ? "Las separan. Las dos te miran" : "Los separan. Los dos te miran"} a ti.`,
        datos: { a: a.id, b: b.id },
        moral: { ids: [a.id, b.id], d: CONFIG.eventos.pelea.moral, causa: "la pelea" }
      };
    },
    opciones(S, d) {
      const a = porId(S, d.a), b = porId(S, d.b);
      return [
        { texto: `Ponerte de parte de ${a.nombre}`, nota: `${b.nombre} no lo olvidará` },
        { texto: `Ponerte de parte de ${b.nombre}`, nota: `${a.nombre} no lo olvidará` },
        { texto: "No meterte", nota: `${a.g === "f" && b.g === "f" ? "Las dos" : "Los dos"} confiarán un poco menos en ti` }
      ];
    },
    elegir(S, i, d) {
      const P = CONFIG.eventos.pelea, a = porId(S, d.a), b = porId(S, d.b);
      if (!a || !b) return;
      if (i === 2) {
        cambiarConfianza(a, P.neutralConfianza);
        cambiarConfianza(b, P.neutralConfianza);
        decir(S, "Subes a la linterna sin decir nada. Abajo, el silencio pesa más que los gritos.");
        return;
      }
      const f = i === 0 ? a : b, c = i === 0 ? b : a;
      cambiarConfianza(f, P.favorConfianza);
      cambiarConfianza(c, P.contraConfianza);
      decir(S, `Le das la razón a ${f.nombre}. ${c.nombre} recoge su plato y cena fuera, de cara al mar.`);
      moralGrupo(S, [f], P.favorMoral, "le diste la razón en la pelea");
      moralGrupo(S, [c], P.contraMoral, "te pusiste en su contra en la pelea");
    }
  }
];
function probEventoHostil(S) {
  const E = CONFIG.eventos;
  return Math.min(E.probHostilMax, E.probHostilBase + E.hostilPorCapitulo * (S.capitulo - 1));
}
function tirarEvento(S) {
  const E = CONFIG.eventos;
  if (!chance(S, E.probBase)) return trasEvento(S);
  const hostil = chance(S, probEventoHostil(S));
  let cand = EVENTS.filter((e) => e.hostil === hostil && e.condicion(S));
  if (!cand.length) cand = EVENTS.filter((e) => e.condicion(S));
  if (!cand.length) return trasEvento(S);
  const ev = pick(S, cand);
  const res = ev.aplicar(S) || {};
  S.evento = { id: ev.id, titulo: ev.titulo, texto: res.texto || "", datos: res.datos || {}, opciones: [], decision: false, extra: [], resultado: [] };
  const ops = ev.opciones ? ev.opciones(S, S.evento.datos) : [];
  S.evento.decision = ops.length > 0;
  S.evento.opciones = ops.length ? ops : [{ texto: "Seguir" }];
  decir(S, `${ev.titulo}. ${S.evento.texto}`, "evento");
  if (res.moral) {
    const n0 = S.informe.length;
    moralGrupo(S, res.moral.ids.map((id) => porId(S, id)), res.moral.d, res.moral.causa);
    S.evento.extra = S.informe.slice(n0).map((x) => ({ t: x.t, c: x.c }));
  }
  S.fase = "evento";
  return S;
}
function elegirEvento(S, i) {
  const e = S.evento;
  if (S.fase !== "evento" || !e) return false;
  if (e.decision) {
    const op = e.opciones[i];
    if (!op || op.off) return false;
    const n0 = S.informe.length;
    EVENTS.find((x) => x.id === e.id).elegir(S, i, e.datos);
    e.resultado = S.informe.slice(n0).map((x) => ({ t: x.t, c: x.c }));
    e.decision = false;
    e.opciones = [{ texto: "Seguir" }];
    return true;
  }
  S.evento = null;
  trasEvento(S);
  return true;
}
function trasEvento(S) {
  if (S.dia >= S.barcoDia) return llegaBarco(S);
  return empezarDia(S);
}

// src/core/noche.ts
function defensores(S) {
  return S.refugiados.filter((r) => puedeTrabajar(r) && r.tarea === "defender");
}
function defensaPasiva(S) {
  const D = CONFIG.defensa;
  return Math.min(D.pasivaMax, D.pasivaBase + S.vallas / D.vallasDivisor) + D.refuerzoPasiva * S.refuerzos;
}
function defensaGuardia(S) {
  return S.guardia && !S.hoy.guardiaSinCenar ? CONFIG.defensa.guardia : 0;
}
function valorDefensa(r) {
  return CONFIG.tareas.defender.defensa * factorTarea(r, "defender") * eficacia(r);
}
function valorMunicion(r) {
  return (exp(r).municion || CONFIG.tareas.defender.municion) * eficacia(r);
}
function calcularDefensa(S, horda) {
  const B = CONFIG.balas, ds = defensores(S);
  const pasiva = defensaPasiva(S), guardia = defensaGuardia(S);
  let total = pasiva + guardia;
  for (const r of ds) total += valorDefensa(r);
  const sinMunicion = total;
  let usada = 0, tiran = 0;
  const orden = ds.slice().sort((a, b) => valorMunicion(b) - valorMunicion(a));
  for (const r of orden) {
    const quedan = S.municion - usada;
    if (quedan <= 0) break;
    if (horda !== null && total >= horda) break;
    usada += Math.min(quedan, horda !== null ? gastoBalas(S) : balasMedia());
    if (quedan >= B.minimoUtil) {
      total += valorMunicion(r);
      tiran++;
    }
  }
  return {
    pasiva,
    guardia,
    sinMunicion,
    total,
    usada,
    n: ds.length,
    tiran,
    balasMin: Math.min(S.municion, tiran * B.gastoMin),
    balasMax: Math.min(S.municion, tiran * B.gastoMax)
  };
}
function prevision(S, nivel) {
  const H = CONFIG.horda, L = CONFIG.luz.niveles[nivel], apagada = nivel === 0;
  const N = S.notoriedad * (apagada ? CONFIG.notoriedad.retencionApagada : CONFIG.notoriedad.retencion) + L.atraccion;
  const base = H.base + H.porDia * S.dia + N;
  const def = calcularDefensa(S, null);
  const refuerzos = CONFIG.defensa.refuerzoPasiva * S.refuerzos;
  return {
    apagada,
    notoriedad: N,
    min: apagada ? 0 : base * (1 - H.margenPrevision) + S.hoy.hordaExtra,
    max: apagada ? 0 : base * (1 + H.margenPrevision) + S.hoy.hordaExtra,
    defensa: def.total,
    sinMunicion: def.sinMunicion,
    defensores: def.n,
    pasiva: def.pasiva,
    vallas: def.pasiva - refuerzos,
    refuerzos,
    guardia: def.guardia,
    brazos: def.sinMunicion - def.pasiva - def.guardia,
    municion: def.total - def.sinMunicion,
    tiran: def.tiran,
    balasMin: def.balasMin,
    balasMax: def.balasMax
    // v0.4.5: balas que pueden gastarse si disparan todos
  };
}
function estructuraMasDebil(S) {
  let mejor = null;
  for (const e of ["vallas", "puertas", "torre"]) {
    if (S[e] >= CONFIG.limites.estructura) continue;
    if (mejor === null || S[e] < S[mejor]) mejor = e;
  }
  return mejor;
}
var ORDEN_TAREAS = ["rebuscar", "cazar", "pescar", "bayas", "agua", "curarse", "curar", "reparar", "lampara", "reforzar", "cocinar", "animar", "descansar"];
var TAREAS_QUE_TRAEN = ["rebuscar", "cazar", "pescar", "bayas", "agua"];
var TAREAS_CON_MATERIALES = ["reparar", "lampara", "reforzar"];
function colaDeTareas(S) {
  const pos = (t) => {
    const i = ORDEN_TAREAS.indexOf(t);
    return i < 0 ? ORDEN_TAREAS.length : i;
  };
  return S.refugiados.map((r, i) => ({ r, t: r.tarea, i })).sort((a, b) => pos(a.t) - pos(b.t) || a.i - b.i);
}
function quienHace(S, tareas, salvo) {
  return S.refugiados.filter((x) => x !== salvo && puedeTrabajar(x) && tareas.indexOf(x.tarea) >= 0);
}
function tareaImposible(S, r, t) {
  const T = CONFIG.tareas, D = CONFIG.defensa, L = CONFIG.limites, n = r.nombre;
  const rebuscan = quienHace(S, ["rebuscar"], r).length > 0;
  const sinMateriales = (c, verbo) => S.materiales < c && !rebuscan ? { motivo: `faltan materiales (tenéis ${S.materiales} de ${c})`, aviso: `${n} no podrá ${verbo}: ${c > 1 ? "hacen falta " + c + " materiales" : "hace falta 1 material"} y tenéis ${S.materiales}.` } : null;
  switch (t) {
    case "bayas":
      if (factorEstacion(fecha(S.dia).estacion, "bayas") <= 0) return { motivo: "en esta estación no hay bayas", aviso: `${n} no encontrará bayas: en esta estación las zarzas no dan fruto.` };
      return null;
    case "reforzar":
      if (S.refuerzos >= D.maxRefuerzos) return { motivo: `ya están al máximo (${S.refuerzos} de ${D.maxRefuerzos})`, aviso: `${n} no podrá reforzar: las vallas ya están al máximo (${S.refuerzos} de ${D.maxRefuerzos}).` };
      return sinMateriales(T.reforzar.materiales, "reforzar");
    case "lampara":
      if (S.lampara >= L.lampara) return { motivo: `ya está a ${L.lampara}`, aviso: `${n} no tiene nada que hacer arriba: la lámpara ya está a ${L.lampara}.` };
      return sinMateriales(T.lampara.materiales, "mantener la lámpara");
    case "reparar":
      if (!estructuraMasDebil(S)) return { motivo: "no hay nada dañado", aviso: `${n} no tiene nada que reparar: vallas, puertas y torre están enteras.` };
      return sinMateriales(T.reparar.materiales, "reparar");
    case "curar": {
      if (S.refugiados.some((x) => x !== r && x.herido)) return null;
      const fuera = S.refugiados.some((x) => x !== r && puedeTrabajar(x) && (x.tarea === "rebuscar" && !exp(x).sinRiesgo || x.tarea === "cazar"));
      return fuera ? null : { motivo: "no hay heridos", aviso: `${n} no tiene a quién curar: no hay heridos.` };
    }
    case "cazar":
      if (S.municion < CONFIG.balas.minimoUtil && !rebuscan) {
        return S.municion > 0 ? { motivo: `solo ${S.municion === 1 ? "queda 1 cartucho" : "quedan " + S.municion + " cartuchos"}`, aviso: `${n} no podrá cazar: solo ${S.municion === 1 ? "queda 1 cartucho" : "quedan " + S.municion + " cartuchos"} (hacen falta ${CONFIG.balas.minimoUtil}).` } : { motivo: "no quedan cartuchos", aviso: `${n} no podrá cazar: no quedan cartuchos.` };
      }
      return null;
    case "cocinar": {
      const otro = S.refugiados.find((x) => puedeTrabajar(x) && x.tarea === "cocinar");
      if (otro && otro !== r) return { motivo: `ya cocina ${otro.nombre}`, aviso: `${n} no hará falta en la cocina: ya cocina ${otro.nombre}.` };
      const traenComida = quienHace(S, ["pescar", "bayas"], r).length > 0 || quienHace(S, ["cazar"], r).length > 0 && (S.municion >= CONFIG.balas.minimoUtil || rebuscan);
      if (S.comida <= 0 && !traenComida) return { motivo: "no hay comida", aviso: `${n} no podrá cocinar: no hay comida.` };
      return null;
    }
  }
  return null;
}
function avisosDeTareas(S) {
  const T = CONFIG.tareas, B = CONFIG.balas, avisos = [];
  const traen = quienHace(S, ["rebuscar"]).map((x) => x.nombre);
  const coletilla = traen.length ? ` (+ lo que traiga${traen.length > 1 ? "n" : ""} ${lista(traen)})` : "";
  let mat = S.materiales, mun = S.municion;
  for (const { r, t } of colaDeTareas(S)) {
    if (!puedeTrabajar(r)) continue;
    const imp = tareaImposible(S, r, t);
    if (imp) {
      avisos.push({ c: "imposible", t: imp.aviso });
      continue;
    }
    if (TAREAS_CON_MATERIALES.indexOf(t) >= 0) {
      const c = T[t].materiales, antes = S.materiales - mat;
      if (mat < c) avisos.push({ c: "falta", t: `${TAREAS[t]} (${r.nombre}) necesita ${c} ${c > 1 ? "materiales" : "material"}: tenéis ${S.materiales}${antes ? `, y ${antes} se ${antes > 1 ? "gastan" : "gasta"} antes en otras tareas` : ""}${coletilla}.` });
      else mat -= c;
    } else if (t === "cazar") {
      const antes = S.municion - mun;
      if (mun < B.minimoUtil) avisos.push({ c: "falta", t: `${TAREAS[t]} (${r.nombre}) necesita al menos ${B.minimoUtil} cartuchos (gasta ${B.gastoMin}–${B.gastoMax}): ${S.municion ? "tenéis " + S.municion : "no quedan cartuchos"}${antes ? `, y unos ${antes} se gastan antes en otras cacerías` : ""}${coletilla}.` });
      else mun = Math.max(0, mun - balasMedia());
    }
  }
  const ds = defensores(S);
  if (ds.length && S.luz > 0 && mun < ds.length * B.gastoMax) {
    const antes = S.municion - mun, cola = `${S.municion ? "tenéis " + S.municion : "no quedan cartuchos"}${antes ? `, y unos ${antes} se gastan antes en la caza` : ""}${coletilla}.`;
    avisos.push({ c: "falta", t: mun < B.minimoUtil ? `${ds.length === 1 ? ds[0].nombre + " defenderá" : "Los " + ds.length + " defensores defenderán"} sin cartuchos esta noche: ${cola}` : `${ds.length === 1 ? ds[0].nombre + " puede" : "Los " + ds.length + " defensores pueden"} gastar hasta ${ds.length * B.gastoMax} cartuchos esta noche: ${cola}` });
  }
  const heridos = S.refugiados.filter((x) => x.herido && !(x.tarea === "curarse" && !x.cuarentena && exp(x).autocura));
  const saben = S.refugiados.filter((x) => puedeTrabajar(x) && exp(x).exclusiva === "curar");
  if (heridos.length && saben.length && !saben.some((x) => x.tarea === "curar")) {
    const fem = heridos.every((x) => x.g === "f");
    avisos.push({ c: "falta", t: `${lista(heridos.map((x) => x.nombre))} ${heridos.length > 1 ? "están herid" + (fem ? "as" : "os") : "está herid" + ao(heridos[0])} y ${lista(saben.map((x) => x.nombre))} no ${saben.length > 1 ? "están" : "está"} curando.` });
  }
  return avisos;
}
function revisarTareas(S) {
  const def = CONFIG.tareaSiImposible;
  const coda = def === "descansar" ? "Hoy descansa." : `Hoy le toca: ${TAREAS[def].toLowerCase()}.`;
  for (let vuelta = 0, cambio = true; cambio && vuelta < 4; vuelta++) {
    cambio = false;
    for (const r of S.refugiados) {
      if (!puedeTrabajar(r) || r.tarea === def) continue;
      const imp = tareaImposible(S, r, r.tarea);
      if (!imp) continue;
      r.tarea = def;
      cambio = true;
      decir(S, `${imp.aviso} ${coda}`);
    }
  }
}
function motivoAccion(S, a, estructura) {
  const A = CONFIG.acciones, L = CONFIG.limites;
  const faltan = (c) => S.materiales < c ? `Faltan materiales: tenéis ${S.materiales} de ${c}` : null;
  if (a === "reparar") {
    if (!(estructura in ESTRUCTURA)) return "No existe";
    if (S[estructura] >= L.estructura) return `${estructura === "torre" ? "La torre ya está" : "Las " + estructura + " ya están"} a ${L.estructura}`;
    return faltan(A.reparar.materiales);
  }
  if (a === "lampara") {
    if (S.lampara >= L.lampara) return `La lámpara ya está a ${L.lampara}`;
    return faltan(A.lampara.materiales);
  }
  return null;
}
function resolverTareas(S) {
  const T = CONFIG.tareas, D = CONFIG.defensa;
  const estacion = fecha(S.dia).estacion, E = { pesca: factorEstacion(estacion, "pesca"), bayas: factorEstacion(estacion, "bayas"), agua: factorEstacion(estacion, "agua") };
  const pescan = [], recogen = [], acarrean = [], descansan = [];
  let pesca = 0, bayas = 0, agua = 0, recogido = false;
  S.hoy.cocina = false;
  const cerrarRecogida = () => {
    recogido = true;
    S.comida += pesca + bayas;
    if (pescan.length) decir(S, `${lista(pescan)} ${pescan.length > 1 ? "traen" : "trae"} la pesca del día: +${pesca} de comida.`);
    if (recogen.length) decir(S, E.bayas <= 0 ? `${lista(recogen)} ${recogen.length > 1 ? "vuelven" : "vuelve"} de las zarzas con las manos vacías: en esta estación no hay bayas.` : `${lista(recogen)} ${recogen.length > 1 ? "vuelven" : "vuelve"} de las zarzas con las manos moradas: +${bayas} de comida.`);
    S.agua += agua;
    if (acarrean.length) decir(S, S.hoy.lluvia ? `${lista(acarrean)} ${acarrean.length > 1 ? "ponen" : "pone"} cubos, ollas y lonas bajo la lluvia: +${agua} de agua.` : `${lista(acarrean)} ${acarrean.length > 1 ? "suben" : "sube"} agua del aljibe, cubo a cubo: +${agua} de agua.`);
  };
  for (const { r, t } of colaDeTareas(S)) {
    if (!recogido && TAREAS_QUE_TRAEN.indexOf(t) < 0) cerrarRecogida();
    if (t === "curarse") {
      if (r.herido && !r.cuarentena && exp(r).autocura) {
        if (chance(S, exp(r).autocura)) {
          sanar(r);
          decir(S, `${r.nombre} se cose la herida sin ayuda, con hilo de pescar y pulso de oficio. Mañana estará en pie.`, "bueno");
        } else decir(S, `${r.nombre} intenta curarse sol${ao(r)}, apretando los dientes. La herida no cierra todavía.`);
      }
      continue;
    }
    if (!puedeTrabajar(r)) continue;
    const ef = eficacia(r), f = factorTarea(r, t);
    switch (t) {
      case "reparar": {
        const e = estructuraMasDebil(S);
        if (!e) break;
        if (S.materiales < T.reparar.materiales) {
          decir(S, `${r.nombre} quería reparar, pero no quedan materiales.`);
          break;
        }
        const pts = Math.round(T.reparar.puntos * ef * f);
        S.materiales -= T.reparar.materiales;
        S[e] = Math.min(CONFIG.limites.estructura, S[e] + pts);
        decir(S, `${r.nombre} ${f > 1 ? "trabaja con oficio en" : "apuntala"} ${ESTRUCTURA[e]}: +${pts}.`);
        break;
      }
      case "pescar": {
        pesca += redondeoAzar(S, T.pescar.comida * ef * f * (S.hoy.bancoPeces ? CONFIG.eventos.banco.factor : 1) * E.pesca);
        pescan.push(r.nombre);
        break;
      }
      case "bayas": {
        bayas += redondeoAzar(S, T.bayas.comida * ef * f * E.bayas);
        recogen.push(r.nombre);
        break;
      }
      case "agua": {
        agua += redondeoAzar(S, T.agua.agua * ef * (S.hoy.lluvia ? T.agua.factorLluvia : 1) * E.agua);
        acarrean.push(r.nombre);
        break;
      }
      case "rebuscar": {
        const rec = pick(S, T.rebuscar.recursos);
        const n = enBalas(rec, Math.max(1, Math.round(rInt(S, T.rebuscar.min, T.rebuscar.max) * ef * f)));
        S[rec] += n;
        if (!exp(r).sinRiesgo && chance(S, T.rebuscar.probHerida)) {
          decir(S, `${r.nombre} vuelve de tierra con ${cuanto(rec, n)} y una pierna abierta. Hay ${CONFIG.heridas.diasParaMorir} días para curar eso.`, "malo");
          herir(S, r, `volvió herid${ao(r)} de tierra`);
        } else decir(S, `${r.nombre} vuelve de tierra por las rocas${exp(r).sinRiesgo ? ", sin un rasguño" : ""}: +${cuanto(rec, n)}.`);
        break;
      }
      case "cazar": {
        if (S.municion < CONFIG.balas.minimoUtil) {
          decir(S, S.municion > 0 ? `${r.nombre} quería salir a cazar, pero con ${cuanto("municion", S.municion)} no se va al monte.` : `${r.nombre} quería salir a cazar, pero no queda ni un cartucho.`);
          break;
        }
        const balas = Math.min(S.municion, gastoBalas(S));
        S.municion -= balas;
        const c = redondeoAzar(S, T.cazar.comida * ef);
        S.comida += c;
        if (chance(S, T.cazar.probHerida)) {
          decir(S, `${r.nombre} trae caza (+${c} de comida, ${balas} cartuchos gastados) y un zarpazo que no es de jabalí. Hay ${CONFIG.heridas.diasParaMorir} días para curar eso.`, "malo");
          herir(S, r, `volvió herid${ao(r)} de la caza`);
        } else decir(S, `Disparos lejos, en el monte. ${r.nombre} vuelve con la pieza al hombro: +${c} de comida, ${balas} cartuchos gastados.`);
        break;
      }
      case "curar": {
        let pts = (exp(r).curas || T.curar.curasPorDefecto) * ef;
        const heridos = S.refugiados.filter((x) => x.herido).sort((a, b) => b.diasHerido - a.diasHerido);
        for (const h of heridos) {
          if (pts <= 0) break;
          if (pts >= 1 || chance(S, pts)) {
            sanar(h);
            decir(S, `${r.nombre} cose y venda a ${h.nombre}. Saldrá de esta.`, "bueno");
          } else decir(S, `${r.nombre} hace lo que puede con ${h.nombre}. No basta, todavía.`);
          pts -= 1;
        }
        break;
      }
      case "descansar":
        descansan.push(r);
        break;
      case "reforzar": {
        if (S.refuerzos >= D.maxRefuerzos) {
          decir(S, `${r.nombre} mira las vallas: ya no admiten más refuerzo.`);
          break;
        }
        if (S.materiales < T.reforzar.materiales) {
          decir(S, `${r.nombre} quería reforzar las vallas, pero hacen falta ${T.reforzar.materiales} materiales.`);
          break;
        }
        S.materiales -= T.reforzar.materiales;
        S.refuerzos++;
        decir(S, `${r.nombre} pasa el día entero con postes, travesaños y alambre. Vallas reforzadas: +${D.refuerzoPasiva} de defensa pasiva, para siempre.`, "bueno");
        break;
      }
      case "animar": {
        const m = Math.round(T.animar.moral * ef);
        decir(S, `${r.nombre} imita al contramaestre del barco. Primero se ríe uno; luego, todos.`, "bueno");
        moralTodos(S, m, "un rato de risa");
        break;
      }
      case "lampara": {
        if (S.materiales < T.lampara.materiales || S.lampara >= CONFIG.limites.lampara) break;
        const pts = Math.round(T.lampara.puntos * ef);
        S.materiales -= T.lampara.materiales;
        S.lampara = Math.min(CONFIG.limites.lampara, S.lampara + pts);
        decir(S, `${r.nombre} pasa la tarde arriba, con la lente y el aceite: lámpara +${pts}.`);
        break;
      }
      case "cocinar": {
        if (S.hoy.cocina) break;
        if (S.comida <= 0) {
          decir(S, `${r.nombre} quería cocinar, pero no hay nada que echar a la olla.`);
          break;
        }
        S.hoy.cocina = true;
        decir(S, `${r.nombre} hace un guiso con lo que hay. Huele a casa, y la comida cunde más.`, "bueno");
        moralTodos(S, T.cocinar.moral, "un plato caliente");
        break;
      }
    }
  }
  if (!recogido) cerrarRecogida();
  moralGrupo(S, descansan, T.descansar.moral, descansan.length > 1 ? "han descansado" : "ha descansado");
}
function cenar(S) {
  const g = S.guardian, G = CONFIG.guardian, K = CONFIG.consumo, M = CONFIG.moral;
  if (S.hoy.cocina) {
    const extra = redondeoAzar(S, Math.min(S.comida, personas(S) * K.comidaPorPersona) * CONFIG.tareas.cocinar.ahorroComida);
    S.comida += extra;
  }
  if (S.comida >= K.comidaPorPersona) {
    S.comida -= K.comidaPorPersona;
    g.sinComer = 0;
  } else {
    g.sinComer++;
    decir(S, `No cenas. Llevas ${g.sinComer} ${g.sinComer > 1 ? "días" : "día"} sin comer.`, "malo");
  }
  if (S.agua >= K.aguaPorPersona) {
    S.agua -= K.aguaPorPersona;
    g.sinBeber = 0;
  } else {
    g.sinBeber++;
    decir(S, `Ni una gota en los bidones. Llevas ${g.sinBeber} ${g.sinBeber > 1 ? "días" : "día"} sin beber.`, "malo");
  }
  if (S.guardia) {
    let servido = true;
    if (S.comida >= K.comidaPorPersona) S.comida -= K.comidaPorPersona;
    else servido = false;
    if (S.agua >= K.aguaPorPersona) S.agua -= K.aguaPorPersona;
    else servido = false;
    if (!servido) {
      S.hoy.guardiaSinCenar = true;
      decir(S, "El guardia a sueldo se queda sin su ración. «Por un plato vacío no me juego el cuello». Esta noche no baja a la valla.", "malo");
    }
  }
  const orden = S.refugiados.slice().sort((a, b) => +(b.tipo === "nino") - +(a.tipo === "nino"));
  const sinC = [], sinA = [];
  for (const r of orden) {
    if (S.comida >= K.comidaPorPersona) S.comida -= K.comidaPorPersona;
    else sinC.push(r);
    if (S.agua >= K.aguaPorPersona) S.agua -= K.aguaPorPersona;
    else sinA.push(r);
  }
  if (sinC.length) {
    decir(S, `No hay cena para ${lista(sinC.map((r) => r.nombre))}. Los platos vacíos hacen más ruido que los llenos.`, "malo");
    moralGrupo(S, sinC, M.sinComida, sinC.length > 1 ? "se acuestan sin cenar" : "se acuesta sin cenar");
  }
  if (sinA.length) {
    decir(S, `No hay agua para ${lista(sinA.map((r) => r.nombre))}. Nadie habla: hablar da sed.`, "malo");
    moralGrupo(S, sinA, M.sinAgua, sinA.length > 1 ? "no han bebido en todo el día" : "no ha bebido en todo el día");
  }
  if (g.sinComer >= G.diasSinComerMuerte) {
    terminar(S, "hambre");
    return true;
  }
  if (g.sinBeber >= G.diasSinBeberMuerte) {
    terminar(S, "sed");
    return true;
  }
  return false;
}
function anotarNoche(S, nota) {
  for (const k of ["combustible", "comida", "agua", "municion", "materiales", "medicinas", "dinero", "reputacion", "vallas", "puertas", "torre", "lampara"]) nota[k] = Math.round(S[k]);
  nota.notoriedad = Math.round(S.notoriedad * 10) / 10;
  nota.refugiados = S.refugiados.length;
  S.diario.push(nota);
}
function night(S) {
  if (S.fin || S.fase !== "dia") return S;
  const C = CONFIG, LZ = C.luz, R = C.eventos.radio, E = S.stats;
  const nota = { dia: S.dia, luz: null, demanda: S.demanda, horda: 0, defensa: 0, dano: 0 };
  S.informe = [];
  resolverTareas(S);
  if (cenar(S)) {
    anotarNoche(S, nota);
    return S;
  }
  const nivel = fijarLuz(S, S.luz);
  const L = LZ.niveles[nivel], apagada = nivel === 0;
  nota.luz = nivel;
  S.combustible -= L.combustible;
  let pago = L.pago, rep = 0;
  if (apagada) {
    const coste = costeApagada(S);
    rep += coste;
    S.apagadasCapitulo++;
    E.nochesApagada++;
    E.nochesPorDebajo++;
    decir(S, `${nivelMaximo(S) === 0 ? "No hay con qué encender la lámpara." : "Dejas la lámpara apagada."} El mar queda a oscuras. Alguien, ahí fuera, te maldice: sin paga y ${sig(coste)} de reputación` + (S.apagadasCapitulo > 1 ? ` (es la ${S.apagadasCapitulo}.ª noche a oscuras entre barco y barco, y la Compañía lleva la cuenta).` : "."), "noche");
  } else if (nivel >= S.demanda) {
    rep += LZ.repCumple;
    E.nochesCumple++;
    if (S.hoy.radio) {
      pago *= R.factorPago;
      decir(S, `El barco a la deriva ve tu luz y vira a tiempo. Pagan doble: ${chelines(pago)}.`, "bueno");
    } else decir(S, `Luz ${L.nombre}. Los barcos encuentran el canal. Te apuntan ${chelines(pago)}.`, "noche");
  } else {
    pago = Math.round(pago * LZ.factorPagoNoCumple);
    E.nochesPorDebajo++;
    if (!S.hoy.radio) rep += LZ.repNoCumple;
    decir(S, `Luz ${L.nombre}: con este tiempo no basta. Te pagan la mitad (${chelines(pago)}) y llega una queja por radio.`, "noche");
  }
  if (S.hoy.radio && nivel < R.nivel) {
    rep += R.repFallo;
    decir(S, "El barco en apuros pedía toda la luz. No la tuvo. La radio se queda en silencio y ya no vuelve.", "malo");
  }
  S.cobroPendiente += pago;
  const hayMecanico = S.refugiados.some((r) => exp(r).factorDesgasteLampara);
  const desgaste = LZ.desgasteLamparaPorNivel * nivel * (hayMecanico ? C.experiencias.mecanico.factorDesgasteLampara : 1);
  S.lampara = clamp(S.lampara - desgaste, 0, C.limites.lampara);
  S.notoriedad = S.notoriedad * (apagada ? C.notoriedad.retencionApagada : C.notoriedad.retencion) + L.atraccion;
  S.apagadaAnoche = apagada;
  if (apagada) {
    decir(S, [
      "Sin luz no hay nada que mirar desde tierra. Las sombras del istmo se quedan donde están: esta noche no viene nadie.",
      "El faro es una piedra más en la oscuridad. Los de tierra vagan lejos de las vallas, sin rumbo. Nadie ataca.",
      "A oscuras, hasta ellos pierden el camino. Oyes pasos en el istmo, que se alejan. Esta noche no hay asalto."
    ][S.dia % 3], "noche");
  } else {
    const H = C.horda;
    const azar = H.azarMin + rand(S) * (H.azarMax - H.azarMin);
    const horda = (H.base + H.porDia * S.dia + S.notoriedad) * azar + S.hoy.hordaExtra;
    const def = calcularDefensa(S, horda);
    S.municion -= def.usada;
    nota.horda = Math.round(horda * 10) / 10;
    nota.defensa = Math.round(def.total * 10) / 10;
    const llegan = ["Vienen de tierra con la marea baja.", "Pasada la medianoche, el istmo se llena de sombras.", "La luz los llama y ellos acuden."][S.dia % 3];
    decir(S, `${llegan} Cuentas unos ${Math.round(horda)}.` + (def.usada ? def.usada > 1 ? ` Abajo se gastan ${def.usada} cartuchos.` : " Abajo se gasta un cartucho." : ""), "noche");
    let dano = horda > def.total ? Math.round((horda - def.total) * H.danoPorPunto) : 0;
    nota.dano = dano;
    if (dano <= 0) {
      decir(S, def.n || def.guardia ? S.vallas > 0 ? "No pasan de las vallas. Al alba solo quedan huellas en el barro." : "Sin vallas, los de abajo los frenan en el patio. Al alba solo quedan huellas en el barro." : S.vallas > 0 ? "Arañan las vallas un rato y se cansan. Esta vez." : "Rondan el patio un rato, sin encontrar por dónde, y se van. Esta vez.", "noche");
    } else {
      E.asaltosConDano++;
      const dv = Math.min(S.vallas, dano);
      S.vallas -= dv;
      dano -= dv;
      const dp = Math.min(S.puertas, dano);
      S.puertas -= dp;
      dano -= dp;
      const dt = Math.min(S.torre, dano);
      S.torre -= dt;
      const partes = [];
      if (dv) partes.push(`vallas −${dv}`);
      if (dp) partes.push(`puertas −${dp}`);
      if (dt) partes.push(`torre −${dt}`);
      decir(S, `Son demasiados. Rompen: ${partes.join(", ")}.`, "malo");
      moralTodos(S, C.moral.asaltoConDano, dt ? "el asalto llegó a la torre" : dp ? "el asalto llegó a las puertas" : "el asalto rompió las vallas");
      if (S.puertas <= 0 && (dp > 0 || dt > 0)) {
        decir(S, "Las puertas ya no cierran. Entran hasta el pie de la escalera. Tú, arriba, solo oyes.", "malo");
        const caidos = [];
        for (const r of S.refugiados) if (chance(S, C.defensa.probHeridaPuertas) && herir(S, r, null)) caidos.push(r);
        if (caidos.length) {
          decir(S, `${lista(caidos.map((r) => r.nombre))}: ${caidos.length > 1 ? "heridos" : "una herida fea"}. Hay ${C.heridas.diasParaMorir} días para curar eso.`, "malo");
          moralGrupo(S, caidos, C.heridas.moral, caidos.length > 1 ? `salieron herid${caidos.every((r) => r.g === "f") ? "as" : "os"} del asalto` : `salió herid${ao(caidos[0])} del asalto`);
        }
      }
      if (S.torre <= 0) {
        S.torre = 0;
        anotarNoche(S, nota);
        return terminar(S, "torre");
      }
    }
  }
  for (const r of S.refugiados.concat(S.muelle)) if (r.mordido) r.turnos--;
  cambiarRep(S, rep);
  if (S.despedido) decir(S, "Por radio, una voz que no conoces: «Faro, manténgase a la escucha. Mañana enviamos una lancha». Nada más.", "malo");
  S.noches++;
  anotarNoche(S, nota);
  S.fase = "noche";
  if (S.modo === "campana" && esFinDeAnio(S.dia)) {
    if (S.despedido) return terminar(S, "despido");
    decir(S, "Amanece. Hace un año que subiste por primera vez la escalera del faro: el contrato está cumplido.", "bueno");
    return terminar(S, "contrato");
  }
  return S;
}

// src/core/dia.ts
function morning(S) {
  if (S.fin) return S;
  S.dia++;
  const hoy = fecha(S.dia);
  S.anio = hoy.anio;
  S.capitulo = hoy.semana;
  S.informe = [];
  S.hoy = { lluvia: false, niebla: false, bancoPeces: false, hordaExtra: 0, radio: false, cocina: false, guardiaSinCenar: false };
  S.evento = null;
  S.llegadas = [];
  if (S.despedido) {
    decir(S, "Una lancha en el muelle. No trae víveres: trae una carta.", "malo");
    return terminar(S, "despido");
  }
  decirFecha(S);
  if (S.dia > 1) parteDeLaManana(S);
  naufragio(S);
  S.demanda = elegirPonderado(S, CONFIG.demanda.pesos) + 1;
  S.hoy.lluvia = chance(S, factorEstacion(hoy.estacion, "lluvia"));
  decir(S, CLIMA[S.hoy.lluvia ? "lluvia" : "seco"][S.demanda - 1], "clima");
  if (esDiaDeBarco(S)) {
    decir(S, "Hoy se espera el barco de suministros." + (S.muelle.length ? ` ${lista(S.muelle.map((r) => r.nombre))} ${S.muelle.length > 1 ? "siguen" : "sigue"} en el muelle, mirando el horizonte.` : ""), "bueno");
  }
  generarLlegadas(S);
  S.fase = "parte";
  return S;
}
function decirFecha(S) {
  const K = CONFIG.calendario, f = fecha(S.dia);
  const anio = f.anio > 1 ? `Año ${f.anio}. ` : "";
  decir(S, anio + (esFinDeAnio(S.dia) ? `Semana ${f.semana}: el último día del año. ${mayuscula(ESTACION[f.estacion])}.` : `Semana ${f.semana}, día ${f.diaSemana} de ${K.diasPorSemana}. ${mayuscula(ESTACION[f.estacion])}.`), "clima");
  if (S.dia > 1 && fecha(S.dia - 1).estacion !== f.estacion) decir(S, `${EMPIEZA_ESTACION[f.estacion]} ${efectosEstacion(f.estacion)}`, "clima");
}
var mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
function efectosEstacion(e) {
  const agua = factorEstacion(e, "agua"), pesca = factorEstacion(e, "pesca"), bayas = factorEstacion(e, "bayas"), p = [];
  if (agua !== 1) p.push(`recoger agua rinde ×${coma(agua)}`);
  if (pesca !== 1) p.push(`la pesca, ×${coma(pesca)}`);
  if (bayas <= 0) p.push("no hay bayas");
  else if (bayas !== 1) p.push(`las bayas, ×${coma(bayas)}`);
  if (!p.length) return "El agua, la pesca y las bayas rinden lo de siempre.";
  return mayuscula(p.length > 1 ? p.slice(0, -1).join("; ") + " y " + p[p.length - 1] : p[0]) + ".";
}
function rendimientoAccion(S, que) {
  const A = CONFIG.acciones;
  const base = que === "agua" ? A.agua.agua * (S.hoy.lluvia ? A.agua.factorLluvia : 1) : A.pescar.comida * (S.hoy.bancoPeces ? CONFIG.eventos.banco.factor : 1);
  const factor = factorEstacion(fecha(S.dia).estacion, que === "agua" ? "agua" : "pesca");
  const valor = base * factor, entero = Math.round(valor);
  if (Math.abs(valor - entero) < 1e-9) return { valor: entero, min: entero, max: entero, factor };
  return { valor, min: Math.floor(valor), max: Math.floor(valor) + 1, factor };
}
function rendimientoEstacion(S, que) {
  const r = rendimientoAccion(S, que);
  return r.min === r.max ? r.min : redondeoAzar(S, r.valor);
}
function costeApagada(S) {
  const t = CONFIG.luz.repApagada;
  return t[Math.min(S.apagadasCapitulo, t.length - 1)];
}
function naufragio(S) {
  const Nf = CONFIG.naufragio;
  if (!S.apagadaAnoche) return;
  S.apagadaAnoche = false;
  if (!chance(S, Nf.prob)) return;
  const n = rInt(S, Nf.materialesMin, Nf.materialesMax);
  S.materiales += n;
  decir(S, pick(S, [
    `La marea ha dejado tablones, cabos y media chalupa entre las rocas. Anoche, sin luz, alguien no vio los bajos. Recoges lo que sirve: +${n} de materiales.`,
    `Al alba la cala está llena de madera rota y lona empapada. Un barco buscó el faro y no lo encontró. Aprovechas lo que flota: +${n} de materiales.`,
    `Un casco abierto contra los bajos, a media milla. En cubierta ya no se mueve nadie. La corriente te trae sus restos: +${n} de materiales.`
  ]), "evento");
  cambiarRep(S, Nf.rep);
  S.stats.naufragios++;
  decir(S, `Antes del mediodía la Compañía ya lo sabe: un barco perdido en tu tramo de costa, con el faro apagado. Lo apuntan a tu nombre: ${sig(Nf.rep)} de reputación.`, "malo");
  if (chance(S, Nf.probSuperviviente)) {
    const r = crearRefugiado(S, { sano: true });
    r.naufrago = true;
    S.llegadas.push(r);
    decir(S, `Entre los restos, agarrad${ao(r)} a un madero, alguien respira todavía. Pide entrar.`, "evento");
  }
}
function cierreTransformado(S, z, victima) {
  const capaces = S.refugiados.filter((r) => r.tipo !== "nino" && !r.cuarentena && !r.herido && r !== victima && !(r.mordido && r.turnos <= 0));
  const modos = ["guardian"];
  if (capaces.length >= 1) modos.push("uno");
  if (capaces.length >= 2) modos.push("varios");
  const pron = z.g === "f" ? "ella" : "él";
  switch (pick(S, modos)) {
    case "uno": {
      const k = pick(S, capaces);
      return pick(S, [
        `${k.nombre} estaba despiert${ao(k)}: ${le(z)} tumbó con la barra de la puerta antes de que llegara a la escalera. No ha soltado la barra desde entonces.`,
        `${k.nombre} ${le(z)} esperó detrás de la puerta con el hacha de la leña. Un solo golpe. Luego se sentó en el suelo y no dijo nada.`
      ]);
    }
    case "varios": {
      const nombres = lista(capaces.slice(0, 3).map((r) => r.nombre));
      return pick(S, [
        `Entre ${nombres} ${le(z)} acorralaron contra el fogón y acabaron con ${pron} a golpes de remo. Nadie ha dicho una palabra desde entonces.`,
        `${nombres} ${le(z)} sujetaron contra el suelo hasta que alguien encontró el martillo. Lo hicieron entre todos, para que no pesara sobre nadie.`
      ]);
    }
    default:
      return pick(S, [
        `Bajaste tú, con el hacha de incendios. ${z.nombre} ya no te conocía. Dos golpes; ${le(z)} enterraste al alba, lejos del aljibe.`,
        `Tuviste que bajar tú, con el hacha de incendios, y acabar con ${pron} al pie de la escalera. Las manos te han temblado toda la mañana.`
      ]);
  }
}
function parteDeLaManana(S) {
  const B = CONFIG.mordedura, M = CONFIG.moral;
  for (const z of S.muelle.filter((r) => r.mordido && r.turnos <= 0)) {
    S.muelle.splice(S.muelle.indexOf(z), 1);
    S.stats.muertos++;
    S.stats.transformaciones++;
    decir(S, `En la caseta del muelle, ${z.nombre} se transformó durante la noche. Al alba seguía arañando la puerta por dentro. Bajaste tú, con el hacha de incendios${S.muelle.length ? "; los demás del muelle miraban desde las rocas" : ""}.`, "malo");
  }
  for (const z of S.refugiados.filter((r) => r.mordido && r.turnos <= 0)) {
    if (S.refugiados.indexOf(z) < 0) continue;
    quitar(S, z);
    S.stats.muertos++;
    S.stats.transformaciones++;
    if (z.cuarentena) {
      decir(S, `De madrugada, golpes en el cuarto cerrado. ${z.nombre} ya no era ${z.nombre}. La puerta aguantó hasta el alba; entonces abriste tú, con el hacha de incendios. Fue rápido.`, "malo");
      moralTodos(S, B.moralTransformacionCuarentena, `una noche entera oyendo a ${z.nombre} al otro lado de la puerta`);
      continue;
    }
    const origen = z.confirmado === "mordedura" ? "Todos sabíais que iba a pasar." : z.vendaje ? "Lo del vendaje era mentira." : "La fiebre no era un catarro.";
    const otros = S.refugiados.filter((r) => !r.cuarentena && !(r.mordido && r.turnos <= 0));
    if (!otros.length) {
      decir(S, `${z.nombre} se transformó a solas, en la oscuridad. ${origen} ${cierreTransformado(S, z, null)}`, "malo");
      moralTodos(S, B.moralTransformacion, `${z.nombre} se transformó dentro`);
      continue;
    }
    const v = pick(S, otros);
    const muere = chance(S, B.probMatar);
    if (muere) {
      quitar(S, v);
      S.stats.muertos++;
      decir(S, `${z.nombre} se levantó en mitad de la noche. ${origen} ${v.nombre} dormía al lado: no llegó a gritar. ${cierreTransformado(S, z, v)}`, "malo");
    } else {
      decir(S, `${z.nombre} se transformó mientras dormían. ${origen} ${v.nombre} se ${le(z)} quitó de encima con una silla, pero tarde: lleva los dientes marcados en ${pick(S, ZONAS)}. ${cierreTransformado(S, z, v)}`, "malo");
    }
    moralTodos(S, B.moralTransformacion, `${z.nombre} se transformó dentro`);
    if (!muere) morder(S, v);
  }
  for (const r of S.refugiados.slice()) {
    if (!r.herido) continue;
    r.diasHerido++;
    if (r.diasHerido > CONFIG.heridas.diasParaMorir) {
      quitar(S, r);
      S.stats.muertos++;
      decir(S, `${r.nombre} no ha despertado. La herida olía mal desde ayer. Nadie quiere su manta.`, "malo");
      moralTodos(S, M.verMorir, `la muerte de ${r.nombre}`);
    }
  }
  for (const r of S.refugiados.slice()) {
    if (r.tipo === "nino" || r.herido || r.cuarentena) continue;
    if (r.moral < M.umbralMarcha && chance(S, M.probMarcha)) {
      quitar(S, r);
      S.stats.marchados++;
      const conStock = Object.keys(CONFIG.barco.precios).filter((k) => S[k] > 0);
      if (conStock.length && chance(S, M.probRoboAlMarchar)) {
        const rec = pick(S, conStock);
        const n = Math.min(S[rec], enBalas(rec, rInt(S, M.roboMin, M.roboMax)));
        S[rec] -= n;
        decir(S, `${r.nombre} se ha ido antes del alba, con la moral por los suelos. ${n === 1 ? "Falta" : "Faltan"} ${cuanto(rec, n)}. No dejó nota.`, "malo");
      } else {
        decir(S, `La cama de ${r.nombre} está hecha. Se fue caminando hacia tierra, con la moral por los suelos. Nadie ${le(r)} oyó salir.`, "malo");
      }
    }
  }
  for (const r of S.refugiados) {
    if (r.gripe > 0) {
      r.gripe--;
      if (r.gripe === 0 && !tieneFiebre(r)) decir(S, `A ${r.nombre} le ha bajado la fiebre. Parece que era un catarro.`, "bueno");
    }
    if (r.vendaje && !r.mordido) {
      r.diasVendaje--;
      if (r.diasVendaje <= 0) {
        r.vendaje = false;
        r.confirmado = "limpio";
        decir(S, `${r.nombre} se ha quitado el vendaje. Costra limpia. Era verdad.`, "bueno");
      }
    }
  }
}
function probLlegadas(S) {
  const L = CONFIG.llegadas;
  const p1 = Math.max(L.minimo, L.probUno - L.reduccionPorCapitulo * (S.capitulo - 1));
  return { uno: p1, dos: L.probDos * (p1 / L.probUno) };
}
function generarLlegadas(S) {
  const p = probLlegadas(S);
  const x = rand(S);
  const n = x < p.dos ? 2 : x < p.dos + p.uno ? 1 : 0;
  for (let i = 0; i < n; i++) S.llegadas.push(crearRefugiado(S));
}
function continuarParte(S) {
  if (S.fase !== "parte") return S;
  return siguienteLlegada(S);
}
function siguienteLlegada(S) {
  if (S.llegadas.length) {
    S.fase = "llegadas";
    return S;
  }
  return tirarEvento(S);
}
function esDiaDeBarco(S) {
  return S.dia >= S.barcoDia;
}
function penaRechazo(S, r) {
  const M = CONFIG.moral;
  const pen = r.tipo === "nino" ? M.rechazarNino : M.rechazar;
  return !esDiaDeBarco(S) && camasLibres(S) <= 0 ? Math.round(pen * M.factorRechazoSinCamas) : pen;
}
function resolverLlegada(S, acoger) {
  const r = S.llegadas[0];
  if (S.fase !== "llegadas" || !r) return false;
  const alMuelle = esDiaDeBarco(S);
  if (acoger) {
    if (!alMuelle && camasLibres(S) <= 0) return false;
    S.llegadas.shift();
    S.stats.acogidos++;
    if (alMuelle) {
      S.muelle.push(r);
      decir(S, `${r.nombre}${r.vendaje ? `, con su vendaje en ${r.zona},` : ""} se sienta en el muelle, de cara al mar, a esperar el barco. No pide cama ni plato.`);
    } else {
      S.refugiados.push(r);
      decir(S, r.vendaje ? `${r.nombre} entra. Lleva un vendaje en ${r.zona}; dice que es por ${r.excusa}.` : `${r.nombre}, ${presentacion(r)}, cruza la puerta. Deja el hatillo junto a una cama.`);
    }
  } else {
    const pen = penaRechazo(S, r);
    S.llegadas.shift();
    S.stats.rechazados++;
    decir(S, r.tipo === "nino" ? `Le dices a ${r.nombre} que no. Tiene ocho años, quizá nueve. Se queda mirando la puerta cerrada.${S.refugiados.length ? " Dentro nadie dice nada." : ""}` : `${r.nombre} asiente despacio y vuelve por donde vino.${S.refugiados.length ? " Los de dentro lo han visto." : ""}`, "malo");
    moralTodos(S, pen, r.tipo === "nino" ? `le cerraste la puerta a ${r.nombre}, ${r.g === "f" ? "una niña" : "un niño"}` : `rechazaste a ${r.nombre}`);
  }
  siguienteLlegada(S);
  return true;
}
function hacerSitio(S, id) {
  const nuevo = S.llegadas[0], viejo = porId(S, id);
  if (S.fase !== "llegadas" || !nuevo || !viejo || esDiaDeBarco(S) || camasLibres(S) > 0) return false;
  echar(S, id);
  return resolverLlegada(S, true);
}
function empezarDia(S) {
  const A = CONFIG.acciones.rebuscar;
  S.acciones = CONFIG.guardian.acciones - (S.guardian.heridoDias > 0 ? A.accionesPerdidas : 0);
  S.accionesDia = S.acciones;
  if (S.guardian.heridoDias > 0) S.guardian.heridoDias--;
  S.luz = Math.min(S.luz, nivelMaximo(S));
  S.fase = "dia";
  revisarTareas(S);
  return S;
}
function nivelMaximo(S) {
  const L = CONFIG.luz;
  let max = L.niveles.length - 1;
  if (S.lampara <= 0) max = L.nivelMaxLamparaRota;
  else if (S.lampara < L.umbralLamparaLimitada) max = L.nivelMaxLamparaLimitada;
  while (max > 0 && L.niveles[max].combustible > S.combustible) max--;
  return max;
}
function fijarLuz(S, nivel) {
  S.luz = clamp(Math.round(nivel), 0, nivelMaximo(S));
  return S.luz;
}
function puedeActuar(S) {
  return S.fase === "dia" && S.acciones > 0 && !S.fin;
}
function accionReparar(S, estructura) {
  const A = CONFIG.acciones.reparar;
  if (!puedeActuar(S) || !(estructura in ESTRUCTURA)) return false;
  if (S.materiales < A.materiales || S[estructura] >= CONFIG.limites.estructura) return false;
  S.materiales -= A.materiales;
  S.acciones--;
  S[estructura] = Math.min(CONFIG.limites.estructura, S[estructura] + A.puntos);
  decir(S, `Clavas tablones en ${ESTRUCTURA[estructura]} hasta que te sangran los nudillos. +${A.puntos}.`);
  return true;
}
function accionLampara(S) {
  const A = CONFIG.acciones.lampara;
  if (!puedeActuar(S) || S.materiales < A.materiales || S.lampara >= CONFIG.limites.lampara) return false;
  S.materiales -= A.materiales;
  S.acciones--;
  S.lampara = Math.min(CONFIG.limites.lampara, S.lampara + A.puntos);
  decir(S, `Limpias la lente, cambias la mecha, engrasas el giro. La lámpara: +${A.puntos}.`);
  return true;
}
function accionPescar(S) {
  if (!puedeActuar(S)) return false;
  const n = rendimientoEstacion(S, "pescar");
  S.comida += n;
  S.acciones--;
  decir(S, S.hoy.bancoPeces ? `Los peces casi saltan al cubo. +${n} de comida.` : S.hoy.lluvia ? `Dos horas de caña bajo la lluvia, calado hasta los huesos. +${n} de comida.` : `Dos horas de caña en las rocas. +${n} de comida.`);
  return true;
}
function accionAgua(S) {
  if (!puedeActuar(S)) return false;
  const n = rendimientoEstacion(S, "agua");
  S.agua += n;
  S.acciones--;
  decir(S, S.hoy.lluvia ? `Pones todos los cubos bajo el canalón. +${n} de agua.` : `Vacías el aljibe y filtras lo que queda. +${n} de agua.`);
  return true;
}
function accionRebuscar(S) {
  if (!puedeActuar(S)) return false;
  const A = CONFIG.acciones.rebuscar;
  const rec = pick(S, A.recursos), n = enBalas(rec, rInt(S, A.min, A.max));
  S[rec] += n;
  S.acciones--;
  let t = `Cruzas el istmo con la marea baja. Vuelves con ${cuanto(rec, n)}.`;
  if (chance(S, A.probHerida)) {
    S.guardian.heridoDias = A.diasHerido;
    t += ` Y con un tobillo abierto: ${A.diasHerido} días con una acción menos.`;
    decir(S, t, "malo");
  } else decir(S, t);
  return true;
}
function accionHablar(S, id) {
  const r = porId(S, id), A = CONFIG.acciones.hablar;
  if (!puedeActuar(S) || !r) return false;
  S.acciones--;
  cambiarConfianza(r, A.confianza);
  const cierre = () => {
    moralGrupo(S, [r], A.moral, `has hablado con ${r.g === "f" ? "ella" : "él"} (confianza ${sig(A.confianza)})`);
    return true;
  };
  if (chance(S, A.probSecreto)) {
    if (r.vendaje && !r.confirmado) {
      if (r.mordido) {
        r.confirmado = "mordedura";
        decir(S, `${r.nombre} calla mucho rato. Luego se sube la manga. Son dientes. «No me eches de noche», dice.`, "malo");
      } else {
        r.confirmado = "limpio";
        decir(S, `${r.nombre} se quita el vendaje para que lo veas: fue ${r.excusa}, de verdad. Se ríe por primera vez.`, "bueno");
      }
      return cierre();
    }
    if (!r.secretoVisto) {
      r.secretoVisto = true;
      decir(S, `Hablas con ${r.nombre} un buen rato${r.cuarentena ? ", a través de la puerta" : ""}. ${r.secreto}`);
      return cierre();
    }
  }
  decir(S, pick(S, r.cuarentena ? [
    `Hablas con ${r.nombre} a través de la puerta cerrada. Contesta. Con eso basta por hoy.`,
    `Te sientas en el suelo, al otro lado de la puerta de ${r.nombre}. Le cuentas cómo está el mar.`
  ] : r.tipo === "nino" ? [
    `Le enseñas a ${r.nombre} cómo gira la lente. Pregunta si la luz llega hasta su casa.`,
    `${r.nombre} te cuenta cómo se llamaba su gato. Tú escuchas. Con eso basta.`,
    `Le tallas a ${r.nombre} un barco con un trozo de corcho. Lo guarda sin decir nada.`
  ] : [
    `Te sientas un rato con ${r.nombre}. Habláis del mar, que es hablar de todo.`,
    `${r.nombre} te cuenta cómo era su calle. Tú escuchas. Con eso basta.`,
    `Compartes tu tabaco con ${r.nombre}. No hace falta decir mucho.`
  ]));
  return cierre();
}

// src/core/auto.ts
function autoOpcionEvento(S) {
  const e = S.evento;
  if (!e.decision) return 0;
  switch (e.id) {
    case "herido":
      return e.opciones[0].off ? 2 : 0;
    case "fiebre":
      return 0;
    case "robo":
      return e.opciones.length - 1;
    case "pelea":
      return 2;
    default:
      return 0;
  }
}
function nivelEstrategia(S, estrategia) {
  const A = CONFIG.sim.adaptativa;
  if (typeof estrategia === "number") return estrategia;
  if (estrategia === "ciclo") return S.noches % (A.cicloEncendidas + A.cicloApagadas) < A.cicloEncendidas ? A.cicloNivel : 0;
  return S.demanda;
}
function nivelCompra(estrategia) {
  return typeof estrategia === "number" ? estrategia : CONFIG.sim.adaptativa.nivelCompra;
}
function nombreEstrategia(estrategia) {
  const A = CONFIG.sim.adaptativa;
  if (typeof estrategia === "number") return `Luz ${estrategia} (${CONFIG.luz.niveles[estrategia].nombre})`;
  if (estrategia === "demanda") return "Luz = demanda";
  if (estrategia === "demandaApaga") return `Demanda; apaga si previsión > defensa + ${A.margenApagar}`;
  if (estrategia === "ciclo") return `${CONFIG.luz.niveles[A.cicloNivel].nombre} ${A.cicloEncendidas} noches, apagada ${A.cicloApagadas}`;
  return String(estrategia);
}
function autoDia(S, estrategia) {
  const A = CONFIG.sim.adaptativa;
  const nivel = nivelEstrategia(S, estrategia);
  autoGuardian(S, nivel);
  fijarLuz(S, nivel);
  autoTareas(S);
  if (estrategia === "demandaApaga" && S.luz > 0) {
    const pv = prevision(S, S.luz);
    if (pv.max - pv.defensa > A.margenApagar && (!A.evitarDespido || S.reputacion + costeApagada(S) + CONFIG.naufragio.rep > 0)) {
      fijarLuz(S, 0);
      autoTareas(S);
    }
  }
}
function autoGuardian(S, nivel) {
  const K = CONFIG.sim;
  for (const r of S.refugiados.slice()) {
    if (r.confirmado === "mordedura") {
      echar(S, r.id);
      continue;
    }
    ponerCuarentena(S, r.id, tieneFiebre(r));
  }
  for (const r of S.refugiados) if (r.herido && r.diasHerido >= K.medicinaDia && S.medicinas > 0) curarConMedicina(S, r.id);
  let tope = 12;
  while (S.acciones > 0 && tope-- > 0) {
    const bocas = personas(S);
    const debil = estructuraMasDebil(S);
    let ok;
    if (S.agua < bocas * K.reservaDias) ok = accionAgua(S);
    else if (S.comida < bocas * K.reservaDias) ok = accionPescar(S);
    else if (nivel > 0 && S.lampara < K.lamparaMin && S.materiales >= CONFIG.acciones.lampara.materiales) ok = accionLampara(S);
    else if (debil && S[debil] < K.repararBajo && S.materiales >= CONFIG.acciones.reparar.materiales) ok = accionReparar(S, debil);
    else if (debil && S[debil] < K.rebuscarBajo && S.materiales < CONFIG.acciones.reparar.materiales) ok = accionRebuscar(S);
    else ok = S.agua <= S.comida ? accionAgua(S) : accionPescar(S);
    if (!ok) break;
  }
}
function autoTareas(S) {
  const K = CONFIG.sim, T = CONFIG.tareas;
  const libres = S.refugiados.filter(puedeTrabajar);
  for (const r of libres) asignarTarea(S, r.id, "pescar");
  if (S.refugiados.some((r) => r.herido)) {
    const sanador = libres.filter((r) => exp(r).curas).sort((a, b) => exp(b).curas - exp(a).curas)[0];
    if (sanador) {
      asignarTarea(S, sanador.id, "curar");
      libres.splice(libres.indexOf(sanador), 1);
    }
  }
  const rango = (r) => r.exp === "combatiente" ? 0 : r.exp === "ninguna" ? 1 : exp(r).exclusiva ? 3 : 2;
  libres.sort((a, b) => rango(a) - rango(b) || valorDefensa(b) - valorDefensa(a));
  const objetivo = prevision(S, S.luz).max;
  while (libres.length && calcularDefensa(S, null).total < objetivo) asignarTarea(S, libres.shift().id, "defender");
  let mat = S.materiales, mun = S.municion - defensores(S).length * balasMedia(), cocina = false, refuerzos = S.refuerzos;
  let aguaPrevista = S.agua;
  const estacion = fecha(S.dia).estacion;
  const aguaMinima = personas(S) * K.aguaTareaDias, aguaTarea = T.agua.agua * (S.hoy.lluvia ? T.agua.factorLluvia : 1) * factorEstacion(estacion, "agua");
  const bayasTarea = T.bayas.comida * CONFIG.experiencias.recolector.factor * factorEstacion(estacion, "bayas");
  const pescaTarea = T.pescar.comida * (S.hoy.bancoPeces ? CONFIG.eventos.banco.factor : 1) * factorEstacion(estacion, "pesca");
  for (const r of libres) {
    const debil = estructuraMasDebil(S);
    const hayQueReparar = debil && S[debil] < K.repararTarea;
    let t = "pescar";
    if (r.moral < K.descansarMoral) t = "descansar";
    else switch (r.exp) {
      case "cazador":
        if (mun > K.cazarMunicionMin) {
          t = "cazar";
          mun -= balasMedia();
        }
        break;
      case "cocinero":
        if (!cocina && personas(S) >= K.cocinarPersonasMin) {
          t = "cocinar";
          cocina = true;
        }
        break;
      case "comico":
        t = "animar";
        break;
      case "mecanico":
        if (S.lampara < K.lamparaTarea && mat >= T.lampara.materiales) {
          t = "lampara";
          mat -= T.lampara.materiales;
        }
        break;
      case "carpintero":
        if (refuerzos < CONFIG.defensa.maxRefuerzos && mat >= T.reforzar.materiales) {
          t = "reforzar";
          mat -= T.reforzar.materiales;
          refuerzos++;
        }
        break;
      case "chatarrero":
        t = "rebuscar";
        break;
      case "recolector":
        if (bayasTarea > 0 && bayasTarea >= pescaTarea) t = "bayas";
        break;
    }
    if (t === "pescar" && r.exp !== "pescador" && aguaPrevista < aguaMinima) {
      t = "agua";
      aguaPrevista += aguaTarea * eficacia(r);
    } else if (t === "pescar" && r.exp !== "pescador" && hayQueReparar && mat >= T.reparar.materiales) {
      t = "reparar";
      mat -= T.reparar.materiales;
    }
    asignarTarea(S, r.id, t);
  }
}
function autoBarco(S, estrategia, retener) {
  const K = CONFIG.sim.compra, D = CONFIG.barco.defensa, nivel = nivelCompra(estrategia);
  if (S.barco.paso === 1) {
    if (retener) {
      for (const r of S.refugiados.slice()) if (r.tipo !== "nino" && !r.mordido) pedirQuedarse(S, r.id, S.comida >= CONFIG.barco.ofertaComida + 4 ? "comida" : null);
    }
    embarcar(S);
  }
  const objetivos = [
    ["combustible", nivel * K.combustibleNochesPorNivel + K.combustibleMargen],
    ["comida", K.comida],
    ["agua", K.agua],
    ["municion", K.municion],
    ["materiales", K.materiales]
  ];
  for (const o of objetivos) while (S[o[0]] < o[1] && comprar(S, o[0], 1)) {
  }
  while (S.dinero >= D.refuerzo.precio && comprarDefensa(S, "refuerzo")) {
  }
  const pv = prevision(S, Math.max(1, Math.min(nivel, nivelMaximo(S))));
  if (!S.guardia && pv.max > pv.defensa) comprarDefensa(S, "guardia");
  zarpar(S);
}
function autoPaso(S, estrategia, retener) {
  switch (S.fase) {
    case "inicio":
    case "noche":
      morning(S);
      break;
    case "parte":
      continuarParte(S);
      break;
    case "llegadas":
      resolverLlegada(S, esDiaDeBarco(S) || camasLibres(S) > 0);
      break;
    case "evento":
      elegirEvento(S, autoOpcionEvento(S));
      break;
    case "barco":
      autoBarco(S, estrategia, retener);
      break;
    case "dia":
      autoDia(S, estrategia);
      night(S);
      break;
    default:
      return false;
  }
  return true;
}
function simularPartida(estrategia, semilla, maxDias, retener, modo = "infinito") {
  const S = newGame(semilla, modo);
  S.mudo = true;
  let tope = maxDias * 60;
  while (!S.fin && S.noches < maxDias && tope-- > 0) if (!autoPaso(S, estrategia, retener)) tope = 0;
  return {
    dias: S.noches,
    ultimoDia: S.dia,
    causa: S.fin ? S.fin.causa : "limite",
    dinero: S.dinero,
    ganado: S.stats.ganado,
    puntos: puntuacion(S),
    adultos: S.stats.adultosEmbarcados,
    ninos: S.stats.ninosEmbarcados,
    noches: S.diario.length,
    apagadas: S.stats.nochesApagada,
    naufragios: S.stats.naufragios,
    transformaciones: S.stats.transformaciones,
    reputacion: S.reputacion
  };
}
function runSim(opciones) {
  const K = Object.assign({}, CONFIG.sim, opciones || {});
  const filas = [];
  for (const estrategia of K.estrategias) {
    const res = [];
    for (let i = 0; i < K.partidas; i++) res.push(simularPartida(estrategia, K.semillaBase + i, K.maxDias, K.retenerAdultos));
    const dias = res.map((r) => r.dias).sort((a, b) => a - b);
    const media = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const suma = (a) => a.reduce((x, y) => x + y, 0);
    const pct2 = (c) => Math.round(100 * res.filter((r) => c.indexOf(r.causa) >= 0).length / res.length);
    const n = dias.length, noches = suma(res.map((r) => r.noches));
    filas.push({
      estrategia: nombreEstrategia(estrategia),
      mediaDias: +media(dias).toFixed(1),
      mediana: n % 2 ? dias[(n - 1) / 2] : (dias[n / 2 - 1] + dias[n / 2]) / 2,
      pctTorre: pct2(["torre"]),
      pctDespido: pct2(["despido"]),
      pctHambre: pct2(["hambre", "sed"]),
      pctLimite: pct2(["limite"]),
      dineroGanado: +media(res.map((r) => r.ganado)).toFixed(1),
      dineroPorNoche: noches ? +(suma(res.map((r) => r.ganado)) / noches).toFixed(1) : 0,
      dineroFinal: +media(res.map((r) => r.dinero)).toFixed(1),
      pctApagadas: noches ? Math.round(100 * suma(res.map((r) => r.apagadas)) / noches) : 0,
      repFinal: +media(res.map((r) => r.reputacion)).toFixed(1),
      puntos: +media(res.map((r) => r.puntos)).toFixed(1)
    });
  }
  return filas;
}
function runSimCampana(opciones) {
  const K = Object.assign({}, CONFIG.sim, opciones || {}), C = CONFIG.calendario;
  const estaciones = Object.keys(C.estaciones).sort((a, b) => C.estaciones[a][0] - C.estaciones[b][0]);
  const filas = [];
  for (const estrategia of K.estrategias) {
    const res = [];
    for (let i = 0; i < K.partidas; i++) res.push(simularPartida(estrategia, K.semillaBase + i, C.diasPorAnio, K.retenerAdultos, "campana"));
    const pct2 = (si) => Math.round(100 * res.filter(si).length / res.length);
    const llega = (e) => pct2((r) => estaciones.indexOf(fecha(r.ultimoDia).estacion) >= estaciones.indexOf(e));
    filas.push({
      estrategia: nombreEstrategia(estrategia),
      mediaDias: +(res.reduce((a, r) => a + r.dias, 0) / res.length).toFixed(1),
      pctPrimavera: llega("primavera"),
      pctVerano: llega("verano"),
      pctOtono: llega("otono"),
      pctInvierno: llega("invierno"),
      pctContrato: pct2((r) => r.causa === "contrato"),
      pctTorre: pct2((r) => r.causa === "torre"),
      pctDespido: pct2((r) => r.causa === "despido"),
      pctHambre: pct2((r) => r.causa === "hambre" || r.causa === "sed")
    });
  }
  return filas;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  CONFIG,
  EVENTS,
  EXPERIENCIAS,
  ORDEN_TAREAS,
  TAREAS,
  accionAgua,
  accionHablar,
  accionLampara,
  accionPescar,
  accionRebuscar,
  accionReparar,
  asignarTarea,
  autoTareas,
  avisosDeTareas,
  calcularDefensa,
  camasLibres,
  colaDeTareas,
  comprar,
  comprarDefensa,
  continuarParte,
  costeApagada,
  curarConMedicina,
  describirTarea,
  diaDelBarco,
  echar,
  eficacia,
  elegirEvento,
  embarcar,
  empezarDia,
  esDiaDeBarco,
  esFinDeAnio,
  examinar,
  factorEstacion,
  fecha,
  fijarLuz,
  hacerSitio,
  herir,
  migrarHistorial,
  migrarPartida,
  morder,
  morning,
  motivoAccion,
  mulberry32,
  newGame,
  night,
  nivelMaximo,
  nombreEstrategia,
  notaDe,
  pedirQuedarse,
  penaRechazo,
  personas,
  plazasBarco,
  ponerCuarentena,
  prevision,
  puntuacion,
  rendimientoTarea,
  resolverLlegada,
  resolverTareas,
  resumenPartida,
  revisarTareas,
  runSim,
  runSimCampana,
  sanar,
  ship,
  simularPartida,
  tareaImposible,
  tareasDe,
  textoRendimiento,
  usarRng,
  versionAnterior,
  zarpar
});
