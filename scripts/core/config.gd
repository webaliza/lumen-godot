class_name Config
## ---------------------------- CONFIG ------------------------------
## Todas las cifras del juego. Igual que src/core/config.ts del núcleo web: las mismas claves, en el mismo orden y con los
## mismos valores (lo compara tools/comparar-godot.cjs, bloque 0).
##
## Es «static var» y no «const» porque el comparador cambia alguna cifra en memoria (CONFIG.horda.porDia), como hace el
## del repo web. Los números van escritos como en config.ts: los que allí no llevan decimales son aquí enteros (int), así
## que, al hacer cuentas con ellos, ninguna «/» sin Js.div o un float delante.

static var CONFIG: Dictionary = {
	"version": "0.5.1",
	# Las partidas guardadas con una versión compatible se ponen al día al cargarlas (migrarPartida): las de versionesSinBalas
	# multiplican su munición por balas.porUnidad; las anteriores a calendarioNuevo (v0.4.x) pasan al modo infinito, con su
	# semana y su barco según el calendario. claveGuardado es la clave de localStorage de la v0.4.x (de ahí se importa).
	# (En Godot no hay migración: estas cifras se conservan porque son parte de la CONFIG de la v0.5.1.)
	"claveGuardado": "lumen.partida.v041", "versionesCompatibles": ["0.4.1", "0.4.2", "0.4.3", "0.4.4", "0.4.5", "0.4.6", "0.5.0"],
	"calendarioNuevo": "0.5.0",
	"versionesSinBalas": ["0.4.1", "0.4.2", "0.4.3", "0.4.4"],
	# Dinero ×10 (v0.4.6): cambio de escala sin más (pagos, pasajes, oferta y precios van ya multiplicados aquí abajo).
	# Lo guardado con una versión anterior a "desde" (partidas e historial) multiplica su dinero por "factor" al cargarlo, una sola vez.
	"dineroNuevo": { "desde": "0.4.6", "factor": 10 },
	# Munición en balas (v0.4.5). Lo que antes era «1 de munición» son ahora porUnidad balas: el botín de rebuscar, los robos y
	# la tienda (que vende paquetes de porUnidad al precio de barco.precios.municion) van multiplicados por esa cifra.
	# Cada uso (un defensor que dispara una noche, una cacería) gasta entre gastoMin y gastoMax balas, al azar. Si quedan
	# menos de las que tocan se gastan las que haya; solo sirven (defensa con munición, salir a cazar) si quedaban al menos minimoUtil.
	"balas": { "porUnidad": 10, "gastoMin": 7, "gastoMax": 13, "minimoUtil": 5 },
	"historial": { "clave": "lumen.historial.v04", "archivo": "lumen-historial.json", "maxPartidas": 60 },
	"inicio": { "combustible": 20, "comida": 15, "agua": 15, "municion": 100, "materiales": 8, "medicinas": 1, "dinero": 100,
			"reputacion": 50, "vallas": 100, "puertas": 100, "torre": 100, "lampara": 100, "refugiadosAdultos": 1, "luz": 2 },
	# registro: líneas del diario que guarda la partida. 300 desde la v0.5.0 (antes, 260): cada mañana empieza ahora con la
	# línea de la fecha (una de cada doce), y con 260 el diario recordaba dos días menos que en la v0.4.6.
	"limites": { "reputacion": 100, "estructura": 100, "lampara": 100, "moral": 100, "confianza": 100, "registro": 300 },
	"camas": 6,
	"guardian": { "acciones": 3, "diasSinComerMuerte": 3, "diasSinBeberMuerte": 2 },
	"consumo": { "comidaPorPersona": 1, "aguaPorPersona": 1 },
	"luz": {
		"niveles": [
			{ "nombre": "Apagada", "combustible": 0, "pago": 0,  "atraccion": 0 },
			{ "nombre": "Baja",    "combustible": 1, "pago": 30,  "atraccion": 1.5 },
			{ "nombre": "Media",   "combustible": 2, "pago": 60,  "atraccion": 3 },
			{ "nombre": "Alta",    "combustible": 3, "pago": 100, "atraccion": 4 },
			{ "nombre": "Máxima",  "combustible": 4, "pago": 150, "atraccion": 5 }
		],
		# Coste de una noche a oscuras (v0.4.1; v0.4.2 lo dobla: −20/−30/−40): crece de barco a barco (1.ª, 2.ª, 3.ª y siguientes) y vuelve al principio cuando llega el barco.
		"repApagada": [-20, -30, -40], "repCumple": 2, "repNoCumple": -6, "factorPagoNoCumple": 0.5,
		"desgasteLamparaPorNivel": 2, "umbralLamparaLimitada": 50, "nivelMaxLamparaLimitada": 3, "nivelMaxLamparaRota": 0
	},
	"demanda": { "pesos": [0.40, 0.30, 0.20, 0.10], "max": 4 },
	# Calendario (v0.5.0): el año tiene 52 semanas de 7 días y una semana 53 de un solo día (el 365). El capítulo es la semana.
	# estaciones: de qué semana a qué semana va cada una, las dos incluidas.
	"calendario": { "diasPorSemana": 7, "diasPorAnio": 365,
			"estaciones": { "primavera": [1, 13], "verano": [14, 26], "otono": [27, 39], "invierno": [40, 53] } },
	# Lo que cambia cada estación (v0.5.0, cifras provisionales): lluvia = probabilidad de que llueva cada mañana (antes, 0,15
	# todo el año); agua, pesca y bayas = por cuánto se multiplica lo que rinden (agua y pesca: la acción del guardián y la
	# tarea; bayas: la tarea). Lo que no sale entero se redondea al azar (redondeoAzar).
	"estaciones": {
		"primavera": { "lluvia": 0.25, "agua": 1,   "pesca": 1,   "bayas": 1 },
		"verano":    { "lluvia": 0.05, "agua": 0.5, "pesca": 0.8, "bayas": 0.5 },
		"otono":     { "lluvia": 0.25, "agua": 1,   "pesca": 1,   "bayas": 1 },
		"invierno":  { "lluvia": 0.10, "agua": 0.5, "pesca": 0.5, "bayas": 0 }
	},
	# Con la luz apagada no hay asalto y la notoriedad se enfría más deprisa (v0.4).
	"notoriedad": { "retencion": 0.7, "retencionApagada": 0.4 },
	# Naufragio (v0.4): tras una noche a oscuras, restos en la orilla y, a veces, un superviviente.
	"naufragio": { "prob": 0.25, "materialesMin": 2, "materialesMax": 4, "probSuperviviente": 0.5, "rep": -5 },
	"horda": { "base": 2, "porDia": 0.3, "azarMin": 0.8, "azarMax": 1.2, "danoPorPunto": 5, "margenPrevision": 0.2 },
	"defensa": { "pasivaBase": 2, "vallasDivisor": 25, "pasivaMax": 6, "refuerzoPasiva": 2, "maxRefuerzos": 3, "guardia": 4,
			"probHeridaPuertas": 0.25 },
	"moral": { "inicioMin": 40, "inicioMax": 70, "confianzaInicio": 30, "eficaciaBase": 0.5, "eficaciaPorMoral": 0.005,
			"sinComida": -10, "sinAgua": -10, "asaltoConDano": -5, "verMorir": -15,
			"umbralMarcha": 20, "probMarcha": 0.5, "probRoboAlMarchar": 0.3, "roboMin": 2, "roboMax": 4,
			"echar": -10, "echarNino": -25, "echarMordido": 0,
			"rechazar": -5, "rechazarNino": -15, "factorRechazoSinCamas": 0.4 },
	"acciones": {
		"reparar":  { "puntos": 15, "materiales": 2 },
		"lampara":  { "puntos": 10, "materiales": 1 },
		"pescar":   { "comida": 3 },
		"agua":     { "agua": 3, "factorLluvia": 2 },
		"rebuscar": { "min": 2, "max": 5, "recursos": ["materiales", "municion", "combustible"], "probHerida": 0.2, "diasHerido": 2, "accionesPerdidas": 1 },
		"hablar":   { "moral": 15, "confianza": 10, "probSecreto": 0.3 }
	},
	"tareas": {
		"defender":  { "defensa": 2, "municion": 2 },
		"pescar":    { "comida": 2 },
		"agua":      { "agua": 2, "factorLluvia": 2 },   # v0.4.4: tarea común, sin riesgo; ninguna experiencia la dobla
		"bayas":     { "comida": 1 },
		"rebuscar":  { "min": 2, "max": 5, "recursos": ["materiales", "municion", "combustible"], "probHerida": 0.2 },
		"reparar":   { "puntos": 10, "materiales": 1 },
		"descansar": { "moral": 10 },
		"cazar":     { "comida": 5, "probHerida": 0.15 },   # las balas que gasta: CONFIG.balas
		"curar":     { "curasPorDefecto": 1 },
		"reforzar":  { "materiales": 6 },
		"animar":    { "moral": 8 },
		"lampara":   { "puntos": 20, "materiales": 1 },
		"cocinar":   { "ahorroComida": 0.25, "moral": 5 }
	},
	"tareasComunes": ["defender", "pescar", "agua", "bayas", "rebuscar", "reparar", "descansar"],
	# Tarea a la que pasa, al empezar el día, quien tenía asignada una que hoy no serviría de nada (v0.4.2).
	"tareaSiImposible": "descansar",
	# Experiencias (v0.3): "destaca" = tarea común que rinde ×factor; "exclusiva" = tarea que solo hace esa experiencia.
	"experiencias": {
		"pescador":    { "destaca": "pescar", "factor": 2 },
		"cazador":     { "exclusiva": "cazar" },
		"recolector":  { "destaca": "bayas", "factor": 2 },
		# autocura (v0.4): probabilidad diaria de curarse a sí mismo con la tarea «Curarse», sin medicina.
		"medico":      { "exclusiva": "curar", "curas": 2, "aciertoExamen": 0.9, "autocura": 1 },
		"enfermero":   { "exclusiva": "curar", "curas": 1, "aciertoExamen": 0.7, "autocura": 0.5 },
		"combatiente": { "destaca": "defender", "factor": 2, "municion": 3 },
		"chatarrero":  { "destaca": "rebuscar", "factor": 1.5, "sinRiesgo": true },
		"carpintero":  { "destaca": "reparar", "factor": 2, "exclusiva": "reforzar" },
		"comico":      { "exclusiva": "animar" },
		"mecanico":    { "exclusiva": "lampara", "factorDesgasteLampara": 0.5 },
		"cocinero":    { "exclusiva": "cocinar" },
		"ninguna":     {}
	},
	# Reparto al llegar: las que no aparecen aquí se reparten "resto" a partes iguales.
	"repartoExperiencias": { "ninguna": 0.25, "medico": 0.05, "comico": 0.05, "resto": 0.65 },
	"heridas": { "diasParaMorir": 3, "moral": -10 },
	# reduccionPorCapitulo (y eventos.hostilPorCapitulo): por capítulo, que desde la v0.5.0 es la semana del año en curso.
	"llegadas": { "probUno": 0.60, "probDos": 0.15, "reduccionPorCapitulo": 0.05, "minimo": 0.15, "probNino": 0.20,
			"probHeridaVisible": 0.35, "diasVendaje": 4 },
	"mordedura": { "probMentira": 0.12, "nochesMin": 1, "nochesMax": 3, "visperaFiebre": 1, "probMatar": 0.5,
			"moralTransformacion": -20, "moralTransformacionCuarentena": -5 },
	# cadaDias (v0.5.0): un barco por semana. Es solo la cifra: el día en que llega cada uno lo da el calendario (diaDelBarco:
	# el día 7 de cada semana y el 365). El barco sigue al calendario: ninguna regla lee cadaDias, y cambiarlo aquí no
	# cambiaría nada; lo que manda es calendario.diasPorSemana. Se conserva porque es parte de la CONFIG de la v0.5.0, y una
	# prueba del repo web (test/calendario.test.ts) exige que valga lo mismo que calendario.diasPorSemana, para que no diga otra cosa.
	# maxRetrasosPorCapitulo: retrasos que admite cada barco (el nombre viene de cuando el capítulo iba de barco a barco);
	# el que toca el último día del año no se retrasa.
	"barco": { "cadaDias": 7, "lote": { "combustible": 5, "comida": 5, "agua": 5 },
			"pasajeAdulto": { "dinero": 80, "rep": 3 }, "pasajeNino": { "dinero": 200, "rep": 6 },
			"probDescubrirMordido": 0.5, "repMordidoDescubierto": -15,
			"bonusOferta": 0.2, "ofertaComida": 3, "ofertaDinero": 50, "maxRetrasosPorCapitulo": 2,
			"precios": { "combustible": 20, "comida": 20, "agua": 10, "municion": 20, "materiales": 30, "medicinas": 40 },   # munición: por paquete de balas.porUnidad
			"defensa": { "refuerzo": { "precio": 250 }, "guardia": { "precio": 300 } } },
	"eventos": { "probBase": 0.5, "probHostilBase": 0.5, "hostilPorCapitulo": 0.05, "probHostilMax": 0.9,
			"niebla": { "demanda": 1 },
			"tormenta": { "retraso": 1 },
			"herido": { "moralAgradecido": 70, "confianzaAgradecido": 50 },
			"fiebre": { "diasMin": 1, "diasMax": 2 },
			"robo": { "min": 2, "max": 4, "minAdultos": 2, "probLadronDentro": 0.7, "aciertoMoral": -15, "aciertoConfianzaOtros": 5,
					"errorMoral": -20, "errorConfianza": -20, "errorMoralOtros": -5 },
			"horda": { "extra": 5 },
			"banco": { "factor": 2 },
			"grieta": { "lampara": -20 },
			"radio": { "nivel": 4, "factorPago": 2, "repFallo": -8 },
			"pelea": { "moral": -10, "favorMoral": 10, "favorConfianza": 10, "contraMoral": -10, "contraConfianza": -10, "neutralConfianza": -5 } },
	"puntuacion": { "porDia": 1, "porAdulto": 2, "porNino": 5 },
	# Estrategias: un número = luz fija; 'demanda' = la luz que piden esa noche; 'demandaApaga' = lo mismo, pero apaga
	# si la previsión máxima supera la defensa en más de margenApagar; 'ciclo' = cicloNivel durante cicloEncendidas noches y luego apagada.
	"sim": { "partidas": 100, "maxDias": 300, "estrategias": [1, 2, 3, 4, "demanda", "demandaApaga", "ciclo"], "semillaBase": 1000,
			"adaptativa": { "margenApagar": 4, "evitarDespido": true, "cicloNivel": 3, "cicloEncendidas": 4, "cicloApagadas": 1, "nivelCompra": 3 },
			"reservaDias": 2, "lamparaMin": 60, "repararBajo": 85, "rebuscarBajo": 70, "repararTarea": 92, "descansarMoral": 30, "medicinaDia": 2,
			"cazarMunicionMin": 30, "cocinarPersonasMin": 4, "lamparaTarea": 80,
			"aguaTareaDias": 2,   # v0.4.4: el autojugador manda gente a por agua mientras la reserva prevista no llegue a estos días
			"retenerAdultos": false,
			"compra": { "combustibleNochesPorNivel": 7, "combustibleMargen": 2, "comida": 10, "agua": 10, "municion": 100, "materiales": 12 } }
}
