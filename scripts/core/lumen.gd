class_name Lumen
## El núcleo de reglas de LUMEN, hacia fuera: los mismos nombres que exporta src/core/index.ts del núcleo web (menos
## versionAnterior, migrarPartida y migrarHistorial: en Godot no hay partidas antiguas que migrar).
## Se va llenando tarea a tarea; portadas() dice qué nombres de index.ts están ya aquí.
##
## Los datos (CONFIG, EXPERIENCIAS, TAREAS) son los mismos diccionarios que usa el núcleo por dentro, no copias: lo que
## se cambie en Lumen.CONFIG lo ven las reglas, como con el «export { CONFIG }» de TypeScript.


## Los nombres de index.ts que ya están portados, en el orden de index.ts.
static func portadas() -> PackedStringArray:
	return PackedStringArray([
		"CONFIG",
		"EXPERIENCIAS", "TAREAS",
		"usarRng", "mulberry32",
		"fecha", "diaDelBarco", "factorEstacion", "esFinDeAnio",
		"tareasDe", "describirTarea", "rendimientoTarea", "textoRendimiento", "notaDe", "personas", "camasLibres", "eficacia",
		"examinar", "echar", "asignarTarea", "herir", "sanar", "morder", "ponerCuarentena", "curarConMedicina",
		"newGame", "puntuacion", "resumenPartida",
		"morning", "continuarParte", "resolverLlegada", "hacerSitio", "esDiaDeBarco", "penaRechazo", "costeApagada",
		"empezarDia", "nivelMaximo", "fijarLuz", "accionReparar", "accionLampara", "accionPescar", "accionAgua", "accionRebuscar", "accionHablar",
		"EVENTS", "elegirEvento",
	])


# ------------------------------ config y textos ------------------------------

static var CONFIG: Dictionary:
	get: return Config.CONFIG

static var EXPERIENCIAS: Dictionary:
	get: return Textos.EXPERIENCIAS

static var TAREAS: Dictionary:
	get: return Textos.TAREAS


# ------------------------------ azar ------------------------------

static func usarRng(fn: Variant = null) -> void:
	Azar.usarRng(fn)


static func mulberry32(semilla: int) -> Callable:
	return Azar.mulberry32(semilla)


# ------------------------------ calendario ------------------------------

static func fecha(dia: int) -> Dictionary:
	return Calendario.fecha(dia)


static func diaDelBarco(dia: int) -> int:
	return Calendario.diaDelBarco(dia)


static func factorEstacion(e: String, que: String) -> float:
	return Calendario.factorEstacion(e, que)


static func esFinDeAnio(dia: int) -> bool:
	return Calendario.esFinDeAnio(dia)


# ------------------------------ refugiados ------------------------------
# r es el Dictionary de un refugiado; las que en TypeScript no reciben el estado tampoco lo reciben aquí.

static func tareasDe(r: Dictionary) -> Array:
	return Refugiados.tareasDe(r)


static func describirTarea(t: Variant, r: Variant = null) -> String:
	return Refugiados.describirTarea(t, r)


static func rendimientoTarea(S: Dictionary, r: Dictionary, t: Variant) -> Dictionary:
	return Refugiados.rendimientoTarea(S, r, t)


static func textoRendimiento(S: Dictionary, r: Dictionary, t: Variant) -> String:
	return Refugiados.textoRendimiento(S, r, t)


static func notaDe(r: Dictionary) -> String:
	return Refugiados.notaDe(r)


static func personas(S: Dictionary) -> int:
	return Refugiados.personas(S)


static func camasLibres(S: Dictionary) -> int:
	return Refugiados.camasLibres(S)


static func eficacia(r: Dictionary) -> float:
	return Refugiados.eficacia(r)


static func examinar(S: Dictionary, r: Variant) -> bool:
	return Refugiados.examinar(S, r)


static func echar(S: Dictionary, id: Variant) -> bool:
	return Refugiados.echar(S, id)


static func asignarTarea(S: Dictionary, id: Variant, tarea: Variant) -> bool:
	return Refugiados.asignarTarea(S, id, tarea)


## causa: el texto para el diario; null = no toca la moral; sin causa, «está herido» (ver Refugiados.herir).
static func herir(S: Dictionary, r: Dictionary, causa: Variant = "") -> bool:
	return Refugiados.herir(S, r, causa)


static func sanar(r: Dictionary) -> void:
	Refugiados.sanar(r)


static func morder(S: Dictionary, v: Dictionary) -> void:
	Refugiados.morder(S, v)


static func ponerCuarentena(S: Dictionary, id: Variant, si: Variant) -> bool:
	return Refugiados.ponerCuarentena(S, id, si)


static func curarConMedicina(S: Dictionary, id: Variant) -> bool:
	return Refugiados.curarConMedicina(S, id)


# ------------------------------ partida ------------------------------

static func newGame(semilla: int, modo: Variant = "infinito") -> Dictionary:
	return Partida.newGame(semilla, modo)


static func puntuacion(S: Dictionary) -> float:
	return Partida.puntuacion(S)


static func resumenPartida(S: Dictionary, fecha: Variant = null) -> Dictionary:
	return Partida.resumenPartida(S, fecha)


# ------------------------------ día ------------------------------
# Lo que puede llegar de cualquier manera desde fuera (acoger, un id, una estructura, un nivel de luz) es Variant: la
# función contesta que no, como en el original, en vez de dar un error de Godot.

static func morning(S: Dictionary) -> Dictionary:
	return Dia.morning(S)


static func continuarParte(S: Dictionary) -> Dictionary:
	return Dia.continuarParte(S)


static func resolverLlegada(S: Dictionary, acoger: Variant) -> bool:
	return Dia.resolverLlegada(S, acoger)


static func hacerSitio(S: Dictionary, id: Variant) -> bool:
	return Dia.hacerSitio(S, id)


static func esDiaDeBarco(S: Dictionary) -> bool:
	return Dia.esDiaDeBarco(S)


static func penaRechazo(S: Dictionary, r: Dictionary) -> Variant:
	return Dia.penaRechazo(S, r)


static func costeApagada(S: Dictionary) -> Variant:
	return Dia.costeApagada(S)


static func empezarDia(S: Dictionary) -> Dictionary:
	return Dia.empezarDia(S)


static func nivelMaximo(S: Dictionary) -> int:
	return Dia.nivelMaximo(S)


static func fijarLuz(S: Dictionary, nivel: Variant) -> int:
	return Dia.fijarLuz(S, nivel)


static func accionReparar(S: Dictionary, estructura: Variant) -> bool:
	return Dia.accionReparar(S, estructura)


static func accionLampara(S: Dictionary) -> bool:
	return Dia.accionLampara(S)


static func accionPescar(S: Dictionary) -> bool:
	return Dia.accionPescar(S)


static func accionAgua(S: Dictionary) -> bool:
	return Dia.accionAgua(S)


static func accionRebuscar(S: Dictionary) -> bool:
	return Dia.accionRebuscar(S)


static func accionHablar(S: Dictionary, id: Variant) -> bool:
	return Dia.accionHablar(S, id)


# ------------------------------ eventos ------------------------------

## La lista de eventos del día: la misma que usa el núcleo por dentro (ver Eventos.EVENTS).
static var EVENTS: Array[Dictionary]:
	get: return Eventos.EVENTS


static func elegirEvento(S: Dictionary, i: Variant) -> bool:
	return Eventos.elegirEvento(S, i)
