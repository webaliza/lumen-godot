extends SceneTree
## Servidor del núcleo: el otro lado de tools/comparar-godot.cjs.
## Uso: godot --headless --no-header --path . --script res://pruebas/servidor_nucleo.gd
##
## Lee órdenes de la entrada estándar (una en JSON por línea) y contesta a cada una con una línea de JSON en la salida
## estándar; no escribe nada más ahí (los avisos y errores de Godot van a la salida de error). Se queda con «la partida»
## (el estado que devuelve «nueva» o el que se le da con «fijar») y llama sobre ella a las funciones de Lumen.
## Termina cuando se cierra la entrada.
## Las líneas, en ASCII (lo demás, como \uXXXX) y nunca con un largo múltiplo de 65.536 caracteres: las líneas largas se
## leen en trozos de ese tamaño y un trozo lleno quiere decir «la línea sigue» (el comparador añade un espacio si hace falta).
##
##   {"op":"exportaciones"}                        → {"nombres": {nombre: "function" | "object"}, "datos": {nombre: valor}}
##   {"op":"mulberry32","semilla":n,"cuantos":k}   → {"valores": [k tiradas]}
##   {"op":"usarRng","semilla":n | null}           → {"ok": true}   (inyecta un mulberry32(n) propio, o lo quita)
##   {"op":"config","ruta":"horda.porDia","valor":v} → {"ok": true} (cambia CONFIG en memoria)
##   {"op":"nueva","semilla":n,"modo":"campana"}   → {"estado": {…}}
##   {"op":"llamar","fn":"morning","args":[…],"conEstado":true} → {"ret": …, "esEstado": bool, "estado": {…}}
##   {"op":"fijar","estado":{…}}                   → {"ok": true}   (sustituye la partida)
## Y además: {"noPortada": nombre} si Lumen todavía no tiene eso; {"error": true} si la función falla (Godot no tiene
## excepciones: un error de script durante la llamada cuenta como la excepción de JavaScript); {"error": true,
## "motivo": …} si la orden no se entiende.
##
## En «llamar»: con "conEstado": false la función no recibe la partida como primer argumento; un argumento {"ref": id}
## es el refugiado con ese id (en refugiados, llegadas o muelle de la partida), o null; los argumentos de más se
## descartan, como hace JavaScript; con "sinEstado": true la respuesta no lleva "estado". Si lo devuelto es la propia
## partida, "esEstado" es true y "ret" va a null.
##
## Los números. De Godot hacia fuera van con todos los decimales (Js.json) y quien los lee recupera el mismo número.
## Hacia dentro no: el lector de JSON de Godot se desvía en el último bit con uno de cada diez números con decimales.
## Por eso el comparador manda cada número que no sea un entero corriente como {"f64": "<sus 8 bytes en hexadecimal>"},
## y aquí se deshace. Los enteros llegan como float (el JSON de Godot no distingue) y se pasan a int, que es lo que
## espera el núcleo (ids, semillas, niveles de luz…).

const LECTURA := 65536   # lo más que se lee de una vez; las líneas más largas llegan en varios trozos
const ENTERO_SEGURO := 9007199254740992.0


## Cuenta los errores que da Godot (de script o del motor) mientras se ejecuta una función del núcleo.
class Oreja extends Logger:
	var errores := 0

	func _log_error(_function: String, _file: String, _line: int, _code: String, _rationale: String, _editor_notify: bool, error_type: int, _script_backtraces: Array[ScriptBacktrace]) -> void:
		if error_type != ERROR_TYPE_WARNING:
			errores += 1


var _fachada: Script = Lumen
var _parametros := {}          # función de Lumen → cuántos parámetros admite
var _partida: Variant = null   # el estado de la partida (Dictionary), o null si aún no hay
var _oreja := Oreja.new()


func _init() -> void:
	OS.add_logger(_oreja)
	for m: Dictionary in _fachada.get_script_method_list():
		_parametros[m.name] = m.args.size()
	var pendiente := ""
	while true:
		var trozo := OS.read_string_from_stdin(LECTURA)
		if trozo == "":
			break   # se cerró la entrada
		pendiente += trozo
		if trozo.length() == LECTURA:
			continue   # la línea sigue en el trozo siguiente
		var lector := JSON.new()
		if lector.parse(pendiente) == OK and lector.data is Dictionary:
			print(Js.json(_atender(lector.data)))
		else:
			print(Js.json({"error": true, "motivo": "la orden no es un objeto JSON"}))
		pendiente = ""
	OS.remove_logger(_oreja)
	quit(0)


