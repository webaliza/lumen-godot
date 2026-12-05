class_name LumenUI
## Lo que la interfaz necesita del núcleo y Lumen no tiene.
##
## Lumen es, nombre a nombre, lo que exporta src/core/index.ts del núcleo web (y así lo comprueba el comparador). Pero la
## interfaz web no importa solo de ahí: src/ui toma además, directamente de cada módulo de src/core, las 23 cosas que
## están aquí (preguntas sobre el estado y sobre un refugiado, la forma de escribir las cifras, dos tablas de textos y
## una acción del guardián). Esta fachada las reúne con los mismos nombres, para que la interfaz de Godot (fase G1) no
## tenga que saber en qué clase del núcleo vive cada una. No añade nada: cada función llama a la del núcleo.
##
## Y dos que no están en el núcleo web: aTexto y deTexto, para guardar una partida y volver a cargarla (ver Partida).
##
## No es parte de Lumen.portadas(): el bloque 0 del comparador sigue comparando Lumen con index.ts, sin más.


## Lo que hay aquí, por el módulo del núcleo web del que lo importa src/ui; al final, lo que es solo de Godot.
static func nombres() -> PackedStringArray:
	return PackedStringArray([
		"clamp",                                                                              # azar.ts
		"ESTACION", "RECURSO", "ao",                                                          # textos.ts
		"sig", "pct", "coma", "enBalas", "chelines",                                          # diario.ts
		"porId", "tipoDe", "presentacion", "pasadoDe", "tieneFiebre", "exp", "factorTarea", "esExclusiva", "examinadorDisponible",   # refugiados.ts
		"puedeActuar", "rendimientoAccion", "accionCurarGuardian",                            # dia.ts
		"probQuedarse", "vendraOtroBarco",                                                    # barco.ts
		"aTexto", "deTexto",                                                                  # solo en Godot (Partida)
	])


# ------------------------------ azar ------------------------------

## Ojo: LumenUI.clamp(v, a, b), con la clase delante; clamp(v, a, b) a secas es el de Godot.
static func clamp(v: Variant, a: Variant, b: Variant) -> Variant:
	return Azar.clamp(v, a, b)


# ------------------------------ textos ------------------------------

## El nombre de cada estación, para escribirlo («otono» → «otoño»). No se cambia: es una tabla del núcleo.
static var ESTACION: Dictionary:
	get: return Textos.ESTACION

## El nombre de cada recurso en pantalla («combustible» → «carbón», «municion» → «cartuchos»…). No se cambia.
static var RECURSO: Dictionary:
	get: return Textos.RECURSO


## La terminación de género de un refugiado: «a» u «o» («herid» + ao(r)).
static func ao(r: Dictionary) -> String:
	return Textos.ao(r)


# ------------------------------ diario: las cifras, escritas ------------------------------

## «+5» / «−5» (con el signo menos tipográfico).
static func sig(n: Variant) -> String:
	return Diario.sig(n)


## «25 %»
static func pct(x: Variant) -> String:
	return Diario.pct(x)


## «1,5»: el número (o el texto) con coma en lugar del primer punto.
static func coma(x: Variant) -> String:
	return Diario.coma(x)


## De «unidades» de la tienda a lo que se guarda en el estado: la munición se vende en paquetes de balas.
static func enBalas(recurso: String, n: Variant) -> Variant:
	return Diario.enBalas(recurso, n)


## «30 chelines» / «1 chelín»
static func chelines(n: Variant) -> String:
	return Diario.chelines(n)


# ------------------------------ refugiados ------------------------------

## El refugiado de dentro con ese id (el mismo diccionario de S.refugiados, no una copia), o null.
static func porId(S: Dictionary, id: Variant) -> Variant:
	return Refugiados.porId(S, id)


## Etiqueta de la persona: «Niña», «Médico», «Sin experiencia»…
static func tipoDe(r: Dictionary) -> String:
	return Refugiados.tipoDe(r)


## La misma etiqueta, lista para ir tras el nombre en una frase.
static func presentacion(r: Dictionary) -> String:
	return Refugiados.presentacion(r)


## Lo que cuenta de su vida anterior al llegar.
static func pasadoDe(r: Dictionary) -> String:
	return Refugiados.pasadoDe(r)


static func tieneFiebre(r: Dictionary) -> bool:
	return Refugiados.tieneFiebre(r)


## Los datos de CONFIG de la experiencia de un refugiado. Ojo: LumenUI.exp(r), con la clase delante; exp(x) a secas
## es la exponencial de Godot.
static func exp(r: Dictionary) -> Dictionary:
	return Refugiados.exp(r)


## Multiplicador de una tarea común para quien destaca en ella.
static func factorTarea(r: Dictionary, tarea: Variant) -> Variant:
	return Refugiados.factorTarea(r, tarea)


static func esExclusiva(tarea: Variant) -> bool:
	return Refugiados.esExclusiva(tarea)


## Quién puede examinar una herida (el médico antes que el enfermero), sin contar a salvoId; o null.
static func examinadorDisponible(S: Dictionary, salvoId: Variant) -> Variant:
	return Refugiados.examinadorDisponible(S, salvoId)


# ------------------------------ día ------------------------------

static func puedeActuar(S: Dictionary) -> bool:
	return Dia.puedeActuar(S)


## Lo que da hoy una acción del guardián. que: "pescar" o "agua". Devuelve { valor, min, max, factor }.
static func rendimientoAccion(S: Dictionary, que: String) -> Dictionary:
	return Dia.rendimientoAccion(S, que)


static func accionCurarGuardian(S: Dictionary) -> bool:
	return Dia.accionCurarGuardian(S)


# ------------------------------ barco ------------------------------

static func probQuedarse(r: Dictionary, conOferta: bool) -> float:
	return Barco.probQuedarse(r, conOferta)


## ¿Vendrá otro barco? Solo sirve para decirlo bien: ninguna regla depende de esto.
static func vendraOtroBarco(S: Dictionary) -> bool:
	return Barco.vendraOtroBarco(S)


# ------------------------------ guardar y cargar ------------------------------

## El estado de la partida como texto, para guardarlo (ver Partida.aTexto).
static func aTexto(S: Dictionary) -> String:
	return Partida.aTexto(S)


## La partida que hay en un texto de aTexto, o {} si no es el de una partida (ver Partida.deTexto).
static func deTexto(t: String) -> Dictionary:
	return Partida.deTexto(t)
