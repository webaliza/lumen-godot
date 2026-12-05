class_name Js
## Las diferencias de JavaScript que el port tiene que reproducir.
##
## El núcleo web está escrito en TypeScript, y algunas operaciones no dan lo mismo en GDScript: la división de dos
## enteros, el redondeo de las mitades, la ordenación con empates, cómo se escribe un número en un texto… Todo eso pasa
## por aquí, y el resto del núcleo usa estas funciones en lugar de las de Godot.
## Se prueban contra lo que da Node (pruebas/pruebas.gd y tools/esperados-js.cjs).
##
## Ojo con los nombres: dentro de cualquier script, round(x), fmod(a, b) o clamp(v, a, b) a secas son las funciones de
## Godot. Las de JavaScript se llaman siempre con su clase delante: Js.round(x), Js.fmod(a, b), Azar.clamp(v, a, b).

const _DOS_52 := 1 << 52
const _DOS_53 := 9007199254740992.0
const _ENTERO_SEGURO := 9007199254740992   # 2^53: hasta aquí, un número con decimales guarda exactos todos los enteros
const _INDICE_MAX := 4294967294   # el mayor «índice» de JavaScript (2^32 - 2)
const _MASCARA_32 := 0xffffffff
## Los enteros grandes (ver más abajo) llevan «cifras» de 28 bits.
const _BITS := 28
const _MASCARA := (1 << 28) - 1


# ------------------------------ aritmética ------------------------------

## a / b de JavaScript: siempre con decimales (en GDScript, 5 / 2 con dos enteros da 2).
static func div(a: Variant, b: Variant) -> float:
	return float(a) / float(b)


## Math.round: al entero más cercano, y las mitades siempre hacia arriba (-2,5 → -2; el round de Godot da -3).
## No es floor(x + 0.5): esa suma ya redondea por su cuenta y falla con 0.49999999999999994 y con los impares grandes.
static func round(x: Variant) -> float:
	var v := float(x)
	var suelo := floorf(v)
	return suelo + 1.0 if v - suelo >= 0.5 else suelo   # la resta es exacta


## a % b de JavaScript con decimales: el resto lleva el signo del dividendo (-7.5 % 2 → -1.5).
## El % de GDScript solo vale para enteros (y con enteros da lo mismo que el de JavaScript).
static func fmod(a: Variant, b: Variant) -> float:
	return fmod(float(a), float(b))   # este fmod es el de Godot (ver la nota de los nombres, arriba)


## Math.imul: el producto de dos enteros, quedándose con los 32 bits de abajo, con signo.
static func imul(a: int, b: int) -> int:
	var a0 := a & 0xffff
	var a1 := (a & _MASCARA_32) >> 16
	var b0 := b & 0xffff
	var b1 := (b & _MASCARA_32) >> 16
	# Por trozos de 16 bits, para que nada se salga de los 64 bits de un entero de GDScript
	return i32(a0 * b0 + (((a1 * b0 + a0 * b1) & 0xffff) << 16))


## x >>> 0: los 32 bits de abajo, sin signo (de 0 a 4294967295).
static func u32(x: int) -> int:
	return x & _MASCARA_32


## x | 0: los 32 bits de abajo, con signo (de -2147483648 a 2147483647).
static func i32(x: int) -> int:
	var v := x & _MASCARA_32
	return v - 0x100000000 if v >= 0x80000000 else v


# ------------------------------ sí o no, y números que no lo son ------------------------------

## !!x de JavaScript: lo que vale por «sí» en un «if (x)», en un «x || y» o en un «x ? a : b». No es lo que vale por
## «sí» en GDScript: en JavaScript una lista o un objeto vacíos valen por «sí» (en GDScript, por «no») y un NaN, por
## «no» (en GDScript, por «sí»). Lo que llega de fuera del núcleo y se usa como un sí o un no pasa por aquí.
static func cierto(x: Variant) -> bool:
	match typeof(x):
		TYPE_NIL:
			return false
		TYPE_BOOL:
			return x
		TYPE_INT:
			return x != 0
		TYPE_FLOAT:
			return x != 0.0 and not is_nan(x)
		TYPE_STRING, TYPE_STRING_NAME:
			return not x.is_empty()
	return true   # listas, diccionarios (también vacíos), funciones…


## typeof x === 'number'.
static func es_numero(x: Variant) -> bool:
	return x is int or x is float


