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
