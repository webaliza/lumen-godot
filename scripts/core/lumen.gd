class_name Lumen
## El núcleo de reglas de LUMEN, hacia fuera: los mismos nombres que exporta src/core/index.ts del núcleo web (menos
## versionAnterior, migrarPartida y migrarHistorial: en Godot no hay partidas antiguas que migrar).
## Se va llenando tarea a tarea; portadas() dice qué nombres de index.ts están ya aquí.


## Los nombres de index.ts que ya están portados, en el orden de index.ts.
static func portadas() -> PackedStringArray:
	return PackedStringArray([
		"usarRng", "mulberry32",
	])


static func usarRng(fn: Variant = null) -> void:
	Azar.usarRng(fn)


static func mulberry32(semilla: int) -> Callable:
	return Azar.mulberry32(semilla)