## a === b de JavaScript donde se comparan dos números (un id con otro, por ejemplo): lo que no es un número no es
## igual a ningún número. En GDScript, comparar un número con un texto es un error, no un «no».
static func mismo_numero(a: Variant, b: Variant) -> bool:
	return es_numero(a) and es_numero(b) and a == b


# ------------------------------ listas y objetos ------------------------------

## lista.indexOf(x) de JavaScript con un objeto: la posición de ese mismo diccionario (no de uno igual: el == de
## GDScript compara el contenido), o -1.
static func indice(lista: Array, x: Variant) -> int:
	for i in lista.size():
		if is_same(lista[i], x):
			return i
	return -1



## arr.sort(cmp) de JavaScript: ordena la propia lista y es estable (los que empatan siguen en el orden en que estaban;
## sort_custom de Godot no lo garantiza). cmp(a, b) devuelve un número, como en JavaScript: negativo si a va antes,
## positivo si va después, 0 si empatan.
static func ordenar(arr: Array, cmp: Callable) -> void:
	if arr.size() < 2:
		return
	var ordenada := _ordenada(arr, cmp)
	for i in arr.size():
		arr[i] = ordenada[i]


## Ordenación por fusión: devuelve la lista ordenada (la que recibe no se toca).
static func _ordenada(lista: Array, cmp: Callable) -> Array:
	if lista.size() < 2:
		return lista
	var mitad := lista.size() >> 1
	var a := _ordenada(lista.slice(0, mitad), cmp)
	var b := _ordenada(lista.slice(mitad), cmp)
	var r := []
	var i := 0
	var j := 0
	while i < a.size() and j < b.size():
		if cmp.call(a[i], b[j]) > 0:   # el de la derecha solo pasa delante si va estrictamente antes
			r.append(b[j])
			j += 1
		else:
			r.append(a[i])
			i += 1
	while i < a.size():
		r.append(a[i])
		i += 1
	while j < b.size():
		r.append(b[j])
		j += 1
	return r


## obj[k] = v cuando k es un número (como «decisiones» del barco, que va por id de refugiado). En JavaScript las claves
## que son enteros no negativos salen las primeras y de menor a mayor, se pongan en el orden que se pongan; un Dictionary
## de Godot las deja en el orden en que se pusieron. Aquí se pone la clave (como texto) y se deja el diccionario ordenado
## como lo dejaría JavaScript.
static func poner_clave_numerica(d: Dictionary, k: int, v: Variant) -> void:
	var clave := str(k)
	if d.has(clave) or k < 0:   # cambiar un valor no mueve la clave; una negativa no es un índice: va al final, como texto
		d[clave] = v
		return
	var antes := d.duplicate()
	var numeros: Array[int] = [k]
	var textos := []
	for c: Variant in antes:
		if c is String and c.is_valid_int() and int(c) >= 0 and str(int(c)) == c:
			numeros.append(int(c))
		else:
			textos.append(c)
	numeros.sort()
	d.clear()
	for n in numeros:
		d[str(n)] = v if n == k else antes[str(n)]
	for c: Variant in textos:
		d[c] = antes[c]


## JSON.stringify(v): en el orden de las claves y con todos los decimales (el de Godot, sin más, ordena las claves y
## recorta los decimales). Los números con decimales no salen siempre con las mismas cifras que en JavaScript, pero sí
## con unas que, leídas, dan el mismo número.
static func json(v: Variant) -> String:
	return JSON.stringify(v, "", false, true)


