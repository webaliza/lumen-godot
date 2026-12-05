extends SceneTree
## Servidor del núcleo: el otro lado de tools/comparar-godot.cjs.
## Uso: godot --headless --no-header --path . --script res://pruebas/servidor_nucleo.gd
##
## Lee órdenes de la entrada estándar (una en JSON por línea) y contesta a cada una con una línea de JSON en la salida
## estándar; no escribe nada más ahí (los avisos y errores de Godot van a la salida de error). Se queda con «la partida»
## (el estado que devuelve «nueva» o el que se le da con «fijar») y llama sobre ella a las funciones de Lumen.
## Termina cuando se cierra la entrada.
##
## Cómo se leen las líneas. Lo que llega se va juntando y se parte por los saltos de línea: da igual en cuántos trozos
## llegue (varias órdenes en una sola escritura, o una orden larga en varias). Godot no deja leer la entrada tal cual:
## OS.read_string_from_stdin quita los saltos de línea del final de cada trozo, y OS.read_buffer_from_stdin (Godot 4.7.2,
## Windows) devuelve el búfer entero sin decir cuánto ha leído, con restos de lecturas anteriores detrás. Por eso:
##   · Un trozo que acaba sin salto de línea a la vista puede ser una línea entera o el principio de una. Si se lee como
##     un objeto JSON, es una orden entera (el principio de un objeto JSON nunca es un objeto JSON). Si no, y empieza
##     por «{», es el principio de una orden y se espera al trozo siguiente. Y si no empieza por «{», no va a ser una
##     orden por mucho que se espere: se contesta ya que no se entiende.
##   · Un trozo vacío puede ser un salto de línea suelto o el final de la entrada: la entrada se da por cerrada cuando
##     llegan VACIAS_PARA_CERRAR seguidos (con la entrada cerrada, Godot los devuelve sin esperar).
##   · Las líneas van en ASCII (lo demás, como \uXXXX): un carácter de varios bytes podría llegar partido en dos trozos.
##
##   {"op":"exportaciones"}                        → {"nombres": {nombre: "function" | "object"}, "datos": {nombre: valor}}
##   {"op":"mulberry32","semilla":n,"cuantos":k}   → {"valores": [k tiradas]}
##   {"op":"usarRng","semilla":n | null}           → {"ok": true}   (inyecta un mulberry32(n) propio, o lo quita)
##   {"op":"config","ruta":"horda.porDia","valor":v} → {"ok": true} (cambia CONFIG en memoria)
##   {"op":"nueva","semilla":n,"modo":"campana"}   → {"estado": {…}}
##   {"op":"llamar","fn":"morning","args":[…],"conEstado":true} → {"ret": …, "esEstado": bool, "estado": {…}}
##   {"op":"fijar","estado":{…}}                   → {"ok": true}   (sustituye la partida)
##   {"op":"guardarYCargar","siempre":true}        → {"ok": true, "veces": n}   (desde ahora, y hasta que llegue con false:
##                                                    después de cada «nueva» y de cada «llamar», la partida se guarda en un
##                                                    texto con Partida.aTexto y se sigue con la que devuelve Partida.deTexto.
##                                                    veces: las que se ha guardado y cargado desde la orden anterior)
## Y además: {"noPortada": nombre} si Lumen todavía no tiene eso; {"error": true} si la función falla (Godot no tiene
## excepciones: un error de script durante la llamada cuenta como la excepción de JavaScript); y {"error": true,
## "motivo": …} si lo que falla no es el núcleo:
##   · "la orden no es un objeto JSON", "orden desconocida: …", "no hay partida: …": la orden no se entiende.
##   · "error interno del servidor": Godot ha dado un error mientras se atendía la orden, fuera de la llamada al núcleo
##     (a la orden le falta un campo, el estado de «fijar» no se puede leer…).
##   · "orden de claves JS en <ruta>": lo que se iba a contestar a «nueva» o a «llamar» no tiene las claves como las
##     tendría un objeto de JavaScript (ver Js.claves_mal). Quien lee el JSON con JavaScript no lo vería: al leerlo, las
##     claves numéricas se le colocan solas.
##   · "guardar y cargar: …": con «guardarYCargar», la partida no se puede guardar, o la que se carga no es, dato a
##     dato y tipo a tipo, la que se guardó (ver _guardar_y_cargar).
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
## espera el núcleo (ids, semillas, niveles de luz…). Las dos cosas las hace Js.de_json, la misma función con la que el
## núcleo carga una partida guardada (Partida.deTexto).

