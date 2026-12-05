extends SceneTree
## Pruebas propias de la G0: los helpers de Js (scripts/core/js.gd), el azar (scripts/core/azar.gd), los textos
## (scripts/core/textos.gd), el diario (scripts/core/diario.gd), los refugiados (scripts/core/refugiados.gd), la partida
## (scripts/core/partida.gd), el día (scripts/core/dia.gd), los eventos (scripts/core/eventos.gd), la noche
## (scripts/core/noche.gd), el barco (scripts/core/barco.gd) y el autojugador (scripts/core/auto.gd: el reparto de
## tareas y partidas enteras jugadas fase a fase con autoPaso), contra lo que da JavaScript en las mismas operaciones
## (pruebas/esperados-js.json, que escribe «node tools/esperados-js.cjs»); la comprobación del orden de las claves
## (Js.claves_mal, la que hace el servidor del núcleo en cada respuesta); guardar y cargar (Partida.aTexto y
## Partida.deTexto: el texto, los tipos y partidas enteras guardadas y cargadas en cada fase, que tienen que seguir
## igual que sin guardar), y la fachada de la interfaz (LumenUI).
## Lo que el núcleo web exporta (CONFIG, el calendario y, tarea a tarea, las reglas) lo compara además, llamada a llamada,
## tools/comparar-godot.cjs; aquí se prueba lo que ese comparador no ve o no alcanza (las funciones de dentro, las
## estaciones, el final del año y las ramas que una partida al azar casi nunca pisa).
## Uso: godot --headless --path . --script res://pruebas/pruebas.gd
## Escribe «OK» y sale con 0 si todo coincide; si no, dice qué falla y sale con 1.

const RUTA := "res://pruebas/esperados-js.json"
const DOS_32 := 4294967296.0
const DETALLES_POR_GRUPO := 5   # fallos que se escriben de cada grupo (el resto solo se cuenta)
const Servidor := preload("res://pruebas/servidor_nucleo.gd")   # solo por su Oreja (cuenta los errores de Godot): no se arranca
## Guardar y cargar: las partidas que se juegan dos veces, una seguida y otra guardando y cargando en cada fase.
## [estrategia de luz, semilla, modo, ¿se pide a los adultos que se queden?]
const PARTIDAS_GUARDADAS := [
	["demanda", 1, "campana", false], ["demandaApaga", 2, "infinito", true], ["ciclo", 3, "campana", true],
	[2, 4, "infinito", true], [4, 5, "campana", false], [0, 6, "infinito", false],
]
const PASOS_GUARDADOS := 400   # tope de fases de cada una (un día entero, con su noche, es una fase)
const CONTEXTO := 70   # caracteres que se enseñan a cada lado de la primera diferencia entre dos textos largos
## De qué archivo es cada función de los escenarios (las que no están aquí son de refugiados.ts).
const DE_PARTIDA := ["newGame", "puntuacion", "terminar", "resumenPartida", "cambiarRep"]
const DE_DIA := ["morning", "decirFecha", "mayuscula", "efectosEstacion", "rendimientoAccion", "rendimientoEstacion", "costeApagada", "naufragio",
	"cierreTransformado", "parteDeLaManana", "probLlegadas", "generarLlegadas", "continuarParte", "siguienteLlegada", "esDiaDeBarco", "penaRechazo",
	"resolverLlegada", "hacerSitio", "empezarDia", "nivelMaximo", "fijarLuz", "puedeActuar", "accionReparar", "accionLampara", "accionPescar", "accionAgua",
	"accionRebuscar", "accionHablar", "accionCurarGuardian"]
const DE_EVENTOS := ["adultosDentro", "candidatosFiebre", "probEventoHostil", "tirarEvento", "elegirEvento", "trasEvento"]
const DE_NOCHE := ["estructuraMasDebil", "quienHace", "tareaImposible", "revisarTareas", "defensores", "defensaPasiva", "defensaGuardia", "valorDefensa", "valorMunicion",
	"calcularDefensa", "prevision", "colaDeTareas", "avisosDeTareas", "motivoAccion", "resolverTareas", "cenar", "anotarNoche", "night"]
const DE_BARCO := ["llegaBarco", "probQuedarse", "enElMuelle", "plazasBarco", "pedirQuedarse", "embarcar", "comprar", "comprarDefensa", "zarpar", "siguienteBarco",
	"vendraOtroBarco"]
const DE_AUTO := ["autoTareas", "autoPaso"]

var _total := 0
var _fallos := 0
var _grupo := ""
var _fallos_del_grupo := 0
var _cifras := {}   # las cifras de CONFIG que ha cambiado el escenario en curso, como estaban: ruta con puntos → [ruta, valor]
var _oreja := Servidor.Oreja.new()   # cuenta los errores que da Godot mientras se prueba


func _init() -> void:
	if not FileAccess.file_exists(RUTA):
		print("Falta %s: se genera con «node tools/esperados-js.cjs»." % RUTA)
		quit(1)
		return
	var esperados = JSON.parse_string(FileAccess.get_file_as_string(RUTA))
	if not esperados is Dictionary:
		print("No se puede leer %s." % RUTA)
		quit(1)
		return
	# Un error de script no corta a quien llama (la función devuelve null y se sigue): se cuentan, y si hay alguno, es un fallo
	OS.add_logger(_oreja)
	_division(esperados.div)
	_redondeo(esperados.round)
	_resto(esperados.mod)
	_texto(esperados.texto)
	_to_fixed(esperados.toFixed)
	_enteros_de_32_bits(esperados.imul)
	_ordenar(esperados.orden)
	_si_o_no(esperados.cierto)
	_clave_numerica()
	_json()
	_mulberry32(esperados.mulberry32)
	_rng_inyectado(esperados.mulberry32["46"])
	_tiradas(esperados.azar)
	_textos(esperados.textos)
	_diario(esperados.diario)
	_partida(esperados.partida)
	_eventos(esperados.eventos)
	_fachada()
	_fachada_de_la_interfaz()
	_claves_de_javascript()
	_guardar_y_cargar(esperados.texto)
	_guardar_y_seguir()
	_empezar("Godot")
	_igual("errores de Godot durante las pruebas (están más arriba)", _oreja.errores, 0)
	OS.remove_logger(_oreja)
	_cerrar_grupo()
	if _fallos:
		print("FALLAN %d de %d comprobaciones" % [_fallos, _total])
	else:
		print("OK (%d comprobaciones)" % _total)
	quit(1 if _fallos else 0)


# ------------------------------- utilidades -------------------------------

## El número de 64 bits que viene como 8 bytes en hexadecimal (ver tools/esperados-js.cjs).
func _num(hex: String) -> float:
	return hex.hex_decode().decode_double(0)


func _empezar(grupo: String) -> void:
	_cerrar_grupo()
	_grupo = grupo
	_fallos_del_grupo = 0


func _cerrar_grupo() -> void:
	if _grupo != "" and _fallos_del_grupo > DETALLES_POR_GRUPO:
		print("  … y %d fallos más de %s" % [_fallos_del_grupo - DETALLES_POR_GRUPO, _grupo])


## Lo obtenido tiene que ser del mismo tipo y valer lo mismo que lo esperado.
func _igual(que: String, obtenido: Variant, esperado: Variant) -> void:
	_total += 1
	if typeof(obtenido) == typeof(esperado) and obtenido == esperado:
		return
	_fallos += 1
	_fallos_del_grupo += 1
	if _fallos_del_grupo <= DETALLES_POR_GRUPO:
		print("  FALLA %s · %s: sale %s (%s) y se espera %s (%s)" % [_grupo, que, var_to_str(obtenido), type_string(typeof(obtenido)), var_to_str(esperado), type_string(typeof(esperado))])


# --------------------------------- Js ---------------------------------

func _division(casos: Array) -> void:
	_empezar("Js.div")
	for c in casos:
		_igual("%d / %d" % [c[0], c[1]], Js.div(int(c[0]), int(c[1])), _num(c[2]))
	_igual("5.0 / 2", Js.div(5.0, 2), 2.5)
	_igual("1 / 4.0", Js.div(1, 4.0), 0.25)