func _atender(o: Dictionary) -> Dictionary:
	match o.get("op"):
		"exportaciones":
			var nombres := {}
			var datos := {}
			for n in Lumen.portadas():
				nombres[n] = "function" if _parametros.has(n) else "object"
				if not _parametros.has(n):
					datos[n] = _como_json(_fachada.get(n))
			return {"nombres": nombres, "datos": datos}
		"mulberry32":
			var g := Lumen.mulberry32(int(o.semilla))
			var valores := []
			for i in int(o.cuantos):
				valores.append(g.call())
			return {"valores": valores}
		"usarRng":
			Lumen.usarRng(null if o.semilla == null else Lumen.mulberry32(int(o.semilla)))
			return {"ok": true}
		"config":
			if not _portada("CONFIG"):
				return {"noPortada": "CONFIG"}
			var donde: Variant = _fachada.get("CONFIG")
			var claves: PackedStringArray = o.ruta.split(".")
			for i in claves.size() - 1:
				donde = donde[claves[i]]
			donde[claves[-1]] = _de_json(o.valor)
			return {"ok": true}
		"nueva":
			if not _portada("newGame"):
				return {"noPortada": "newGame"}
			var antes := _oreja.errores
			var S: Variant = _fachada.callv("newGame", [int(o.semilla), o.modo])
			if _oreja.errores != antes or not S is Dictionary:
				return {"error": true}
			_partida = S
			return {"estado": _partida}
		"llamar":
			return _llamar(o)
		"fijar":
			_partida = _de_json(o.estado)
			return {"ok": true}
	return {"error": true, "motivo": "orden desconocida: %s" % [o.get("op")]}


func _llamar(o: Dictionary) -> Dictionary:
	var fn: String = o.fn
	if not _portada(fn) or not _parametros.has(fn):
		return {"noPortada": fn}
	var args := []
	if o.get("conEstado", true):
		if _partida == null:
			return {"error": true, "motivo": "no hay partida: falta «nueva» o «fijar»"}
		args.append(_partida)
	for a: Variant in o.get("args", []):
		args.append(_argumento(a))
	if args.size() > _parametros[fn]:
		args.resize(_parametros[fn])   # JavaScript ignora los argumentos que sobran
	var antes := _oreja.errores
	var ret: Variant = _fachada.callv(fn, args)
	if _oreja.errores != antes:
		return {"error": true}
	var es_estado: bool = ret is Dictionary and _partida is Dictionary and is_same(ret, _partida)
	var respuesta := {"ret": null if es_estado else ret, "esEstado": es_estado}
	if not o.get("sinEstado", false):
		respuesta["estado"] = _partida
	return respuesta


func _portada(nombre: String) -> bool:
	return Lumen.portadas().has(nombre)


## Un argumento de «llamar»: {"ref": id} es el refugiado con ese id de la partida (o null); lo demás, tal cual.
func _argumento(a: Variant) -> Variant:
	if a is Dictionary and a.size() == 1 and a.has("ref"):
		if _partida is Dictionary:
			for lista: String in ["refugiados", "llegadas", "muelle"]:
				for r: Dictionary in _partida[lista]:
					if r.id == int(a.ref):
						return r
		return null
	return _de_json(a)


## Lo leído del JSON, como lo espera el núcleo: los enteros como int y los {"f64": hex} como el número que son.
func _de_json(v: Variant) -> Variant:
	match typeof(v):
		TYPE_FLOAT:
			return int(v) if v == floorf(v) and absf(v) < ENTERO_SEGURO else v
		TYPE_ARRAY:
			var lista := []
			for x: Variant in v:
				lista.append(_de_json(x))
			return lista
		TYPE_DICTIONARY:
			if v.size() == 1 and v.get("f64") is String:
				return (v.f64 as String).hex_decode().decode_double(0)
			var d := {}
			for k: Variant in v:
				d[k] = _de_json(v[k])
			return d
	return v


## Un dato del núcleo como lo dejaría JSON.stringify: sin las propiedades que son funciones (en una lista, null).
func _como_json(v: Variant) -> Variant:
	match typeof(v):
		TYPE_CALLABLE:
			return null
		TYPE_ARRAY:
			var lista := []
			for x: Variant in v:
				lista.append(_como_json(x))
			return lista
		TYPE_DICTIONARY:
			var d := {}
			for k: Variant in v:
				if not v[k] is Callable:
					d[k] = _como_json(v[k])
			return d
	return v