const LECTURA := 65536   # lo más que se lee de una vez; las líneas más largas llegan en varios trozos
const VACIAS_PARA_CERRAR := 3   # lecturas vacías seguidas que quieren decir que la entrada se ha cerrado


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
var _errores_vistos := 0       # errores de Godot que ya tienen dueño (los de una llamada al núcleo: son su {"error": true})
var _guardar_siempre := false  # con «guardarYCargar»: la partida se guarda y se vuelve a cargar tras cada «nueva» y cada «llamar»
var _veces_guardada := 0       # las veces que se ha guardado y cargado desde la última orden «guardarYCargar»


func _init() -> void:
	OS.add_logger(_oreja)
	for m: Dictionary in _fachada.get_script_method_list():
		_parametros[m.name] = m.args.size()
	var pendiente := ""   # el principio de una línea que todavía no ha llegado entera
	var vacias := 0
	while vacias < VACIAS_PARA_CERRAR:
		var trozo := OS.read_string_from_stdin(LECTURA)
		if trozo == "":
			vacias += 1
			continue
		vacias = 0
		var lineas := (pendiente + trozo).split("\n")
		for i in lineas.size() - 1:
			_linea(lineas[i], true)
		# El último pedazo: una línea entera (su salto de línea se lo ha quedado Godot) o el principio de una orden
		pendiente = "" if _linea(lineas[-1], false) else lineas[-1]
	_linea(pendiente, true)   # lo que quedara sin atender al cerrarse la entrada
	OS.remove_logger(_oreja)
	quit(0)


## Atiende una línea de la entrada: si no está en blanco, escribe la respuesta a su orden (o que no se entiende).
## entera = false: no se sabe si la línea ha llegado entera (ver arriba «Cómo se leen las líneas»); si resulta ser el
## principio de una orden, no se contesta nada y se devuelve false: hay que esperar al resto.
func _linea(texto: String, entera: bool) -> bool:
	texto = texto.strip_edges()
	if texto == "":
		return true
	var lector := JSON.new()
	if lector.parse(texto) == OK and lector.data is Dictionary:
		print(Js.json(_responder(lector.data)))
	elif not entera and texto.begins_with("{"):
		return false
	else:
		print(Js.json({"error": true, "motivo": "la orden no es un objeto JSON"}))
	return true


## La respuesta a una orden. Un error de Godot que no venga de la llamada al núcleo (esos los recogen «nueva» y
## «llamar», y son su {"error": true}) es un fallo de la orden o de este servidor, y se dice.
func _responder(o: Dictionary) -> Dictionary:
	_errores_vistos = _oreja.errores
	var respuesta := _atender(o)
	if _oreja.errores != _errores_vistos:
		return {"error": true, "motivo": "error interno del servidor"}
	return respuesta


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
			var semilla := int(o.semilla)
			var modo: Variant = o.modo
			var S: Variant = _fachada.callv("newGame", [semilla, modo])
			if _fallo_del_nucleo() or not S is Dictionary:
				return {"error": true}
			_partida = S
			var mal := _guardar_y_cargar()
			if mal != "":
				return {"error": true, "motivo": mal}
			return _con_las_claves_en_orden({"estado": _partida})
		"llamar":
			return _llamar(o)
		"fijar":
			var estado: Variant = _de_json(o.estado)
			if not estado is Dictionary:
				return {"error": true, "motivo": "el estado de «fijar» no es un objeto"}
			_partida = estado
			return {"ok": true}
		"guardarYCargar":
			_guardar_siempre = Js.cierto(o.get("siempre"))
			var veces := _veces_guardada
			_veces_guardada = 0
			return {"ok": true, "veces": veces}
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
	if _oreja.errores != _errores_vistos:
		return {}   # la orden está mal (se dice en _responder): no se llama al núcleo
	var ret: Variant = _fachada.callv(fn, args)
	if _fallo_del_nucleo():
		return {"error": true}
	var es_estado: bool = ret is Dictionary and _partida is Dictionary and is_same(ret, _partida)
	var mal := _guardar_y_cargar()   # lo que se contesta (y con lo que se sigue) es ya la partida cargada
	if mal != "":
		return {"error": true, "motivo": mal}
	var respuesta := {"ret": null if es_estado else ret, "esEstado": es_estado}
	if not o.get("sinEstado", false):
		respuesta["estado"] = _partida
	return _con_las_claves_en_orden(respuesta)