func _redondeo(casos: Array) -> void:
	_empezar("Js.round")
	for c in casos:
		var x := _num(c[0])
		_igual("Math.round(%s)" % var_to_str(x), Js.round(x), _num(c[1]))
	_igual("Math.round(7), con un entero", Js.round(7), 7.0)


func _resto(casos: Array) -> void:
	_empezar("Js.fmod")
	for c in casos:
		var a := _num(c[0])
		var b := _num(c[1])
		_igual("%s %% %s" % [var_to_str(a), var_to_str(b)], Js.fmod(a, b), _num(c[2]))
	_igual("7 % 3, con enteros", Js.fmod(7, 3), 1.0)


func _texto(casos: Array) -> void:
	_empezar("Js.texto")
	for c in casos:
		var x := _num(c[0])
		_igual("String(%s)" % var_to_str(x), Js.texto(x), c[1])
	_igual("String(3), entero", Js.texto(3), "3")
	_igual("String(-7), entero", Js.texto(-7), "-7")
	_igual("String(9007199254740993), entero", Js.texto(9007199254740993), "9007199254740993")
	_igual("String(NaN)", Js.texto(NAN), "NaN")
	_igual("String(Infinity)", Js.texto(INF), "Infinity")
	_igual("String(-Infinity)", Js.texto(-INF), "-Infinity")
	_igual("String('faro')", Js.texto("faro"), "faro")
	_igual("String(true)", Js.texto(true), "true")


func _to_fixed(casos: Array) -> void:
	_empezar("Js.to_fixed")
	for c in casos:
		var x := _num(c[0])
		_igual("(%s).toFixed(1)" % var_to_str(x), Js.to_fixed(x, 1), c[1])
		_igual("(%s).toFixed(2)" % var_to_str(x), Js.to_fixed(x, 2), c[2])
	_igual("(2.5).toFixed(0)", Js.to_fixed(2.5, 0), "3")
	_igual("(-2.5).toFixed(0)", Js.to_fixed(-2.5, 0), "-3")
	_igual("(0.4).toFixed(0)", Js.to_fixed(0.4, 0), "0")
	_igual("(1.0005).toFixed(3)", Js.to_fixed(1.0005, 3), "1.000")
	_igual("(7).toFixed(1), con un entero", Js.to_fixed(7, 1), "7.0")


func _enteros_de_32_bits(casos: Array) -> void:
	_empezar("Js.imul")
	for c in casos:
		_igual("Math.imul(%d, %d)" % [c[0], c[1]], Js.imul(int(c[0]), int(c[1])), int(c[2]))
	_empezar("Js.u32 y Js.i32")
	_igual("-1 >>> 0", Js.u32(-1), 4294967295)
	_igual("4294967301 >>> 0", Js.u32(4294967301), 5)
	_igual("-2147483648 >>> 0", Js.u32(-2147483648), 2147483648)
	_igual("7 >>> 0", Js.u32(7), 7)
	_igual("4294967295 | 0", Js.i32(4294967295), -1)
	_igual("2147483648 | 0", Js.i32(2147483648), -2147483648)
	_igual("2147483647 | 0", Js.i32(2147483647), 2147483647)
	_igual("-2147483649 | 0", Js.i32(-2147483649), 2147483647)
	_igual("6442450944 | 0", Js.i32(6442450944), -2147483648)
	_igual("-5 | 0", Js.i32(-5), -5)


func _ordenar(orden: Dictionary) -> void:
	_empezar("Js.ordenar")
	var ids := func(lista: Array) -> Array: return lista.map(func(o): return int(o.id))
	var enteros := func(lista: Array) -> Array: return lista.map(func(n): return int(n))
	var asc: Array = orden.entrada.duplicate()
	Js.ordenar(asc, func(a, b): return a.clave - b.clave)
	_igual("de menor a mayor, con empates", ids.call(asc), enteros.call(orden.ascendente))
	var desc: Array = orden.entrada.duplicate()
	Js.ordenar(desc, func(a, b): return b.clave - a.clave)
	_igual("de mayor a menor, con empates", ids.call(desc), enteros.call(orden.descendente))
	var todos_empatan: Array = orden.entrada.duplicate()
	Js.ordenar(todos_empatan, func(_a, _b): return 0)
	_igual("todos empatan: nadie se mueve", ids.call(todos_empatan), ids.call(orden.entrada))
	var numeros := [5, 3, 9, 1, 3, 8, 0, 7, 2, 6, 4]
	Js.ordenar(numeros, func(a, b): return a - b)
	_igual("números", numeros, [0, 1, 2, 3, 3, 4, 5, 6, 7, 8, 9])
	var vacia := []
	Js.ordenar(vacia, func(a, b): return a - b)
	_igual("lista vacía", vacia, [])


## Js.cierto contra el !!x de Node, y los otros helpers de «lo que llega de fuera» (es_numero, mismo_numero, indice).
func _si_o_no(casos: Array) -> void:
	_empezar("Js.cierto")
	for c: Array in casos:
		if c[0].has("hex"):
			for x: Variant in _formas(c[0].hex):
				_igual("!!%s" % var_to_str(x), Js.cierto(x), c[1])
		else:
			_igual("!!%s" % var_to_str(c[0].v), Js.cierto(c[0].v), c[1])
	_igual("!!&\"\" (un StringName vacío)", Js.cierto(&""), false)
	_igual("!!&\"x\" (un StringName)", Js.cierto(&"x"), true)
	_empezar("Js.es_numero y Js.mismo_numero")
	_igual("typeof de cada cosa", [3, 2.5, NAN, "3", "", null, true, [], {}].map(func(x: Variant) -> bool: return Js.es_numero(x)), [true, true, true, false, false, false, false, false, false])
	_igual("3 === 3", Js.mismo_numero(3, 3), true)
	_igual("3 === 3.0", Js.mismo_numero(3, 3.0), true)
	_igual("3 === 4", Js.mismo_numero(3, 4), false)
	_igual("3 === '3' (en GDScript, 3 == \"3\" es un error)", Js.mismo_numero(3, "3"), false)
	_igual("'3' === 3", Js.mismo_numero("3", 3), false)
	_igual("3 === null", Js.mismo_numero(3, null), false)
	_igual("null === null: no son números", Js.mismo_numero(null, null), false)
	_igual("1 === true", Js.mismo_numero(1, true), false)
	_igual("NaN === NaN", Js.mismo_numero(NAN, NAN), false)
	_empezar("Js.indice")
	var a := {"id": 1}
	var b := {"id": 1}   # igual que a, pero otro diccionario
	_igual("el primero", Js.indice([a, b], a), 0)
	_igual("el mismo diccionario, no uno igual", Js.indice([a, b], b), 1)
	_igual("uno igual que no está", Js.indice([a], b), -1)
	_igual("en una lista vacía", Js.indice([], a), -1)
	_igual("null", Js.indice([a, b], null), -1)


func _clave_numerica() -> void:
	_empezar("Js.poner_clave_numerica")
	var d := {}
	Js.poner_clave_numerica(d, 10, "diez")
	Js.poner_clave_numerica(d, 3, "tres")
	Js.poner_clave_numerica(d, 7, "siete")
	_igual("claves tras 10, 3, 7", d.keys(), ["3", "7", "10"])
	_igual("valores tras 10, 3, 7", d.values(), ["tres", "siete", "diez"])
	Js.poner_clave_numerica(d, 7, "SIETE")
	_igual("al repetir una clave no cambia el orden", d.keys(), ["3", "7", "10"])
	_igual("al repetir una clave cambia el valor", d["7"], "SIETE")
	var mixto := {"nombre": "x", "20": 1}
	Js.poner_clave_numerica(mixto, 5, 2)
	_igual("las claves numéricas, antes que las de texto", mixto.keys(), ["5", "20", "nombre"])


func _json() -> void:
	_empezar("Js.json")
	_igual("orden de inserción y todos los decimales", Js.json({"b": 1, "a": 0.1 + 0.2, "c": [1.5, 3, "ñ", null, true], "d": {}}),
		"{\"b\":1,\"a\":0.30000000000000004,\"c\":[1.5,3,\"ñ\",null,true],\"d\":{}}")