## v, listo para escribirse como JSON (con Js.json) y volver a leerse sin perder nada. Hace falta porque el JSON, leído
## con Godot, pierde dos cosas: todos los números vuelven como float (un 3 y un 3.0 ya no se distinguen) y los que
## tienen decimales pueden volver cambiados en el último bit (el lector de Godot no es exacto). Así que:
##   · un int se queda como está (en el texto, «3»): al leerlo vuelve como int (ver de_json);
##   · un float, tenga o no decimales, va como {"f64": "<sus 8 bytes en hexadecimal>"} (los que escribe
##     PackedByteArray.encode_double: el formato que ya usan el comparador y las pruebas), y vuelve bit a bit;
##   · un int que no cabe exacto en un float (de 2^53 en adelante) va como {"i64": "<el número, en texto>"};
##   · las claves de los diccionarios van como texto (un StringName vuelve como String) y en su orden.
## (Por eso un diccionario que tuviera la sola clave "f64" o "i64" con un texto se leería después como un número: el
## estado de una partida no tiene ninguno así.)
## Devuelve una copia: v no se toca. Solo vale para lo que cabe en un JSON (null, sí o no, números, textos, listas y
## diccionarios, que es todo lo que lleva el estado de una partida); en lugar de cualquier otra cosa (una función, un
## objeto, un Vector2…) va un null, y se apunta su tipo en «mal», la lista que pasa quien quiera saberlo.
static func para_json(v: Variant, mal: Array = []) -> Variant:
	match typeof(v):
		TYPE_NIL, TYPE_BOOL, TYPE_STRING:
			return v
		TYPE_INT:
			return v if v > -_ENTERO_SEGURO and v < _ENTERO_SEGURO else {"i64": str(v)}
		TYPE_FLOAT:
			var bytes := PackedByteArray()
			bytes.resize(8)
			bytes.encode_double(0, v)
			return {"f64": bytes.hex_encode()}
		TYPE_STRING_NAME:
			return String(v)
		TYPE_ARRAY:
			var lista := []
			lista.resize(v.size())
			var i := 0
			for x: Variant in v:
				# Lo que va tal cual (casi todo: textos, sí o no, null y enteros corrientes) no pasa por otra llamada: se
				# guarda el estado entero cada vez, y así cuesta menos
				var t := typeof(x)
				lista[i] = x if t == TYPE_STRING or t == TYPE_BOOL or t == TYPE_NIL or (t == TYPE_INT and x > -_ENTERO_SEGURO and x < _ENTERO_SEGURO) else para_json(x, mal)
				i += 1
			return lista
		TYPE_DICTIONARY:
			var d := {}
			for k: Variant in v:
				var x: Variant = v[k]
				var t := typeof(x)
				d[k if typeof(k) == TYPE_STRING else str(k)] = x if t == TYPE_STRING or t == TYPE_BOOL or t == TYPE_NIL or (t == TYPE_INT and x > -_ENTERO_SEGURO and x < _ENTERO_SEGURO) else para_json(x, mal)
			return d
	mal.append(type_string(typeof(v)))
	return null


## Lo leído de un JSON (JSON.parse de Godot), como lo espera el núcleo: los números enteros como int (el lector los da
## todos como float, y el núcleo espera int en los ids, las semillas, los días, S.rng…), y los {"f64": hex} y los
## {"i64": texto} de para_json, como el número que son. Devuelve una copia, con las claves en el mismo orden.
## Ojo: un número entero suelto vuelve siempre como int. Quien escribe con para_json no pierde nada (sus float van
## todos como {"f64": …}); quien escribe con JavaScript (el comparador) no distingue 3 de 3.0, y recibe int.
## Un diccionario con la sola clave "f64" o "i64" y un texto es siempre un número: si el texto no lo es (un archivo
## estropeado), en su lugar va un null y se apunta en «mal», la lista que pasa quien quiera saberlo.
static func de_json(v: Variant, mal: Array = []) -> Variant:
	match typeof(v):
		TYPE_FLOAT:
			return int(v) if v == floorf(v) and absf(v) < _DOS_53 else v
		TYPE_ARRAY:
			var lista := []
			lista.resize(v.size())
			var i := 0
			for x: Variant in v:
				# Solo las listas y los diccionarios pasan por otra llamada (como en para_json)
				var t := typeof(x)
				if t == TYPE_ARRAY or t == TYPE_DICTIONARY:
					lista[i] = de_json(x, mal)
				elif t == TYPE_FLOAT:
					lista[i] = int(x) if x == floorf(x) and absf(x) < _DOS_53 else x
				else:
					lista[i] = x
				i += 1
			return lista
		TYPE_DICTIONARY:
			if v.size() == 1:
				var f: Variant = v.get("f64")
				if f is String:
					if f.length() == 16 and f.is_valid_hex_number() and f[0] != "-" and f[0] != "+":
						return (f as String).hex_decode().decode_double(0)
					mal.append("f64: " + f)
					return null
				var e: Variant = v.get("i64")
				if e is String:
					if e.is_valid_int():
						return int(e)
					mal.append("i64: " + e)
					return null
			var d := {}
			for k: Variant in v:
				var x: Variant = v[k]
				var t := typeof(x)
				if t == TYPE_ARRAY or t == TYPE_DICTIONARY:
					d[k] = de_json(x, mal)
				elif t == TYPE_FLOAT:
					d[k] = int(x) if x == floorf(x) and absf(x) < _DOS_53 else x
				else:
					d[k] = x
			return d
	return v