## ¿Ha dado Godot algún error desde la última vez que se miró? Se pregunta justo después de llamar al núcleo: esos
## errores son «la excepción» de la función, no un fallo del servidor.
func _fallo_del_nucleo() -> bool:
	var fallo := _oreja.errores != _errores_vistos
	_errores_vistos = _oreja.errores
	return fallo


## Con «guardarYCargar» puesto (y una partida): guarda la partida en un texto (Partida.aTexto), la carga de ese texto
## (Partida.deTexto) y desde aquí se sigue con la cargada. Devuelve "" si todo va bien y, si no, el motivo: Godot da un
## error al guardar o al cargar, el texto no se puede leer, o la partida cargada no es, dato a dato y tipo a tipo, la que
## se guardó. Eso último se mira con var_to_bytes, que no perdona nada: un 3 no es un 3.0, un número con decimales
## tiene que volver bit a bit, las claves tienen que ser String y estar en su orden. Que además se siga jugando igual
## lo ve el comparador, llamada a llamada.
func _guardar_y_cargar() -> String:
	if not _guardar_siempre or not _partida is Dictionary:
		return ""
	var errores := _oreja.errores
	var texto := Partida.aTexto(_partida)
	var cargada := Partida.deTexto(texto)
	if _oreja.errores != errores:
		_errores_vistos = _oreja.errores
		return "guardar y cargar: Godot da un error al guardar o al cargar la partida"
	if cargada.is_empty() and not _partida.is_empty():
		return "guardar y cargar: Partida.deTexto no lee lo que escribe Partida.aTexto"
	if var_to_bytes(cargada) != var_to_bytes(_partida):
		var otra_vez := Partida.aTexto(cargada)
		if otra_vez == texto:
			return "guardar y cargar: la partida cargada no es la guardada (en algo que el texto no dice: el tipo de una clave o de una lista)"
		var i := 0
		while i < texto.length() and i < otra_vez.length() and texto[i] == otra_vez[i]:
			i += 1
		return "guardar y cargar: la partida cargada no es la guardada (se guardó …%s y, al cargarla, es …%s)" % [texto.substr(maxi(0, i - 60), 120), otra_vez.substr(maxi(0, i - 60), 120)]
	_partida = cargada
	_veces_guardada += 1
	return ""


## La respuesta, si sus diccionarios tienen las claves como un objeto de JavaScript; si no, el error que lo dice.
func _con_las_claves_en_orden(respuesta: Dictionary) -> Dictionary:
	for parte: String in ["ret", "estado"]:
		var mal: Variant = Js.claves_mal(respuesta.get(parte))
		if mal != null:
			return {"error": true, "motivo": "orden de claves JS en %s%s" % [parte, mal]}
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


## Lo leído del JSON, como lo espera el núcleo: los enteros como int y los {"f64": hex} como el número que son
## (Js.de_json, la misma función con la que el núcleo carga una partida guardada). Un {"f64": …} que no se puede leer
## es un error de la orden: se da por la salida de error y _responder contesta «error interno del servidor».
func _de_json(v: Variant) -> Variant:
	var mal := []
	var leido: Variant = Js.de_json(v, mal)
	if not mal.is_empty():
		push_error("servidor del núcleo: la orden trae un número que no se puede leer ({%s})" % mal[0])
	return leido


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