# -------------------------------- Azar --------------------------------

func _mulberry32(tiradas: Dictionary) -> void:
	for semilla_texto: String in tiradas:
		var semilla := int(semilla_texto)
		var esperadas: Array = tiradas[semilla_texto]
		_empezar("Azar.mulberry32(%d)" % semilla)
		var g := Azar.mulberry32(semilla)
		for i in esperadas.size():
			_igual("tirada %d" % (i + 1), g.call() * DOS_32, esperadas[i])
		# rand(S) con S.rng = la semilla da las mismas tiradas, y S.rng queda como entero de 32 bits con signo
		_empezar("Azar.rand, S.rng = %d" % semilla)
		var S := {"rng": semilla}
		var fuera := 0
		for i in esperadas.size():
			_igual("tirada %d" % (i + 1), Azar.rand(S) * DOS_32, esperadas[i])
			if typeof(S.rng) != TYPE_INT or S.rng < -2147483648 or S.rng > 2147483647:
				fuera += 1
		_igual("veces que S.rng no es un entero de 32 bits con signo", fuera, 0)
		_igual("mulberry32 con la semilla negativa equivalente (>>> 0)", Azar.mulberry32(semilla - 4294967296).call() * DOS_32, esperadas[0])


func _rng_inyectado(esperadas: Array) -> void:
	_empezar("Azar.usarRng")
	var S := {"rng": 1}
	Azar.usarRng(Azar.mulberry32(46))
	for i in 5:
		_igual("con generador inyectado, tirada %d" % (i + 1), Azar.rand(S) * DOS_32, esperadas[i])
	_igual("el generador inyectado no toca S.rng", S.rng, 1)
	Azar.usarRng(null)
	S.rng = 46
	_igual("al quitarlo, vuelve el de S.rng", Azar.rand(S) * DOS_32, esperadas[0])
	Azar.usarRng(Azar.mulberry32(46))
	Azar.usarRng()
	S.rng = 46
	_igual("usarRng() sin argumento también lo quita", Azar.rand(S) * DOS_32, esperadas[0])


## Las tiradas de azar.ts (copiadas tal cual en tools/esperados-js.cjs), una detrás de otra sobre el mismo estado.
func _tiradas(azar: Dictionary) -> void:
	_empezar("Azar: rInt, pick, chance, redondeoAzar, elegirPonderado")
	var S := {"rng": int(azar.semilla)}
	var paso := 0
	for p: Array in azar.pasos:
		paso += 1
		match p[0]:
			"rInt":
				_igual("paso %d, rInt(S, %d, %d)" % [paso, p[1], p[2]], Azar.rInt(S, int(p[1]), int(p[2])), int(p[3]))
			"pick":
				_igual("paso %d, pick(S, %s)" % [paso, p[1]], Azar.pick(S, p[1]), p[2])
			"chance":
				_igual("paso %d, chance(S, %s)" % [paso, _num(p[1])], Azar.chance(S, _num(p[1])), p[2])
			"redondeoAzar":
				_igual("paso %d, redondeoAzar(S, %s)" % [paso, _num(p[1])], Azar.redondeoAzar(S, _num(p[1])), int(p[2]))
			"elegirPonderado":
				var pesos: Array = p[1].map(_num)
				_igual("paso %d, elegirPonderado(S, %s)" % [paso, pesos], Azar.elegirPonderado(S, pesos), int(p[2]))
	_igual("S.rng al final", S.rng, int(azar.rngFinal))
	_igual("pick de una lista vacía (undefined en JS)", Azar.pick(S, []), null)
	_igual("elegirPonderado con pesos enteros", Azar.elegirPonderado({"rng": 46}, [1, 2, 3, 4]), Azar.elegirPonderado({"rng": 46}, [1.0, 2.0, 3.0, 4.0]))
	_empezar("Azar.clamp")
	_igual("clamp(5, 0, 3)", Azar.clamp(5, 0, 3), 3)
	_igual("clamp(-1, 0, 3)", Azar.clamp(-1, 0, 3), 0)
	_igual("clamp(2, 0, 3)", Azar.clamp(2, 0, 3), 2)
	_igual("clamp(0.5, 0, 1)", Azar.clamp(0.5, 0, 1), 0.5)
	_igual("clamp(1.5, 0, 1)", Azar.clamp(1.5, 0, 1), 1)


# ------------------------------- Textos -------------------------------

## Las tablas de textos.ts, que el núcleo web no exporta (salvo EXPERIENCIAS y TAREAS): iguales carácter a carácter y con
## las claves en el mismo orden.
func _textos(t: Dictionary) -> void:
	_empezar("Textos")
	var clase: Script = Textos
	for nombre: String in t.tablas:
		_igual(nombre, Js.json(clase.get(nombre)), Js.json(t.tablas[nombre]))
	_empezar("Textos.EXPERIENCIAS")
	var claves := []
	for e: Array in t.experiencias:
		var k: String = e[0]
		claves.append(k)
		var x: Dictionary = Textos.EXPERIENCIAS.get(k, {})
		_igual("%s, sus claves" % k, x.keys(), e[1])
		_igual("%s.f" % k, x.get("f"), e[2])
		_igual("%s.m" % k, x.get("m"), e[3])
		if x.get("pasado") is Callable:
			_igual("%s.pasado de una mujer" % k, x.pasado.call({"g": "f"}), e[4])
			_igual("%s.pasado de un hombre" % k, x.pasado.call({"g": "m"}), e[5])
		else:
			_igual("%s.pasado es una función" % k, false, true)
	_igual("las experiencias, en su orden", Textos.EXPERIENCIAS.keys(), claves)
	_empezar("Textos.ao y Textos.le")
	_igual("ao de una mujer y de un hombre", [Textos.ao({"g": "f"}), Textos.ao({"g": "m"})], t.ao)
	_igual("le de una mujer y de un hombre", [Textos.le({"g": "f"}), Textos.le({"g": "m"})], t.le)


# ------------------------------- Diario -------------------------------

## El número de un caso, de las formas en que le puede llegar al núcleo: con decimales y, si es entero, también como int.
func _formas(hex: String) -> Array:
	var x := _num(hex)
	return [x, int(x)] if x == floorf(x) and absf(x) < 1e15 else [x]