## Busca en v (y en todo lo que lleve dentro) un diccionario cuyas claves no estén como las de un objeto de JavaScript:
## todas de texto (String: un StringName no vale) y, si alguna es un «índice» (un entero de 0 a 2^32 - 2 escrito sin
## adornos: "0", "7", "12"; no "07" ni "-1"), los índices primero y de menor a mayor. Un objeto de JavaScript las tiene
## siempre así, se pongan en el orden que se pongan; un Dictionary de Godot, en el orden en que se pusieron (para eso
## está poner_clave_numerica). Devuelve null si todo está bien y, si no, la ruta del primer diccionario que falla, vista
## desde v ("" si es el propio v).
## Sirve para vigilar el estado de una partida: lo mira el servidor del núcleo en cada respuesta, y las pruebas, después
## de guardar y cargar. Como se llama con el estado entero, solo entra en lo que es diccionario o lista, y mira primero
## lo que casi nunca pasa (que una clave empiece por una cifra).
static func claves_mal(v: Variant) -> Variant:
	var tipo := typeof(v)
	if tipo == TYPE_DICTIONARY:
		var ultimo := -1
		var hay_texto := false
		for k: Variant in v:
			if typeof(k) != TYPE_STRING:
				return ""
			var c: String = k
			# Solo puede ser un índice si empieza por una cifra («:» es el carácter que sigue al «9») y no tiene más
			# de diez (con más, además, no cabría en un entero de Godot)
			if c < ":" and c >= "0" and c.length() <= 10 and c.is_valid_int() and str(int(c)) == c and int(c) <= _INDICE_MAX:
				if hay_texto or int(c) < ultimo:
					return ""
				ultimo = int(c)
			else:
				hay_texto = true
			var x: Variant = v[k]
			var t := typeof(x)
			if t == TYPE_DICTIONARY or t == TYPE_ARRAY:
				var mal: Variant = claves_mal(x)
				if mal != null:
					return ".%s%s" % [k, mal]
	elif tipo == TYPE_ARRAY:
		var i := 0
		for x: Variant in v:
			var t := typeof(x)
			if t == TYPE_DICTIONARY or t == TYPE_ARRAY:
				var mal: Variant = claves_mal(x)
				if mal != null:
					return "[%d]%s" % [i, mal]
			i += 1
	return null


# ------------------------------ números en los textos ------------------------------

## String(x) y `${x}` de JavaScript: un entero sale sin decimales («3», no «3.0») y un número con decimales, con las
## menos cifras que hacen falta para volver al mismo número («0.30000000000000004», «2.6666666666666665», «1e-7»).
static func texto(x: Variant) -> String:
	match typeof(x):
		TYPE_INT:
			return str(x)
		TYPE_FLOAT:
			return _texto_de_decimal(x)
	return str(x)


static func _texto_de_decimal(x: float) -> String:
	if is_nan(x):
		return "NaN"
	if is_inf(x):
		return "Infinity" if x > 0.0 else "-Infinity"
	if x == floorf(x) and absf(x) < _DOS_53:
		return str(int(x))   # un entero que cabe exacto (también el cero, con o sin signo)
	var signo := "-" if x < 0.0 else ""
	var cifras_y_exponente := _cifras_mas_cortas(absf(x))
	var cifras: String = cifras_y_exponente[0]
	var n: int = cifras_y_exponente[1]   # el número es 0,cifras × 10^n
	var k := cifras.length()
	# Las cuatro formas de Number::toString (ECMAScript)
	if k <= n and n <= 21:
		return signo + cifras + "0".repeat(n - k)
	if 0 < n and n <= 21:
		return signo + cifras.left(n) + "." + cifras.substr(n)
	if -6 < n and n <= 0:
		return signo + "0." + "0".repeat(-n) + cifras
	var e := n - 1
	var mantisa := cifras if k == 1 else cifras.left(1) + "." + cifras.substr(1)
	return signo + mantisa + "e" + ("+" if e >= 0 else "-") + str(absi(e))