## Las funciones de diario.ts (el núcleo web no las exporta), con los casos de tools/esperados-js.cjs.
func _diario(d: Dictionary) -> void:
	_empezar("Diario.yNombre")
	for c: Array in d.yNombre:
		_igual("yNombre(%s)" % var_to_str(c[0]), Diario.yNombre(c[0]), c[1])
	_empezar("Diario.lista")
	for c: Array in d.lista:
		_igual("lista(%s)" % [c[0]], Diario.lista(c[0]), c[1])
	_empezar("Diario.sig")
	for c: Array in d.sig:
		for n: Variant in _formas(c[0]):
			_igual("sig(%s)" % var_to_str(n), Diario.sig(n), c[1])
	_empezar("Diario.pct")
	for c: Array in d.pct:
		for x: Variant in _formas(c[0]):
			_igual("pct(%s)" % var_to_str(x), Diario.pct(x), c[1])
	_empezar("Diario.coma")
	for c: Array in d.coma:
		if c[0] is Dictionary:
			_igual("coma(%s)" % var_to_str(c[0].s), Diario.coma(c[0].s), c[1])
		else:
			for x: Variant in _formas(c[0]):
				_igual("coma(%s)" % var_to_str(x), Diario.coma(x), c[1])
	_empezar("Diario.enBalas")
	for c: Array in d.enBalas:
		for n: Variant in _formas(c[1]):
			_igual("enBalas(%s, %s)" % [c[0], var_to_str(n)], float(Diario.enBalas(c[0], n)), _num(c[2]))
	_igual("enBalas con un entero da un entero", Diario.enBalas("municion", 3), 30)
	_empezar("Diario.cuanto")
	for c: Array in d.cuanto:
		for n: Variant in _formas(c[1]):
			_igual("cuanto(%s, %s)" % [c[0], var_to_str(n)], Diario.cuanto(c[0], n), c[2])
	_empezar("Diario.chelines")
	for c: Array in d.chelines:
		for n: Variant in _formas(c[0]):
			_igual("chelines(%s)" % var_to_str(n), Diario.chelines(n), c[1])
	_empezar("Diario.balasMedia y Diario.gastoBalas")
	_igual("balasMedia()", Diario.balasMedia(), _num(d.balasMedia))
	var SB := {"rng": int(d.gastoBalas.semilla)}
	var tirada := 0
	for v: float in d.gastoBalas.valores:
		tirada += 1
		_igual("gastoBalas, tirada %d" % tirada, Diario.gastoBalas(SB), int(v))
	_igual("S.rng tras gastoBalas", SB.rng, int(d.gastoBalas.rngFinal))

	_empezar("Diario.decir")
	var S := {"dia": 0, "mudo": false, "registro": [], "informe": []}
	for p: Array in d.decir.pasos:
		S.dia = int(p[0])
		if p[3]:
			Diario.decir(S, p[1], p[2])
		else:
			Diario.decir(S, p[1])
	_igual("el registro (se queda con las últimas líneas)", Js.json(S.registro), d.decir.registro)
	_igual("el informe (las guarda todas)", Js.json(S.informe), d.decir.informe)
	_igual("líneas en el registro", S.registro.size(), int(d.decir.limite))
	_igual("líneas en el informe", S.informe.size(), d.decir.pasos.size())
	_igual("la línea es el mismo diccionario en el registro y en el informe", is_same(S.registro[-1], S.informe[-1]), true)
	S.mudo = true
	S.dia = int(d.decir.mudo[0])
	Diario.decir(S, d.decir.mudo[1], d.decir.mudo[2])
	_igual("con S.mudo no se escribe en el registro", Js.json(S.registro), d.decir.registro)
	_igual("con S.mudo no se escribe en el informe", Js.json(S.informe), d.decir.informe)
	var sin_mudo := {"dia": 4, "registro": [], "informe": []}
	Diario.decir(sin_mudo, "Hola", "bueno")
	_igual("sin la clave «mudo» (undefined en JS) se escribe", Js.json(sin_mudo), "{\"dia\":4,\"registro\":[{\"d\":4,\"t\":\"Hola\",\"c\":\"bueno\"}],\"informe\":[{\"d\":4,\"t\":\"Hola\",\"c\":\"bueno\"}]}")


# ----------------------- Refugiados y Partida -----------------------

## v como lo escribe JSON.stringify de JavaScript: las claves en su orden y los números como en un texto de JavaScript
## («3», no «3.0»; «0.30000000000000004»). Así se compara con un texto que ha escrito Node.
func _como_js(v: Variant) -> String:
	match typeof(v):
		TYPE_NIL:
			return "null"
		TYPE_BOOL:
			return "true" if v else "false"
		TYPE_INT, TYPE_FLOAT:
			return Js.texto(v)
		TYPE_STRING:
			return JSON.stringify(v)
		TYPE_ARRAY:
			var partes := PackedStringArray()
			for x: Variant in v:
				partes.append(_como_js(x))
			return "[" + ",".join(partes) + "]"
		TYPE_DICTIONARY:
			var partes := PackedStringArray()
			for k: Variant in v:
				partes.append((JSON.stringify(k) if k is String else "¿clave %s?" % type_string(typeof(k))) + ":" + _como_js(v[k]))
			return "{" + ",".join(partes) + "}"
	return "¿%s?" % type_string(typeof(v))


## Dos textos largos tienen que ser iguales; si no, se enseña el trozo donde empiezan a diferir.
func _mismo_texto(que: String, obtenido: String, esperado: String) -> bool:
	_total += 1
	if obtenido == esperado:
		return true
	_fallos += 1
	_fallos_del_grupo += 1
	if _fallos_del_grupo <= DETALLES_POR_GRUPO:
		var i := 0
		while i < obtenido.length() and i < esperado.length() and obtenido[i] == esperado[i]:
			i += 1
		var desde := maxi(0, i - CONTEXTO)
		print("  FALLA %s · %s (difieren en el carácter %d):\n      sale       …%s\n      se espera  …%s" % [_grupo, que, i, obtenido.substr(desde, 2 * CONTEXTO), esperado.substr(desde, 2 * CONTEXTO)])
	return false


## Un valor del archivo como lo espera el núcleo: los enteros como int y los {"f64": hex} como el número que son.
func _valor(v: Variant) -> Variant:
	match typeof(v):
		TYPE_FLOAT:
			return int(v)   # en el archivo, los números con decimales no van como números
		TYPE_ARRAY:
			return v.map(_valor)
		TYPE_DICTIONARY:
			if v.size() == 1 and v.get("f64") is String:
				return _num(v.f64)
			var d := {}
			for k: Variant in v:
				d[k] = _valor(v[k])
			return d
	return v


## El refugiado con ese id (en el faro, en la puerta o en el muelle), o null.
func _refugiado(S: Dictionary, id: Variant) -> Variant:
	for lista: String in ["refugiados", "llegadas", "muelle"]:
		for r: Dictionary in S[lista]:
			if r.get("id") == id:
				return r
	return null


## Un argumento de un paso: {ref: id} es ese refugiado de la partida; {refs: […]}, una lista de ellos; lo demás, un valor.
func _argumento(S: Dictionary, a: Variant) -> Variant:
	if a is Dictionary and a.size() == 1 and a.has("ref"):
		return _refugiado(S, _valor(a.ref))
	if a is Dictionary and a.size() == 1 and a.has("refs"):
		return a.refs.map(func(id: Variant) -> Variant: return null if id == null else _refugiado(S, _valor(id)))
	return _valor(a)


## El estado clave a clave, como texto de JavaScript; las listas, elemento a elemento («refugiados#0»…) y con su largo
## («refugiados#n»). Igual que la «foto» de tools/esperados-js.cjs.
func _foto(S: Dictionary) -> Dictionary:
	var f := {}
	for k: String in S:
		if S[k] is Array:
			f[k + "#n"] = str(S[k].size())
			for i in S[k].size():
				f["%s#%d" % [k, i]] = _como_js(S[k][i])
		else:
			f[k] = _como_js(S[k])
	return f


## Apunta en la foto esperada lo que cambia con un paso (null: esa entrada desaparece).
func _aplicar(esperada: Dictionary, cambios: Dictionary) -> void:
	for k: String in cambios:
		if cambios[k] == null:
			esperada.erase(k)
		else:
			esperada[k] = cambios[k]


## El estado tiene que ser, entrada a entrada, el de la foto esperada. Dice la primera que no coincide.
func _mismo_estado(que: String, S: Dictionary, esperada: Dictionary) -> bool:
	var foto := _foto(S)
	for k: String in foto:
		if not esperada.has(k):
			return _mismo_texto("%s: el estado, en %s" % [que, k], foto[k], "(no existe)")
		if foto[k] != esperada[k]:
			return _mismo_texto("%s: el estado, en %s" % [que, k], foto[k], esperada[k])
	for k: String in esperada:
		if not foto.has(k):
			return _mismo_texto("%s: el estado, en %s" % [que, k], "(no existe)", esperada[k])
	_total += 1
	return true


## refugiados.ts y partida.ts: las partidas nuevas y los escenarios de tools/esperados-js.cjs (allí está el formato).
## Lo que Lumen exporta se llama un paso sí y otro no por la fachada, y así se prueba también; lo demás, en su clase.
func _partida(p: Dictionary) -> void:
	_empezar("Partida.newGame")
	var clase_partida: Script = Partida
	var fachada: Script = Lumen
	for c: Array in p.nuevas:
		var que := "newGame(%s)" % ", ".join(c[0].map(func(a: Variant) -> String: return _como_js(_valor(a))))
		for clase: Script in [clase_partida, fachada]:
			var S: Variant = clase.callv("newGame", c[0].map(_valor))
			_mismo_texto(que, _como_js(S), c[1])
			if S is Dictionary:
				_igual(que + ": S.semilla y S.rng son enteros", [typeof(S.semilla), typeof(S.rng)], [TYPE_INT, TYPE_INT])
	# Sin nadie dentro al empezar no hay ninguna tirada, y se ve cómo nace S.rng: la semilla sin signo (o 1 si es 0)
	var adultos_al_empezar: int = Config.CONFIG.inicio.refugiadosAdultos
	Config.CONFIG.inicio.refugiadosAdultos = 0
	for c: Array in p.sinNadie:
		_mismo_texto("sin nadie dentro, newGame(%d)" % c[0][0], _como_js(Partida.newGame(int(c[0][0]), c[0][1])), c[1])
	Config.CONFIG.inicio.refugiadosAdultos = adultos_al_empezar
	_igual("dos partidas nuevas no comparten nada", is_same(Partida.newGame(1).stats, Partida.newGame(1).stats) or is_same(Partida.newGame(1).hoy, Partida.newGame(1).hoy), false)
	for e: Dictionary in p.escenarios:
		_escenario(e)


## La clase que tiene esa función (las del núcleo son «static»: se llaman por su script).
func _clase_de(fn: String) -> Script:
	if fn in DE_PARTIDA: return Partida
	if fn in DE_DIA: return Dia
	if fn in DE_EVENTOS: return Eventos
	if fn in DE_NOCHE: return Noche
	if fn in DE_BARCO: return Barco
	if fn in DE_AUTO: return Auto
	return Refugiados


## Donde está, en CONFIG, la cifra de esa ruta: el diccionario que la tiene (la última clave de la ruta es la suya).
func _en_config(ruta: Array) -> Dictionary:
	var d: Dictionary = Config.CONFIG
	for i in ruta.size() - 1:
		d = d[ruta[i]]
	return d


func _escenario(e: Dictionary) -> void:
	_empezar("escenario «%s»" % e.nombre)
	_pasos_del_escenario(e)
	# Pase lo que pase (también si el escenario se corta por un fallo), el azar y las cifras quedan como estaban
	Azar.usarRng(null)
	for clave: String in _cifras:
		_en_config(_cifras[clave][0])[_cifras[clave][0][-1]] = _cifras[clave][1]
	_cifras.clear()


func _pasos_del_escenario(e: Dictionary) -> void:
	var clase_partida: Script = Partida
	var clase_refugiados: Script = Refugiados
	var fachada: Script = Lumen
	var S: Dictionary = clase_partida.callv("newGame", e.nueva.map(_valor))
	_igual("las claves del estado nuevo, en su orden", S.keys(), e.claves)
	var esperada := {}
	_aplicar(esperada, e.inicio)
	if not _mismo_estado("newGame", S, esperada):
		return
	var n := 0
	for p: Array in e.pasos:
		n += 1
		var que := ""
		var bien := true
		match p[0]:
			"=":   # se pone a mano un valor en el estado
				que = "paso %d, S.%s = %s" % [n, ".".join(p[1].map(func(k: Variant) -> String: return _como_js(k))), _como_js(_valor(p[2]))]
				var donde: Variant = S
				for i in p[1].size():
					var k: Variant = int(p[1][i]) if donde is Array else p[1][i]
					if i < p[1].size() - 1:
						donde = donde[k]
					else:
						donde[k] = _valor(p[2])
				_aplicar(esperada, p[3])
			"+":   # S[lista].push(crearRefugiado(S, opciones))
				que = "paso %d, crearRefugiado(%s) a %s" % [n, ", ".join(p[2].map(func(a: Variant) -> String: return _como_js(a))), p[1]]
				var args: Array = [S]
				args.append_array(p[2].map(_valor))
				var r: Variant = clase_refugiados.callv("crearRefugiado", args)
				S[p[1]].append(r)
				bien = _mismo_texto(que + ", lo creado", _como_js(r), p[3])
				_aplicar(esperada, p[4])
			"rng":   # se inyecta un generador: primero da esos valores y después los de mulberry32(semilla); con null, se quita
				que = "paso %d, generador inyectado" % n
				if p[1] == null:
					Azar.usarRng(null)
				else:
					var cola: Array = p[1].map(_num)
					var g := Azar.mulberry32(int(p[2]))
					Azar.usarRng(func() -> float: return cola.pop_front() if not cola.is_empty() else g.call())
			"config":   # se cambia una cifra de CONFIG (al acabar el escenario vuelve a ser la que era)
				que = "paso %d, CONFIG.%s = %s" % [n, ".".join(p[1]), _como_js(_valor(p[2]))]
				var d := _en_config(p[1])
				if not _cifras.has(".".join(p[1])):
					_cifras[".".join(p[1])] = [p[1], d[p[1][-1]]]
				d[p[1][-1]] = _valor(p[2])
			_:
				var fn: String = p[0]
				que = "paso %d, %s(%s)" % [n, fn, ", ".join(p[2].map(func(a: Variant) -> String: return _como_js(a)))]
				var args: Array = [S] if p[1] else []
				for a: Variant in p[2]:
					args.append(_argumento(S, a))
				var ret: Variant
				if fn == "condicionesDeEventos":   # la condición de cada evento, en su orden
					ret = Eventos.EVENTS.map(func(ev: Dictionary) -> Variant: return ev.condicion.call(S))
				elif fn == "eventoFn":   # una función de un evento, llamada directamente: (S, id, cuál, …sus argumentos)
					var ev: Dictionary = Eventos.EVENTS.filter(func(x: Dictionary) -> bool: return x.id == args[1])[0]
					ret = ev[args[2]].callv([S] + args.slice(3))
				else:
					var clase: Script = fachada if n % 2 == 1 and Lumen.portadas().has(fn) else _clase_de(fn)
					ret = clase.callv(fn, args)
				bien = _mismo_texto(que + ", lo devuelto", "(el estado)" if ret is Dictionary and is_same(ret, S) else _como_js(ret), p[3])
				if p.size() > 5:
					_igual(que + ": devuelve el refugiado de la partida, no una copia", is_same(ret, _refugiado(S, int(p[5]))), true)
				if fn == "resumenPartida" and ret is Dictionary and ret.get("diario") is Array:
					# diario: S.diario.slice() — otra lista, con las mismas notas dentro
					_igual(que + ": el diario del resumen es otra lista", is_same(ret.diario, S.diario), false)
					_igual(que + ": con las mismas notas", ret.diario.size() == S.diario.size() and (ret.diario.is_empty() or is_same(ret.diario[0], S.diario[0])), true)
				_aplicar(esperada, p[4])
		if not _mismo_estado(que, S, esperada) or not bien:
			return   # a partir de aquí la partida ya es otra: no se sigue
	_igual("las claves del estado al final, en su orden", S.keys(), e.clavesFinal)


## eventos.ts: EVENTS tiene los mismos eventos, en el mismo orden y con las mismas claves; las que en JavaScript son
## funciones (todas menos id, titulo y hostil) son aquí Callables. Lo que hacen lo prueban los escenarios.
func _eventos(esperados: Array) -> void:
	_empezar("Eventos.EVENTS")
	_igual("cuántos eventos", Eventos.EVENTS.size(), esperados.size())
	for i in mini(Eventos.EVENTS.size(), esperados.size()):
		var e: Dictionary = Eventos.EVENTS[i]
		_igual("el evento %d" % i, e.get("id"), esperados[i][0])
		_igual("%s: sus claves, en su orden" % esperados[i][0], e.keys(), esperados[i][1])
		_igual("%s: las claves son textos" % esperados[i][0], e.keys().all(func(k: Variant) -> bool: return typeof(k) == TYPE_STRING), true)
		for k: Variant in e:
			if k in ["id", "titulo"]:
				_igual("%s.%s es un texto" % [esperados[i][0], k], typeof(e[k]), TYPE_STRING)
			elif k == "hostil":
				_igual("%s.hostil es un sí o no" % esperados[i][0], typeof(e[k]), TYPE_BOOL)
			else:
				_igual("%s.%s es una función" % [esperados[i][0], k], e[k] is Callable and e[k].is_valid(), true)


# ------------------------------- Lumen -------------------------------