## x.toFixed(n) de JavaScript: n decimales, redondeando el valor exacto que hay en memoria (1.005 es en realidad
## 1.00499999999999989…, así que toFixed(2) da «1.00») y con las mitades exactas alejándose del cero (1.25 → «1.3»).
static func to_fixed(x: Variant, n: int) -> String:
	var v := float(x)
	if is_nan(v) or is_inf(v) or absf(v) >= 1e21:
		return _texto_de_decimal(v)
	# |x| = r / s, exacto
	var partes := _mantisa_y_exponente(absf(v))
	var r := _g(partes[0])
	var s := _g(1)
	if partes[1] >= 0:
		r = _g_por_dos_elevado(r, partes[1])
	else:
		s = _g_por_dos_elevado(s, -partes[1])
	# El entero más cercano a |x| × 10^n (las mitades, hacia arriba): la parte entera de (2·r·10^n + s) / (2·s)
	var p := _g_por(r, 2)
	for i in n:
		p = _g_por(p, 10)
	var cifras := _g_cociente(_g_mas(p, s), _g_por(s, 2))
	cifras = "0".repeat(maxi(0, n + 1 - cifras.length())) + cifras
	var signo := "-" if v < 0.0 else ""
	if n <= 0:
		return signo + cifras
	return signo + cifras.left(cifras.length() - n) + "." + cifras.right(n)


## Un número positivo como mantisa × 2^exponente, con la mantisa entera (de 53 bits como mucho): [mantisa, exponente].
static func _mantisa_y_exponente(x: float) -> Array[int]:
	var bytes := PackedByteArray()
	bytes.resize(8)
	bytes.encode_double(0, x)
	var bits := bytes.decode_s64(0)
	var exponente := (bits >> 52) & 0x7ff
	var fraccion := bits & (_DOS_52 - 1)
	if exponente == 0:
		return [fraccion, -1074]   # el cero y los números más pequeños (sin el bit de delante)
	return [fraccion | _DOS_52, exponente - 1075]


## Las cifras decimales más cortas que identifican a x (positivo y finito), y dónde va la coma: [cifras, n], con
## x ≈ 0,cifras × 10^n. De todas las posibles con ese número de cifras, las más cercanas a x: lo mismo que hace
## JavaScript. (String.num_scientific de Godot casi siempre coincide, pero no siempre: unas pocas veces de cada diez
## mil da otra última cifra.) Es el algoritmo de Steele y White en la versión de Burger y Dybvig, con enteros grandes.
static func _cifras_mas_cortas(x: float) -> Array:
	var partes := _mantisa_y_exponente(x)
	var m := partes[0]
	var e := partes[1]
	var par := (m & 1) == 0   # con mantisa par, los dos límites del intervalo también se leen como x
	# x = r / s; por arriba, el intervalo de los decimales que se leen como x llega hasta (r + mas) / s; por abajo, hasta (r - menos) / s
	var r: PackedInt64Array
	var s: PackedInt64Array
	var mas: PackedInt64Array
	var menos: PackedInt64Array
	if e >= 0:
		r = _g_por_dos_elevado(_g(m), e + 1)
		s = _g(2)
		mas = _g_por_dos_elevado(_g(1), e)
		menos = mas
	else:
		r = _g_por(_g(m), 2)
		s = _g_por_dos_elevado(_g(1), -e + 1)
		mas = _g(1)
		menos = mas
	if m == _DOS_52 and e > -1074:   # una potencia de dos: el vecino de abajo está a la mitad de distancia
		r = _g_por(r, 2)
		s = _g_por(s, 2)
		mas = _g_por(mas, 2)
	# Se busca n para que el límite de arriba quede entre 0,1 y 1
	var n := 0
	while true:
		var c := _g_cmp(_g_mas(r, mas), s)
		if c > 0 or (par and c == 0):
			s = _g_por(s, 10)
			n += 1
		else:
			break
	while true:
		var c := _g_cmp(_g_por(_g_mas(r, mas), 10), s)
		if c < 0 or (not par and c == 0):
			r = _g_por(r, 10)
			mas = _g_por(mas, 10)
			menos = _g_por(menos, 10)
			n -= 1
		else:
			break
	# Cifra a cifra, hasta que lo que queda ya cabe en el intervalo
	var cifras := ""
	while true:
		r = _g_por(r, 10)
		mas = _g_por(mas, 10)
		menos = _g_por(menos, 10)
		var d := 0
		while _g_cmp(r, s) >= 0:
			r = _g_menos(r, s)
			d += 1
		var c_abajo := _g_cmp(r, menos)
		var c_arriba := _g_cmp(_g_mas(r, mas), s)
		var basta_abajo := c_abajo < 0 or (par and c_abajo == 0)     # cortando aquí (cifra d) ya se lee como x
		var basta_arriba := c_arriba > 0 or (par and c_arriba == 0)  # subiendo la cifra (d + 1) ya se lee como x
		if not basta_abajo and not basta_arriba:
			cifras += str(d)
			continue
		if basta_abajo and basta_arriba:
			# Valen las dos: la más cercana a x y, si x está justo en medio, la par (como dice ECMAScript)
			var c_medio := _g_cmp(_g_por(r, 2), s)
			cifras += str(d if c_medio < 0 or (c_medio == 0 and (d & 1) == 0) else d + 1)
		else:
			cifras += str(d if basta_abajo else d + 1)
		break
	return [cifras, n]