## Los datos que exporta la fachada son los mismos diccionarios que usa el núcleo por dentro (no copias): lo que el
## comparador cambia en Lumen.CONFIG (la orden «config» del servidor) lo ven las reglas.
func _fachada() -> void:
	_empezar("Lumen")
	_igual("Lumen.CONFIG es Config.CONFIG", is_same(Lumen.CONFIG, Config.CONFIG), true)
	_igual("Lumen.EXPERIENCIAS es Textos.EXPERIENCIAS", is_same(Lumen.EXPERIENCIAS, Textos.EXPERIENCIAS), true)
	_igual("Lumen.TAREAS es Textos.TAREAS", is_same(Lumen.TAREAS, Textos.TAREAS), true)
	_igual("Lumen.EVENTS es Eventos.EVENTS", is_same(Lumen.EVENTS, Eventos.EVENTS), true)
	_igual("Lumen.ORDEN_TAREAS es Noche.ORDEN_TAREAS", is_same(Lumen.ORDEN_TAREAS, Noche.ORDEN_TAREAS), true)
	_igual("Lumen.ship es Barco.ship", is_same(Lumen.ship, Barco.ship), true)
	# ship: las ocho funciones del barco bajo un solo nombre, con sus claves en su orden; cada una es la de Barco
	_igual("las claves de ship, en su orden", Barco.ship.keys(), ["llegar", "pedirQuedarse", "embarcar", "comprar", "comprarDefensa", "zarpar", "probQuedarse", "plazasBarco"])
	for k: String in Barco.ship:
		_igual("ship.%s es la función de Barco" % k, Barco.ship[k] is Callable and Barco.ship[k].is_valid() and Barco.ship[k].get_method() == ("llegaBarco" if k == "llegar" else k), true)
	_igual("la versión", Config.CONFIG.get("version"), "0.5.1")


# ------------------------ las claves de JavaScript ------------------------

## Js.claves_mal: null si las claves de todos los diccionarios están como las de un objeto de JavaScript; si no, la ruta
## del primero que falla. (Que el servidor del núcleo lo diga al contestar lo prueba tools/probar-servidor.cjs.)
func _claves_de_javascript() -> void:
	_empezar("Js.claves_mal")
	_igual("un diccionario vacío", Js.claves_mal({}), null)
	_igual("lo que no es un diccionario", Js.claves_mal([1, "a", null, 2.5]), null)
	_igual("solo claves de texto", Js.claves_mal({"dia": 1, "fase": "dia", "hoy": {"lluvia": false}, "lista": [{"a": 1}]}), null)
	_igual("índices de menor a mayor y antes que el texto", Js.claves_mal({"3": "a", "7": "b", "10": "c", "nombre": "x"}), null)
	_igual("lo que hace Js.poner_clave_numerica", Js.claves_mal(_con_claves_numericas([10, 3, 7, 0])), null)
	_igual("claves con cifras que no son índices, en cualquier orden", Js.claves_mal({"a": 1, "07": 2, "-1": 3, "1.5": 4, "4294967295": 5, "": 6, "1e3": 7, "99999999999999999999": 8}), null)
	_igual("índices de mayor a menor", Js.claves_mal({"7": "b", "3": "a"}), "")
	_igual("un índice detrás de una clave de texto", Js.claves_mal({"nombre": "x", "0": "a"}), "")
	_igual("el mayor índice (2^32 - 2) detrás de una clave de texto", Js.claves_mal({"nombre": "x", "4294967294": "a"}), "")
	_igual("una clave que es un número entero", Js.claves_mal({3: "a"}), "")
	_igual("una clave que es un número con decimales", Js.claves_mal({"a": 1, 2.5: "a"}), "")
	_igual("una clave que es un StringName", Js.claves_mal({&"a": 1}), "")
	_igual("la ruta, por diccionarios", Js.claves_mal({"dia": 1, "barco": {"decisiones": {"7": true, "3": false}}}), ".barco.decisiones")
	_igual("la ruta, por listas", Js.claves_mal({"refugiados": [{"id": 1}, {"id": 2, "notas": [[], [{"x": 1, 5: 2}]]}]}), ".refugiados[1].notas[1][0]")
	_igual("el primero que falla, en el orden de las claves", Js.claves_mal({"a": {"2": 0, "1": 0}, "b": {1: 0}}), ".a")


func _con_claves_numericas(ids: Array) -> Dictionary:
	var d := {"nombre": "x"}
	for id: int in ids:
		Js.poner_clave_numerica(d, id, true)
	return d


# ------------------------------ LumenUI ------------------------------

## La fachada de la interfaz: tiene lo que dice tener (y nada de ello está ya en Lumen), y cada función da lo mismo
## que la del núcleo a la que llama, con una partida a medias.
func _fachada_de_la_interfaz() -> void:
	_empezar("LumenUI")
	var fachada: Script = LumenUI
	var funciones := {}
	for m: Dictionary in fachada.get_script_method_list():
		if m.name != "nombres" and not m.name.begins_with("@"):   # con «@» delante, lo que Godot pone por su cuenta (los «get:» de los datos)
			funciones[m.name] = true
	var datos := ["ESTACION", "RECURSO"]
	var deFuncion := Array(LumenUI.nombres()).filter(func(n: String) -> bool: return not datos.has(n))
	var suyas := funciones.keys()
	suyas.sort()
	deFuncion.sort()
	_igual("las funciones de LumenUI son las de LumenUI.nombres()", suyas, deFuncion)
	_igual("cuántos nombres (los 23 que importa src/ui y Lumen no tiene, más aTexto y deTexto)", LumenUI.nombres().size(), 25)
	_igual("ninguno está ya en Lumen", Array(LumenUI.nombres()).filter(func(n: String) -> bool: return Lumen.portadas().has(n)), [])
	_igual("LumenUI.ESTACION es Textos.ESTACION", LumenUI.ESTACION, Textos.ESTACION)
	_igual("LumenUI.RECURSO es Textos.RECURSO", LumenUI.RECURSO, Textos.RECURSO)
	# Una partida llevada a su primer día, con alguien herido y el guardián herido
	var S := Partida.newGame(46, "campana")
	while S.fase != "dia" and S.fin == null:
		Auto.autoPaso(S, "demanda")
	var r: Dictionary = S.refugiados[0]
	r.herido = true
	S.guardian.heridoDias = 2
	_igual("clamp", [LumenUI.clamp(5, 0, 3), LumenUI.clamp(-1.5, 0, 3), LumenUI.clamp(0.5, 0, 1)], [Azar.clamp(5, 0, 3), Azar.clamp(-1.5, 0, 3), Azar.clamp(0.5, 0, 1)])
	_igual("ao", [LumenUI.ao({"g": "f"}), LumenUI.ao({"g": "m"})], ["a", "o"])
	_igual("sig", [LumenUI.sig(5), LumenUI.sig(-2.5), LumenUI.sig(0)], [Diario.sig(5), Diario.sig(-2.5), Diario.sig(0)])
	_igual("pct", [LumenUI.pct(0.25), LumenUI.pct(1)], [Diario.pct(0.25), Diario.pct(1)])
	_igual("coma", [LumenUI.coma(1.5), LumenUI.coma(3), LumenUI.coma("2.25")], [Diario.coma(1.5), Diario.coma(3), Diario.coma("2.25")])
	_igual("enBalas", [LumenUI.enBalas("municion", 3), LumenUI.enBalas("comida", 3)], [Diario.enBalas("municion", 3), Diario.enBalas("comida", 3)])
	_igual("chelines", [LumenUI.chelines(1), LumenUI.chelines(30)], [Diario.chelines(1), Diario.chelines(30)])
	_igual("porId devuelve el refugiado de la partida, no una copia", is_same(LumenUI.porId(S, r.id), r), true)
	_igual("porId de nadie", LumenUI.porId(S, 999), null)
	_igual("tipoDe", LumenUI.tipoDe(r), Refugiados.tipoDe(r))
	_igual("presentacion", LumenUI.presentacion(r), Refugiados.presentacion(r))
	_igual("pasadoDe", LumenUI.pasadoDe(r), Refugiados.pasadoDe(r))
	_igual("tieneFiebre", LumenUI.tieneFiebre(r), Refugiados.tieneFiebre(r))
	_igual("exp es el mismo diccionario de CONFIG", is_same(LumenUI.exp(r), Refugiados.exp(r)), true)
	_igual("factorTarea", LumenUI.factorTarea(r, Refugiados.exp(r).get("destaca")), Refugiados.factorTarea(r, Refugiados.exp(r).get("destaca")))
	_igual("esExclusiva", [LumenUI.esExclusiva("pescar"), LumenUI.esExclusiva("curar")], [Refugiados.esExclusiva("pescar"), Refugiados.esExclusiva("curar")])
	_igual("examinadorDisponible", LumenUI.examinadorDisponible(S, r.id), Refugiados.examinadorDisponible(S, r.id))
	_igual("puedeActuar", LumenUI.puedeActuar(S), Dia.puedeActuar(S))
	_igual("puedeActuar, de día y con acciones", LumenUI.puedeActuar(S), true)
	_igual("rendimientoAccion", [LumenUI.rendimientoAccion(S, "pescar"), LumenUI.rendimientoAccion(S, "agua")], [Dia.rendimientoAccion(S, "pescar"), Dia.rendimientoAccion(S, "agua")])
	_igual("probQuedarse", [LumenUI.probQuedarse(r, false), LumenUI.probQuedarse(r, true)], [Barco.probQuedarse(r, false), Barco.probQuedarse(r, true)])
	_igual("vendraOtroBarco", LumenUI.vendraOtroBarco(S), Barco.vendraOtroBarco(S))
	# accionCurarGuardian cambia la partida: la misma partida, dos veces
	var texto := Partida.aTexto(S)
	var S1 := LumenUI.deTexto(texto)
	var S2 := Partida.deTexto(texto)
	_igual("accionCurarGuardian: lo devuelto", LumenUI.accionCurarGuardian(S1), Dia.accionCurarGuardian(S2))
	_igual("accionCurarGuardian: la partida", LumenUI.aTexto(S1), Partida.aTexto(S2))
	_igual("accionCurarGuardian ha hecho algo", Partida.aTexto(S1) != texto, true)


# --------------------------- guardar y cargar ---------------------------

## ¿Son a y b lo mismo, dato a dato y tipo a tipo? Un 3 no es un 3.0, los números con decimales se comparan bit a bit
## (un NaN es igual a sí mismo, y 0.0 no es -0.0), las claves tienen que ser del mismo tipo (un StringName no es un
## String) y estar en el mismo orden. Devuelve "" si lo son y, si no, dónde está la primera diferencia.
func _diferencia(a: Variant, b: Variant, ruta: String = "") -> String:
	if typeof(a) != typeof(b):
		return "%s: %s (%s) ≠ %s (%s)" % [ruta, var_to_str(a).left(60), type_string(typeof(a)), var_to_str(b).left(60), type_string(typeof(b))]
	match typeof(a):
		TYPE_FLOAT:
			var ba := PackedByteArray([0, 0, 0, 0, 0, 0, 0, 0])
			var bb := PackedByteArray([0, 0, 0, 0, 0, 0, 0, 0])
			ba.encode_double(0, a)
			bb.encode_double(0, b)
			return "" if ba == bb else "%s: %s ≠ %s" % [ruta, Js.texto(a), Js.texto(b)]
		TYPE_ARRAY:
			if a.size() != b.size():
				return "%s: %d elementos ≠ %d" % [ruta, a.size(), b.size()]
			if a.is_typed() != b.is_typed():
				return "%s: una lista con tipo ≠ una sin tipo" % ruta
			for i in a.size():
				var d := _diferencia(a[i], b[i], "%s[%d]" % [ruta, i])
				if d != "":
					return d
			return ""
		TYPE_DICTIONARY:
			var ka: Array = a.keys()
			var kb: Array = b.keys()
			if ka.size() != kb.size():
				return "%s: %d claves ≠ %d" % [ruta, ka.size(), kb.size()]
			for i in ka.size():
				if typeof(ka[i]) != typeof(kb[i]) or ka[i] != kb[i]:
					return "%s: la clave %d es %s (%s) ≠ %s (%s)" % [ruta, i, ka[i], type_string(typeof(ka[i])), kb[i], type_string(typeof(kb[i]))]
				var d := _diferencia(a[ka[i]], b[kb[i]], "%s.%s" % [ruta, ka[i]])
				if d != "":
					return d
			return ""
	return "" if a == b else "%s: %s ≠ %s" % [ruta, var_to_str(a).left(60), var_to_str(b).left(60)]