# ------------------------------ enteros grandes ------------------------------
# Para las dos funciones de arriba hacen falta enteros de más de 64 bits (sin signo). Van en un PackedInt64Array, en
# «cifras» de 28 bits, de menos a más peso y sin ceros delante (el cero es la lista vacía). Todas devuelven una lista nueva.

static func _g(n: int) -> PackedInt64Array:
	var a := PackedInt64Array()
	while n > 0:
		a.append(n & _MASCARA)
		n >>= _BITS
	return a


## a × k, con k entre 1 y 2^28.
static func _g_por(a: PackedInt64Array, k: int) -> PackedInt64Array:
	var r := PackedInt64Array()
	var acarreo := 0
	for cifra in a:
		var p := cifra * k + acarreo
		r.append(p & _MASCARA)
		acarreo = p >> _BITS
	while acarreo > 0:
		r.append(acarreo & _MASCARA)
		acarreo >>= _BITS
	return r


## a × 2^n.
static func _g_por_dos_elevado(a: PackedInt64Array, n: int) -> PackedInt64Array:
	var r := a
	while n > 0:
		var paso := mini(n, _BITS)
		r = _g_por(r, 1 << paso)
		n -= paso
	return r


static func _g_mas(a: PackedInt64Array, b: PackedInt64Array) -> PackedInt64Array:
	var r := PackedInt64Array()
	var acarreo := 0
	for i in maxi(a.size(), b.size()):
		var suma := acarreo + (a[i] if i < a.size() else 0) + (b[i] if i < b.size() else 0)
		r.append(suma & _MASCARA)
		acarreo = suma >> _BITS
	if acarreo > 0:
		r.append(acarreo)
	return r


## a - b, con a >= b.
static func _g_menos(a: PackedInt64Array, b: PackedInt64Array) -> PackedInt64Array:
	var r := PackedInt64Array()
	var debe := 0
	for i in a.size():
		var resta := a[i] - debe - (b[i] if i < b.size() else 0)
		debe = 1 if resta < 0 else 0
		r.append(resta + (_MASCARA + 1) * debe)
	while not r.is_empty() and r[-1] == 0:
		r.remove_at(r.size() - 1)
	return r


## Negativo si a < b, 0 si son iguales, positivo si a > b.
static func _g_cmp(a: PackedInt64Array, b: PackedInt64Array) -> int:
	if a.size() != b.size():
		return a.size() - b.size()
	for i in range(a.size() - 1, -1, -1):
		if a[i] != b[i]:
			return a[i] - b[i]
	return 0


## La parte entera de p / q, escrita en decimal. Sin dividir: cifra a cifra, restando q × 10^i.
static func _g_cociente(p: PackedInt64Array, q: PackedInt64Array) -> String:
	var escalas: Array[PackedInt64Array] = [q]   # q × 10^i
	while _g_cmp(p, escalas[-1]) >= 0:
		escalas.append(_g_por(escalas[-1], 10))
	var cifras := ""
	for i in range(escalas.size() - 2, -1, -1):
		var d := 0
		while _g_cmp(p, escalas[i]) >= 0:
			p = _g_menos(p, escalas[i])
			d += 1
		cifras += str(d)
	return cifras if cifras != "" else "0"