## Partida.aTexto y Partida.deTexto (y Js.para_json y Js.de_json, que hacen el trabajo): el texto que sale, y que al
## volver no se pierde nada: ni un bit de los números con decimales, ni el tipo (int o float), ni el orden de las claves.
func _guardar_y_cargar(numeros: Array) -> void:
	_empezar("Partida.aTexto")
	var S := {"v": "0.5.1", "rng": -1234567890, "dia": 3, "notoriedad": 2.5, "tres": 3.0, "fase": "día «uno»\n", "evento": null, "guardia": false,
		"lista": [1, 1.0, "a", null, true, [], {}], "decisiones": {"3": {"pedido": true}, "10": {"pedido": false}, "nombre": "x"}}
	var copia := S.duplicate(true)
	var texto := Partida.aTexto(S)
	_igual("el texto: una línea de JSON, los float como {\"f64\": hex} y los int tal cual", texto,
		"{\"v\":\"0.5.1\",\"rng\":-1234567890,\"dia\":3,\"notoriedad\":{\"f64\":\"0000000000000440\"},\"tres\":{\"f64\":\"0000000000000840\"},\"fase\":\"día «uno»\\n\",\"evento\":null,\"guardia\":false,"
		+ "\"lista\":[1,{\"f64\":\"000000000000f03f\"},\"a\",null,true,[],{}],\"decisiones\":{\"3\":{\"pedido\":true},\"10\":{\"pedido\":false},\"nombre\":\"x\"}}")
	_igual("aTexto no toca la partida", _diferencia(S, copia), "")
	_igual("con la misma partida, el mismo texto", Partida.aTexto(copia), texto)
	_igual("LumenUI.aTexto es Partida.aTexto", LumenUI.aTexto(S), texto)

	_empezar("Partida.deTexto")
	var vuelta := Partida.deTexto(texto)
	_igual("deTexto(aTexto(S)) es S, dato a dato y tipo a tipo", _diferencia(vuelta, S), "")
	_igual("lo que era int vuelve int y lo que era float, float (también 3.0)", [typeof(vuelta.rng), typeof(vuelta.dia), typeof(vuelta.notoriedad), typeof(vuelta.tres), typeof(vuelta.lista[0]), typeof(vuelta.lista[1])],
		[TYPE_INT, TYPE_INT, TYPE_FLOAT, TYPE_FLOAT, TYPE_INT, TYPE_FLOAT])
	_igual("las claves, en su orden", [vuelta.keys(), vuelta.decisiones.keys()], [S.keys(), S.decisiones.keys()])
	_igual("las claves de lo cargado, como las de un objeto de JavaScript", Js.claves_mal(vuelta), null)
	_igual("es otra partida: no comparte nada con la guardada", is_same(vuelta, S) or is_same(vuelta.lista, S.lista) or is_same(vuelta.decisiones, S.decisiones), false)
	_igual("cada vez, un diccionario nuevo", is_same(Partida.deTexto(texto), Partida.deTexto(texto)), false)
	_igual("y vuelta a guardar, el mismo texto", Partida.aTexto(vuelta), texto)
	_igual("LumenUI.deTexto es Partida.deTexto", _diferencia(LumenUI.deTexto(texto), vuelta), "")
	# Lo que no es una partida guardada: {} y ni un error de Godot
	var errores := _oreja.errores
	for malo: String in ["", "hola", "{", "{\"dia\":3", "[1,2]", "7", "null", "\"texto\"", "{\"dia\":3}{", "{\"notoriedad\":{\"f64\":\"zz\"}}", "{\"notoriedad\":{\"f64\":\"-000000000000440\"}}",
			"{\"lista\":[{\"f64\":\"00000000000004\"}]}", "{\"n\":{\"i64\":\"doce\"}}", "{\"f64\":\"0000000000000440\"}"]:
		_igual("deTexto(%s)" % var_to_str(malo), Partida.deTexto(malo), {})
	_igual("leer lo que no es una partida no da errores de Godot", _oreja.errores - errores, 0)
	_igual("un objeto vacío es una partida vacía", Partida.deTexto("{}"), {})
	_igual("un diccionario con la clave f64 que no es un número guardado se queda como está", _diferencia(Partida.deTexto("{\"a\":{\"f64\":3},\"b\":{\"f64\":\"0000000000000440\",\"x\":1}}"), {"a": {"f64": 3}, "b": {"f64": "0000000000000440", "x": 1}}), "")

	_empezar("Js.para_json y Js.de_json")
	# Los 2.000 números de las pruebas de Js.texto (enteros, decimales, enormes, diminutos): vuelven bit a bit y con su tipo
	var lista := []
	for c: Array in numeros:
		lista.append_array(_formas(c[0]))
	var raros := [0.0, -0.0, NAN, INF, -INF, 0.1 + 0.2, 5e-324, 1.7976931348623157e308, 9007199254740992.0, 0, -1, 2147483647, -2147483648, 4294967295,
		9007199254740991, -9007199254740991, 9007199254740992, 9007199254740993, -9007199254740993, 9223372036854775807, -9223372036854775807 - 1]
	lista.append_array(raros)
	var numeros_de_vuelta: Variant = Partida.deTexto(Partida.aTexto({"n": lista})).get("n")
	_igual("%d números (int y float, también NaN, ±infinito, -0.0 y enteros de más de 53 bits) vuelven bit a bit y con su tipo" % lista.size(), _diferencia(numeros_de_vuelta, lista), "")
	_igual("un float va como sus 8 bytes", Js.para_json(2.5), {"f64": "0000000000000440"})
	_igual("un float entero, también", Js.para_json(3.0), {"f64": "0000000000000840"})
	_igual("un int va tal cual", Js.para_json(3), 3)
	_igual("un int de más de 53 bits va como texto", Js.para_json(9007199254740993), {"i64": "9007199254740993"})
	_igual("las claves que no son String van como String (y no se toca el original)", _diferencia(Js.para_json({&"a": 1, 7: 2}), {"a": 1, "7": 2}), "")
	_igual("un StringName va como String", typeof(Js.para_json(&"faro")), TYPE_STRING)
	_igual("de_json: los enteros leídos de un JSON (que llegan como float) son int", _diferencia(Js.de_json(JSON.parse_string("[3, -7, 0, 2.5, 4294967295]")), [3, -7, 0, 2.5, 4294967295]), "")
	_igual("de_json: un entero que no cabe exacto en un float se queda como float", typeof(Js.de_json(1e300)), TYPE_FLOAT)
	_igual("de_json devuelve una copia", is_same(Js.de_json(lista), lista), false)
	var mal := []
	_igual("de_json: un {\"f64\"} estropeado es null…", Js.de_json({"a": [{"f64": "zz"}], "b": {"i64": "x"}, "c": 1.0}, mal), {"a": [null], "b": null, "c": 1})
	_igual("… y se apunta en la lista", mal, ["f64: zz", "i64: x"])
	mal = []
	_igual("para_json: lo que no cabe en un JSON es null…", Js.para_json({"a": [1, Vector2(1, 2)], "b": func() -> int: return 1}, mal), {"a": [1, null], "b": null})
	_igual("… y su tipo se apunta en la lista", mal, ["Vector2", "Callable"])

	_empezar("guardar y cargar una partida a medias")
	# Lo que falla sin aTexto y deTexto: guardada con JSON.stringify y leída con JSON.parse, la partida vuelve con todos
	# los números como float, y la noche da un error (S.dia % 3). Con deTexto vuelve como era, y la noche pasa
	var P := Partida.newGame(46, "campana")
	while P.fase != "dia" and P.fin == null:
		Auto.autoPaso(P, "demanda")
	var con_json: Variant = JSON.parse_string(Js.json(P))
	_igual("con el JSON a secas, S.dia y S.rng vuelven como float (por eso no vale)", [typeof(con_json.dia), typeof(con_json.rng)], [TYPE_FLOAT, TYPE_FLOAT])
	var Q := Partida.deTexto(Partida.aTexto(P))
	_igual("con deTexto, la partida vuelve como era", _diferencia(Q, P), "")
	_igual("S.dia, S.rng y los ids, int", [typeof(Q.dia), typeof(Q.rng), typeof(Q.refugiados[0].id), typeof(Q.sigId)], [TYPE_INT, TYPE_INT, TYPE_INT, TYPE_INT])
	errores = _oreja.errores
	Noche.night(P)
	Noche.night(Q)
	_igual("la noche de la partida cargada no da errores", _oreja.errores - errores, 0)
	_igual("y es la misma noche que sin guardar", _diferencia(Q, P), "")
	_igual("la noche ha pasado", [Q.fase, Q.noches], ["noche", 1])


## Partidas enteras jugadas dos veces con el autojugador: una seguida y otra guardándola y cargándola después de cada
## fase (Partida.aTexto y Partida.deTexto), y siguiendo con la cargada. Tras cada fase las dos tienen que ser idénticas,
## dato a dato y tipo a tipo (S.rng incluido): la partida cargada sigue exactamente igual que la que no se guardó.
## (Con el piloto del comparador, que hace de todo, y contra el núcleo web: el bloque G de tools/comparar-godot.cjs.)
func _guardar_y_seguir() -> void:
	_empezar("guardar y cargar en cada fase")
	var fases := {}   # en qué fases se ha guardado y cargado, y cuántas veces
	var finales := {}
	var cargas := 0
	for p: Array in PARTIDAS_GUARDADAS:
		var que := "con la estrategia %s (semilla %d, %s%s)" % [var_to_str(p[0]), p[1], p[2], ", pidiendo que se queden" if p[3] else ""]
		var A := Partida.newGame(p[1], p[2])   # la que se juega seguida
		var B := Partida.newGame(p[1], p[2])   # la que se guarda y se carga
		var bien := true
		var n := 0
		while bien and n < PASOS_GUARDADOS:
			# Se guarda y se carga antes de cada fase (también antes de la primera, y con la partida ya acabada)
			var texto := Partida.aTexto(B)
			B = Partida.deTexto(texto)
			cargas += 1
			fases[A.fase] = fases.get(A.fase, 0) + 1
			if B.is_empty():
				bien = false
				_igual("%s, fase %d (%s): lo guardado se puede cargar" % [que, n, A.fase], false, true)
				break
			var sigueA := Auto.autoPaso(A, p[0], p[3])
			var sigueB := Auto.autoPaso(B, p[0], p[3])
			n += 1
			# var_to_bytes no perdona nada (ni un bit, ni un tipo, ni el orden de las claves) y es rápido; si no coinciden,
			# _diferencia dice dónde
			if var_to_bytes(B) != var_to_bytes(A) or sigueA != sigueB:
				bien = false
				var d := _diferencia(B, A)
				_igual("%s, tras la fase %d (día %s): la partida cargada sigue igual que la seguida" % [que, n, A.dia], d if d != "" else ("una sigue y la otra no" if sigueA != sigueB else "no son idénticas"), "")
			if not sigueA:
				break
		if bien:
			_igual("%s: idénticas tras cada una de sus %d fases" % [que, n], [_diferencia(B, A), Js.json(B), Partida.aTexto(B), Js.claves_mal(B)], ["", Js.json(A), Partida.aTexto(A), null])
			_igual("%s: la partida ha acabado" % que, A.fin != null, true)
			if A.fin != null:
				finales[A.fin.causa] = finales.get(A.fin.causa, 0) + 1
	# Que las partidas pasan por donde tienen que pasar: se ha guardado en todas las fases, y hay finales distintos
	for fase: String in ["inicio", "parte", "llegadas", "evento", "barco", "dia", "noche", "fin"]:
		_igual("se ha guardado y cargado alguna vez en la fase «%s»" % fase, fases.get(fase, 0) > 0, true)
	_igual("las partidas acaban de más de una manera (%s)" % [finales], finales.size() > 1, true)
	print("  guardar y cargar: %d partidas, %d veces guardadas y cargadas (%s); finales: %s" % [PARTIDAS_GUARDADAS.size(), cargas, fases, finales])
