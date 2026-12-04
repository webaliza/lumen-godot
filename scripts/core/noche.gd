class_name Noche
## ------------------------------ NOCHE -----------------------------
## La defensa y su previsión, las tareas de los refugiados (orden, avisos y resolución), la cena y la noche entera.
## Igual que src/core/noche.ts del núcleo web: mismos nombres, mismas cuentas, mismos textos y las mismas tiradas en el
## mismo orden.
##
## Cosas de JavaScript que aquí se escriben de otra manera:
##   · Las ordenaciones (.sort) van con Js.ordenar, que es estable como la de JavaScript: quién dispara primero, a qué
##     herido se atiende antes, en qué orden se resuelven las tareas y quién cena antes dependen de cómo quedan los que
##     empatan.
##   · «break» dentro de un «switch» que está dentro de un «for» pasa a la tarea siguiente: aquí, «continue».
##   · cerrarRecogida es en el original una función dentro de resolverTareas que cambia las variables de fuera; aquí es
##     _cerrarRecogida, y lo que se va recogiendo viaja en un diccionario («cuenta»).
##   · Las cifras que el original redondea (Math.round) quedan como enteros, para que el estado siga teniendo enteros
##     donde el de JavaScript los tiene.


# ---------------------- DEFENSA Y PREVISIÓN -----------------------

static func defensores(S: Dictionary) -> Array:
	return S.refugiados.filter(func(r: Dictionary) -> bool: return Refugiados.puedeTrabajar(r) and r.tarea == "defender")


## Defensa pasiva: vallas (hasta el máximo) más los refuerzos permanentes.
static func defensaPasiva(S: Dictionary) -> float:
	var D: Dictionary = Config.CONFIG.defensa
	return min(D.pasivaMax, D.pasivaBase + Js.div(S.vallas, D.vallasDivisor)) + D.refuerzoPasiva * S.refuerzos


## El guardia a sueldo aporta su defensa fija salvo la noche en que se queda sin cenar.
static func defensaGuardia(S: Dictionary) -> Variant:
	return Config.CONFIG.defensa.guardia if S.guardia and not S.hoy.guardiaSinCenar else 0


static func valorDefensa(r: Dictionary) -> float:
	return Config.CONFIG.tareas.defender.defensa * Refugiados.factorTarea(r, "defender") * Refugiados.eficacia(r)


static func valorMunicion(r: Dictionary) -> float:
	var suya: Variant = Refugiados.exp(r).get("municion")
	return (suya if suya else Config.CONFIG.tareas.defender.municion) * Refugiados.eficacia(r)


## Defensa total. Si horda es un número (la noche de verdad), dispara solo quien hace falta, por orden de puntería, y cada
## uno gasta balas al azar (CONFIG.balas: tira del azar de la partida). Si es null (previsión), cuenta a todos los que
## tendrían balas, a gasto medio y sin tocar el azar. Quien dispara con menos balas de las que le tocan gasta las que
## queden, y solo suma su munición si quedaban al menos minimoUtil. Devuelve también cuántos disparan con efecto (tiran)
## y el abanico de balas que pueden gastar entre todos.
static func calcularDefensa(S: Dictionary, horda: Variant) -> Dictionary:
	var B: Dictionary = Config.CONFIG.balas
	var ds := defensores(S)
	var pasiva := defensaPasiva(S)
	var guardia: Variant = defensaGuardia(S)
	var total: float = pasiva + guardia
	for r: Dictionary in ds:
		total += valorDefensa(r)
	var sinMunicion := total
	var usada: Variant = 0
	var tiran := 0
	var orden := ds.duplicate()
	Js.ordenar(orden, func(a: Dictionary, b: Dictionary) -> float: return Noche.valorMunicion(b) - Noche.valorMunicion(a))
	for r: Dictionary in orden:
		var quedan: Variant = S.municion - usada
		if quedan <= 0:
			break
		if horda != null and total >= horda:
			break
		usada += min(quedan, Diario.gastoBalas(S) if horda != null else Diario.balasMedia())
		if quedan >= B.minimoUtil:
			total += valorMunicion(r)
			tiran += 1
	return { "pasiva": pasiva, "guardia": guardia, "sinMunicion": sinMunicion, "total": total, "usada": usada, "n": ds.size(), "tiran": tiran,
		"balasMin": min(S.municion, tiran * B.gastoMin), "balasMax": min(S.municion, tiran * B.gastoMax) }


## Previsión de la horda de esta noche (±margen) para un nivel de luz dado, con el desglose de la defensa. Con la luz apagada no hay asalto.
static func prevision(S: Dictionary, nivel: Variant) -> Dictionary:
	var H: Dictionary = Config.CONFIG.horda
	var L: Dictionary = Config.CONFIG.luz.niveles[nivel]
	var apagada: bool = nivel == 0
	var N: float = S.notoriedad * (Config.CONFIG.notoriedad.retencionApagada if apagada else Config.CONFIG.notoriedad.retencion) + L.atraccion
	var base: float = H.base + H.porDia * S.dia + N
	var def := calcularDefensa(S, null)
	var refuerzos: Variant = Config.CONFIG.defensa.refuerzoPasiva * S.refuerzos
	return {
		"apagada": apagada, "notoriedad": N,
		"min": 0 if apagada else base * (1 - H.margenPrevision) + S.hoy.hordaExtra,
		"max": 0 if apagada else base * (1 + H.margenPrevision) + S.hoy.hordaExtra,
		"defensa": def.total, "sinMunicion": def.sinMunicion, "defensores": def.n,
		"pasiva": def.pasiva, "vallas": def.pasiva - refuerzos, "refuerzos": refuerzos, "guardia": def.guardia,
		"brazos": def.sinMunicion - def.pasiva - def.guardia, "municion": def.total - def.sinMunicion,
		"tiran": def.tiran, "balasMin": def.balasMin, "balasMax": def.balasMax   # v0.4.5: balas que pueden gastarse si disparan todos
	}


## La estructura más dañada (null si las tres están enteras): es la que arregla quien repara.
static func estructuraMasDebil(S: Dictionary) -> Variant:
	var mejor: Variant = null
	for e: String in ["vallas", "puertas", "torre"]:
		if S[e] >= Config.CONFIG.limites.estructura:
			continue
		if mejor == null or S[e] < S[mejor]:
			mejor = e
	return mejor


# ------------------- TAREAS: ORDEN Y AVISOS (v0.4.2) -------------------

## Orden en que se resuelven las tareas al caer la noche, sea cual sea el orden de las camas:
##  1. Las que traen recursos: rebuscar (materiales, munición o combustible), cazar (gasta una bala: va detrás de
##     rebuscar, que puede traerla), pescar, bayas y recoger agua (v0.4.4).
##  2. Los cuidados: curarse y curar. Quien vuelve herido de tierra o del monte ya puede ser atendido esa misma noche.
##  3. Las que gastan materiales: reparar y lámpara (1 material, lo urgente) antes que reforzar (6, la inversión).
##  4. La casa: cocinar (con lo pescado y recogido ya en la despensa), animar y descansar.
## Así lo recogido ese día ya puede usarse. Defender no se resuelve aquí: cuenta en el asalto.
## Dentro de una misma tarea se respeta el orden de las camas.
const ORDEN_TAREAS: Array = ["rebuscar", "cazar", "pescar", "bayas", "agua", "curarse", "curar", "reparar", "lampara", "reforzar", "cocinar", "animar", "descansar"]
const TAREAS_QUE_TRAEN: Array = ["rebuscar", "cazar", "pescar", "bayas", "agua"]
const TAREAS_CON_MATERIALES: Array = ["reparar", "lampara", "reforzar"]


## El sitio de una tarea en ORDEN_TAREAS (la «pos» de dentro de colaDeTareas): las que no están (defender, ninguna) van al final.
static func _pos(t: Variant) -> int:
	var i := ORDEN_TAREAS.find(t)
	return ORDEN_TAREAS.size() if i < 0 else i


## Foto de las tareas de hoy, ya en el orden en que se resolverán: [{ r, t, i }].
static func colaDeTareas(S: Dictionary) -> Array:
	var cola := []
	for i in S.refugiados.size():
		cola.append({ "r": S.refugiados[i], "t": S.refugiados[i].tarea, "i": i })
	Js.ordenar(cola, func(a: Dictionary, b: Dictionary) -> int:
		var d := Noche._pos(a.t) - Noche._pos(b.t)
		return d if d != 0 else a.i - b.i)
	return cola


## Los nombres de una lista de refugiados (el «.map(r => r.nombre)» del original).
static func _nombres(refs: Array) -> Array:
	return refs.map(func(r: Dictionary) -> String: return r.nombre)


## Quién (de los que pueden trabajar) tiene asignada alguna de esas tareas, sin contar a "salvo".
static func quienHace(S: Dictionary, tareas: Array, salvo: Variant = null) -> Array:
	return S.refugiados.filter(func(x: Dictionary) -> bool: return not is_same(x, salvo) and Refugiados.puedeTrabajar(x) and tareas.has(x.tarea))


## ¿Esa tarea, para esa persona, seguro que no serviría de nada esta noche? Devuelve null si puede servir, o
## { motivo (corto, para el selector), aviso (frase entera, para el panel y el diario) }.
## "Seguro" quiere decir con lo que hay ahora y con las tareas ya asignadas a los demás: si falta un recurso pero
## alguien sale a buscarlo (rebuscar trae materiales o munición; pescar, bayas y cazar traen comida), no es imposible:
## de eso se ocupa avisosDeTareas.
static func tareaImposible(S: Dictionary, r: Dictionary, t: Variant) -> Variant:
	var T: Dictionary = Config.CONFIG.tareas
	var D: Dictionary = Config.CONFIG.defensa
	var L: Dictionary = Config.CONFIG.limites
	var n: String = r.nombre
	var rebuscan: bool = quienHace(S, ["rebuscar"], r).size() > 0
	# sinMateriales(c, verbo) del original: una función dentro de la otra
	var sinMateriales := func(c: Variant, verbo: String) -> Variant:
		if S.materiales < c and not rebuscan:
			return { "motivo": "faltan materiales (tenéis " + Js.texto(S.materiales) + " de " + Js.texto(c) + ")",
				"aviso": n + " no podrá " + verbo + ": " + ("hacen falta " + Js.texto(c) + " materiales" if c > 1 else "hace falta 1 material") + " y tenéis " + Js.texto(S.materiales) + "." }
		return null
	match t:
		"bayas":   # v0.5.0: en la estación en que las bayas rinden ×0 (el invierno), ir a por ellas no trae nada
			if Calendario.factorEstacion(Calendario.fecha(S.dia).estacion, "bayas") <= 0:
				return { "motivo": "en esta estación no hay bayas", "aviso": n + " no encontrará bayas: en esta estación las zarzas no dan fruto." }
			return null
		"reforzar":
			if S.refuerzos >= D.maxRefuerzos:
				return { "motivo": "ya están al máximo (" + Js.texto(S.refuerzos) + " de " + Js.texto(D.maxRefuerzos) + ")", "aviso": n + " no podrá reforzar: las vallas ya están al máximo (" + Js.texto(S.refuerzos) + " de " + Js.texto(D.maxRefuerzos) + ")." }
			return sinMateriales.call(T.reforzar.materiales, "reforzar")
		"lampara":
			if S.lampara >= L.lampara:
				return { "motivo": "ya está a " + Js.texto(L.lampara), "aviso": n + " no tiene nada que hacer arriba: la lámpara ya está a " + Js.texto(L.lampara) + "." }
			return sinMateriales.call(T.lampara.materiales, "mantener la lámpara")
		"reparar":
			if estructuraMasDebil(S) == null:
				return { "motivo": "no hay nada dañado", "aviso": n + " no tiene nada que reparar: vallas, puertas y torre están enteras." }
			return sinMateriales.call(T.reparar.materiales, "reparar")
		"curar":
			if S.refugiados.any(func(x: Dictionary) -> bool: return not is_same(x, r) and x.herido):
				return null
			# Sin heridos, curar solo tiene sentido de guardia: si alguien sale a tierra o al monte y puede volver herido
			var fuera: bool = S.refugiados.any(func(x: Dictionary) -> bool:
				return not is_same(x, r) and Refugiados.puedeTrabajar(x) and ((x.tarea == "rebuscar" and not Refugiados.exp(x).get("sinRiesgo")) or x.tarea == "cazar"))
			return null if fuera else { "motivo": "no hay heridos", "aviso": n + " no tiene a quién curar: no hay heridos." }
		"cazar":
			if S.municion < Config.CONFIG.balas.minimoUtil and not rebuscan:
				var quedan: String = "queda 1 cartucho" if S.municion == 1 else "quedan " + Js.texto(S.municion) + " cartuchos"
				if S.municion > 0:
					return { "motivo": "solo " + quedan, "aviso": n + " no podrá cazar: solo " + quedan + " (hacen falta " + Js.texto(Config.CONFIG.balas.minimoUtil) + ")." }
				return { "motivo": "no quedan cartuchos", "aviso": n + " no podrá cazar: no quedan cartuchos." }
			return null
		"cocinar":
			var otro: Variant = null   # cocina el primero de la lista
			for x: Dictionary in S.refugiados:
				if Refugiados.puedeTrabajar(x) and x.tarea == "cocinar":
					otro = x
					break
			if otro != null and not is_same(otro, r):
				return { "motivo": "ya cocina " + otro.nombre, "aviso": n + " no hará falta en la cocina: ya cocina " + otro.nombre + "." }
			var traenComida: bool = quienHace(S, ["pescar", "bayas"], r).size() > 0 or (quienHace(S, ["cazar"], r).size() > 0 and (S.municion >= Config.CONFIG.balas.minimoUtil or rebuscan))
			if S.comida <= 0 and not traenComida:
				return { "motivo": "no hay comida", "aviso": n + " no podrá cocinar: no hay comida." }
			return null
	return null


## Avisos de día sobre las tareas asignadas (v0.4.2): [{ c: 'imposible' | 'falta', t: texto }].
## Recorre las tareas en el orden en que se resolverán y va descontando materiales y balas (las balas, a gasto medio:
## el gasto real es al azar): avisa de la primera que se quedaría sin lo suyo, y de los defensores si pueden quedarse
## cortos. Las acciones del guardián gastan en el acto, así que el aviso siempre cuenta con lo que queda de verdad. Si
## alguien sale a rebuscar, lo dice: puede que traiga lo que falta.
static func avisosDeTareas(S: Dictionary) -> Array:
	var T: Dictionary = Config.CONFIG.tareas
	var B: Dictionary = Config.CONFIG.balas
	var avisos := []
	var traen := _nombres(quienHace(S, ["rebuscar"]))
	var coletilla := ""
	if not traen.is_empty():
		coletilla = " (+ lo que traiga" + ("n" if traen.size() > 1 else "") + " " + Diario.lista(traen) + ")"
	var mat: Variant = S.materiales
	var mun: Variant = S.municion
	for x: Dictionary in colaDeTareas(S):
		var r: Dictionary = x.r
		var t: Variant = x.t
		if not Refugiados.puedeTrabajar(r):
			continue
		var imp: Variant = tareaImposible(S, r, t)
		if imp != null:
			avisos.append({ "c": "imposible", "t": imp.aviso })
			continue
		if TAREAS_CON_MATERIALES.has(t):
			var c: Variant = T[t].materiales
			var antes: Variant = S.materiales - mat
			if mat < c:
				avisos.append({ "c": "falta", "t": Textos.TAREAS[t] + " (" + r.nombre + ") necesita " + Js.texto(c) + " " + ("materiales" if c > 1 else "material") + ": tenéis " + Js.texto(S.materiales)
					+ ((", y " + Js.texto(antes) + " se " + ("gastan" if antes > 1 else "gasta") + " antes en otras tareas") if antes else "") + coletilla + "." })
			else:
				mat -= c
		elif t == "cazar":
			var antes: Variant = S.municion - mun
			if mun < B.minimoUtil:
				avisos.append({ "c": "falta", "t": Textos.TAREAS[t] + " (" + r.nombre + ") necesita al menos " + Js.texto(B.minimoUtil) + " cartuchos (gasta " + Js.texto(B.gastoMin) + "–" + Js.texto(B.gastoMax) + "): "
					+ (("tenéis " + Js.texto(S.municion)) if S.municion else "no quedan cartuchos") + ((", y unos " + Js.texto(antes) + " se gastan antes en otras cacerías") if antes else "") + coletilla + "." })
			else:
				mun = max(0, mun - Diario.balasMedia())
	# Defensores (v0.4.5): disparan de noche, después de la caza, y solo si hay asalto (con la luz apagada no lo hay)
	var ds := defensores(S)
	if not ds.is_empty() and S.luz > 0 and mun < ds.size() * B.gastoMax:
		var antes: Variant = S.municion - mun
		var cola: String = (("tenéis " + Js.texto(S.municion)) if S.municion else "no quedan cartuchos") + ((", y unos " + Js.texto(antes) + " se gastan antes en la caza") if antes else "") + coletilla + "."
		if mun < B.minimoUtil:
			avisos.append({ "c": "falta", "t": ((ds[0].nombre + " defenderá") if ds.size() == 1 else ("Los " + Js.texto(ds.size()) + " defensores defenderán")) + " sin cartuchos esta noche: " + cola })
		else:
			avisos.append({ "c": "falta", "t": ((ds[0].nombre + " puede") if ds.size() == 1 else ("Los " + Js.texto(ds.size()) + " defensores pueden")) + " gastar hasta " + Js.texto(ds.size() * B.gastoMax) + " cartuchos esta noche: " + cola })
	# Heridos sin atender habiendo quien sabe curar (pasa, por ejemplo, tras mandarle a descansar porque no había heridos)
	var heridos: Array = S.refugiados.filter(func(x: Dictionary) -> bool:
		return x.herido and not (x.tarea == "curarse" and not x.cuarentena and Refugiados.exp(x).get("autocura")))
	var saben: Array = S.refugiados.filter(func(x: Dictionary) -> bool: return Refugiados.puedeTrabajar(x) and Refugiados.exp(x).get("exclusiva") == "curar")
	if not heridos.is_empty() and not saben.is_empty() and not saben.any(func(x: Dictionary) -> bool: return x.tarea == "curar"):
		var fem: bool = heridos.all(func(x: Dictionary) -> bool: return x.g == "f")
		avisos.append({ "c": "falta", "t": Diario.lista(_nombres(heridos)) + " " + (("están herid" + ("as" if fem else "os")) if heridos.size() > 1 else ("está herid" + Textos.ao(heridos[0])))
			+ " y " + Diario.lista(_nombres(saben)) + " no " + ("están" if saben.size() > 1 else "está") + " curando." })
	return avisos


## Al empezar el día: quien tiene una tarea que hoy seguro no serviría de nada pasa a la tarea por defecto, y se dice.
static func revisarTareas(S: Dictionary) -> void:
	var def: String = Config.CONFIG.tareaSiImposible
	var coda: String = "Hoy descansa." if def == "descansar" else "Hoy le toca: " + Textos.TAREAS[def].to_lower() + "."
	# Un cambio puede volver imposible la tarea de otro (el médico de guardia, si el cazador ya no sale): se repasa hasta que no cambie nada
	var vuelta := 0
	var cambio := true
	while cambio and vuelta < 4:
		cambio = false
		for r: Dictionary in S.refugiados:
			if not Refugiados.puedeTrabajar(r) or r.tarea == def:
				continue
			var imp: Variant = tareaImposible(S, r, r.tarea)
			if imp == null:
				continue
			r.tarea = def
			cambio = true
			Diario.decir(S, imp.aviso + " " + coda)
		vuelta += 1


## ¿Esa acción del guardián no serviría de nada o no se puede pagar? Devuelve el motivo (texto corto) o null.
static func motivoAccion(S: Dictionary, a: Variant, estructura: Variant = null) -> Variant:
	var A: Dictionary = Config.CONFIG.acciones
	var L: Dictionary = Config.CONFIG.limites
	if a is String and a == "reparar":
		if not Textos.ESTRUCTURA.has(estructura):
			return "No existe"
		if S[estructura] >= L.estructura:
			return ("La torre ya está" if estructura == "torre" else "Las " + estructura + " ya están") + " a " + Js.texto(L.estructura)
		return _faltan(S, A.reparar.materiales)
	if a is String and a == "lampara":
		if S.lampara >= L.lampara:
			return "La lámpara ya está a " + Js.texto(L.lampara)
		return _faltan(S, A.lampara.materiales)
	return null


## El «faltan» de dentro de motivoAccion: si no hay materiales para pagar c, lo dice.
static func _faltan(S: Dictionary, c: Variant) -> Variant:
	if S.materiales < c:
		return "Faltan materiales: tenéis " + Js.texto(S.materiales) + " de " + Js.texto(c)
	return null


# ------------------------------ NOCHE -----------------------------

static func resolverTareas(S: Dictionary) -> void:
	var T: Dictionary = Config.CONFIG.tareas
	var D: Dictionary = Config.CONFIG.defensa
	# v0.5.0: la estación multiplica lo que traen la pesca, las bayas y el agua (dentro del mismo redondeo al azar de siempre)
	var estacion: String = Calendario.fecha(S.dia).estacion
	var E := { "pesca": Calendario.factorEstacion(estacion, "pesca"), "bayas": Calendario.factorEstacion(estacion, "bayas"), "agua": Calendario.factorEstacion(estacion, "agua") }
	# Lo que se va recogiendo: quién pesca, quién va a las zarzas, quién acarrea agua, cuánto, y si ya se ha guardado
	var cuenta := { "pescan": [], "recogen": [], "acarrean": [], "pesca": 0, "bayas": 0, "agua": 0, "recogido": false }
	var descansan := []
	S.hoy.cocina = false
	# v0.4.2: no por orden de cama, sino por ORDEN_TAREAS (primero lo que trae recursos, después lo que los gasta).
	# Se trabaja sobre la foto de las tareas al caer la noche: quien vuelve herido no hace hoy una segunda tarea.
	for x: Dictionary in colaDeTareas(S):
		var r: Dictionary = x.r
		var t: Variant = x.t
		if not cuenta.recogido and not TAREAS_QUE_TRAEN.has(t):
			_cerrarRecogida(S, E, cuenta)
		# Curarse a sí mismo (v0.4): el médico herido cierra su herida en un día; el enfermero, con un 50 % cada día
		if t == "curarse":
			if r.herido and not r.cuarentena and Refugiados.exp(r).get("autocura"):
				if Azar.chance(S, Refugiados.exp(r).autocura):
					Refugiados.sanar(r)
					Diario.decir(S, r.nombre + " se cose la herida sin ayuda, con hilo de pescar y pulso de oficio. Mañana estará en pie.", "bueno")
				else:
					Diario.decir(S, r.nombre + " intenta curarse sol" + Textos.ao(r) + ", apretando los dientes. La herida no cierra todavía.")
			continue
		if not Refugiados.puedeTrabajar(r):
			continue
		var ef := Refugiados.eficacia(r)
		var f: Variant = Refugiados.factorTarea(r, t)
		match t:
			"reparar":
				var e: Variant = estructuraMasDebil(S)
				if e == null:
					continue
				if S.materiales < T.reparar.materiales:
					Diario.decir(S, r.nombre + " quería reparar, pero no quedan materiales.")
					continue
				var pts := int(Js.round(T.reparar.puntos * ef * f))
				S.materiales -= T.reparar.materiales
				S[e] = min(Config.CONFIG.limites.estructura, S[e] + pts)
				Diario.decir(S, r.nombre + " " + ("trabaja con oficio en" if f > 1 else "apuntala") + " " + Textos.ESTRUCTURA[e] + ": +" + Js.texto(pts) + ".")
			"pescar":
				cuenta.pesca += Azar.redondeoAzar(S, T.pescar.comida * ef * f * (Config.CONFIG.eventos.banco.factor if S.hoy.bancoPeces else 1) * E.pesca)
				cuenta.pescan.append(r.nombre)
			"bayas":
				cuenta.bayas += Azar.redondeoAzar(S, T.bayas.comida * ef * f * E.bayas)
				cuenta.recogen.append(r.nombre)
			"agua":   # v0.4.4: sin riesgo y sin oficio que la doble; solo la lluvia
				cuenta.agua += Azar.redondeoAzar(S, T.agua.agua * ef * (T.agua.factorLluvia if S.hoy.lluvia else 1) * E.agua)
				cuenta.acarrean.append(r.nombre)
			"rebuscar":
				var rec: String = Azar.pick(S, T.rebuscar.recursos)
				var n: Variant = Diario.enBalas(rec, max(1, int(Js.round(Azar.rInt(S, T.rebuscar.min, T.rebuscar.max) * ef * f))))
				S[rec] += n
				if not Refugiados.exp(r).get("sinRiesgo") and Azar.chance(S, T.rebuscar.probHerida):
					Diario.decir(S, r.nombre + " vuelve de tierra con " + Diario.cuanto(rec, n) + " y una pierna abierta. Hay " + Js.texto(Config.CONFIG.heridas.diasParaMorir) + " días para curar eso.", "malo")
					Refugiados.herir(S, r, "volvió herid" + Textos.ao(r) + " de tierra")
				else:
					Diario.decir(S, r.nombre + " vuelve de tierra por las rocas" + (", sin un rasguño" if Refugiados.exp(r).get("sinRiesgo") else "") + ": +" + Diario.cuanto(rec, n) + ".")
			"cazar":
				# v0.4.5: una cacería gasta 10 ± 3 balas (las que queden si no llega); con menos de minimoUtil no se sale
				if S.municion < Config.CONFIG.balas.minimoUtil:
					if S.municion > 0:
						Diario.decir(S, r.nombre + " quería salir a cazar, pero con " + Diario.cuanto("municion", S.municion) + " no se va al monte.")
					else:
						Diario.decir(S, r.nombre + " quería salir a cazar, pero no queda ni un cartucho.")
					continue
				var balas: Variant = min(S.municion, Diario.gastoBalas(S))
				S.municion -= balas
				var c := Azar.redondeoAzar(S, T.cazar.comida * ef)
				S.comida += c
				if Azar.chance(S, T.cazar.probHerida):
					Diario.decir(S, r.nombre + " trae caza (+" + Js.texto(c) + " de comida, " + Js.texto(balas) + " cartuchos gastados) y un zarpazo que no es de jabalí. Hay " + Js.texto(Config.CONFIG.heridas.diasParaMorir) + " días para curar eso.", "malo")
					Refugiados.herir(S, r, "volvió herid" + Textos.ao(r) + " de la caza")
				else:
					Diario.decir(S, "Disparos lejos, en el monte. " + r.nombre + " vuelve con la pieza al hombro: +" + Js.texto(c) + " de comida, " + Js.texto(balas) + " cartuchos gastados.")
			"curar":
				var curas: Variant = Refugiados.exp(r).get("curas")
				var pts: float = (curas if curas else T.curar.curasPorDefecto) * ef
				var heridos: Array = S.refugiados.filter(func(h: Dictionary) -> bool: return h.herido)
				Js.ordenar(heridos, func(a: Dictionary, b: Dictionary) -> Variant: return b.diasHerido - a.diasHerido)
				for h: Dictionary in heridos:
					if pts <= 0:
						break
					if pts >= 1 or Azar.chance(S, pts):
						Refugiados.sanar(h)
						Diario.decir(S, r.nombre + " cose y venda a " + h.nombre + ". Saldrá de esta.", "bueno")
					else:
						Diario.decir(S, r.nombre + " hace lo que puede con " + h.nombre + ". No basta, todavía.")
					pts -= 1
			"descansar":
				descansan.append(r)
			"reforzar":
				if S.refuerzos >= D.maxRefuerzos:
					Diario.decir(S, r.nombre + " mira las vallas: ya no admiten más refuerzo.")
					continue
				if S.materiales < T.reforzar.materiales:
					Diario.decir(S, r.nombre + " quería reforzar las vallas, pero hacen falta " + Js.texto(T.reforzar.materiales) + " materiales.")
					continue
				S.materiales -= T.reforzar.materiales
				S.refuerzos += 1
				Diario.decir(S, r.nombre + " pasa el día entero con postes, travesaños y alambre. Vallas reforzadas: +" + Js.texto(D.refuerzoPasiva) + " de defensa pasiva, para siempre.", "bueno")
			"animar":
				var m := int(Js.round(T.animar.moral * ef))
				Diario.decir(S, r.nombre + " imita al contramaestre del barco. Primero se ríe uno; luego, todos.", "bueno")
				Refugiados.moralTodos(S, m, "un rato de risa")
			"lampara":
				if S.materiales < T.lampara.materiales or S.lampara >= Config.CONFIG.limites.lampara:
					continue
				var pts := int(Js.round(T.lampara.puntos * ef))
				S.materiales -= T.lampara.materiales
				S.lampara = min(Config.CONFIG.limites.lampara, S.lampara + pts)
				Diario.decir(S, r.nombre + " pasa la tarde arriba, con la lente y el aceite: lámpara +" + Js.texto(pts) + ".")
			"cocinar":
				if S.hoy.cocina:
					continue
				if S.comida <= 0:
					Diario.decir(S, r.nombre + " quería cocinar, pero no hay nada que echar a la olla.")
					continue
				S.hoy.cocina = true
				Diario.decir(S, r.nombre + " hace un guiso con lo que hay. Huele a casa, y la comida cunde más.", "bueno")
				Refugiados.moralTodos(S, T.cocinar.moral, "un plato caliente")
	if not cuenta.recogido:
		_cerrarRecogida(S, E, cuenta)
	Refugiados.moralGrupo(S, descansan, T.descansar.moral, "han descansado" if descansan.size() > 1 else "ha descansado")


## Fin de la recogida: la pesca y las bayas entran en la despensa antes de que nadie gaste ni cocine.
## E: los factores de la estación; cuenta: lo recogido (ver resolverTareas).
static func _cerrarRecogida(S: Dictionary, E: Dictionary, cuenta: Dictionary) -> void:
	var pescan: Array = cuenta.pescan
	var recogen: Array = cuenta.recogen
	var acarrean: Array = cuenta.acarrean
	cuenta.recogido = true
	S.comida += cuenta.pesca + cuenta.bayas
	if not pescan.is_empty():
		Diario.decir(S, Diario.lista(pescan) + " " + ("traen" if pescan.size() > 1 else "trae") + " la pesca del día: +" + Js.texto(cuenta.pesca) + " de comida.")
	if not recogen.is_empty():
		if E.bayas <= 0:
			Diario.decir(S, Diario.lista(recogen) + " " + ("vuelven" if recogen.size() > 1 else "vuelve") + " de las zarzas con las manos vacías: en esta estación no hay bayas.")
		else:
			Diario.decir(S, Diario.lista(recogen) + " " + ("vuelven" if recogen.size() > 1 else "vuelve") + " de las zarzas con las manos moradas: +" + Js.texto(cuenta.bayas) + " de comida.")
	S.agua += cuenta.agua
	if not acarrean.is_empty():
		if S.hoy.lluvia:
			Diario.decir(S, Diario.lista(acarrean) + " " + ("ponen" if acarrean.size() > 1 else "pone") + " cubos, ollas y lonas bajo la lluvia: +" + Js.texto(cuenta.agua) + " de agua.")
		else:
			Diario.decir(S, Diario.lista(acarrean) + " " + ("suben" if acarrean.size() > 1 else "sube") + " agua del aljibe, cubo a cubo: +" + Js.texto(cuenta.agua) + " de agua.")


## Cena. El guardián come y bebe primero; luego el guardia a sueldo; luego los refugiados. Devuelve true si el guardián muere.
static func cenar(S: Dictionary) -> bool:
	var g: Dictionary = S.guardian
	var G: Dictionary = Config.CONFIG.guardian
	var K: Dictionary = Config.CONFIG.consumo
	var M: Dictionary = Config.CONFIG.moral
	if S.hoy.cocina:
		# El cocinero estira la despensa: un 25 % menos de gasto sobre lo que se va a servir.
		var extra := Azar.redondeoAzar(S, min(S.comida, Refugiados.personas(S) * K.comidaPorPersona) * Config.CONFIG.tareas.cocinar.ahorroComida)
		S.comida += extra
	if S.comida >= K.comidaPorPersona:
		S.comida -= K.comidaPorPersona
		g.sinComer = 0
	else:
		g.sinComer += 1
		Diario.decir(S, "No cenas. Llevas " + Js.texto(g.sinComer) + " " + ("días" if g.sinComer > 1 else "día") + " sin comer.", "malo")
	if S.agua >= K.aguaPorPersona:
		S.agua -= K.aguaPorPersona
		g.sinBeber = 0
	else:
		g.sinBeber += 1
		Diario.decir(S, "Ni una gota en los bidones. Llevas " + Js.texto(g.sinBeber) + " " + ("días" if g.sinBeber > 1 else "día") + " sin beber.", "malo")
	if S.guardia:
		var servido := true
		if S.comida >= K.comidaPorPersona:
			S.comida -= K.comidaPorPersona
		else:
			servido = false
		if S.agua >= K.aguaPorPersona:
			S.agua -= K.aguaPorPersona
		else:
			servido = false
		if not servido:
			S.hoy.guardiaSinCenar = true
			Diario.decir(S, "El guardia a sueldo se queda sin su ración. «Por un plato vacío no me juego el cuello». Esta noche no baja a la valla.", "malo")
	var orden: Array = S.refugiados.duplicate()
	Js.ordenar(orden, func(a: Dictionary, b: Dictionary) -> int: return int(b.tipo == "nino") - int(a.tipo == "nino"))   # los niños primero
	var sinC := []
	var sinA := []
	for r: Dictionary in orden:
		if S.comida >= K.comidaPorPersona:
			S.comida -= K.comidaPorPersona
		else:
			sinC.append(r)
		if S.agua >= K.aguaPorPersona:
			S.agua -= K.aguaPorPersona
		else:
			sinA.append(r)
	if not sinC.is_empty():
		Diario.decir(S, "No hay cena para " + Diario.lista(_nombres(sinC)) + ". Los platos vacíos hacen más ruido que los llenos.", "malo")
		Refugiados.moralGrupo(S, sinC, M.sinComida, "se acuestan sin cenar" if sinC.size() > 1 else "se acuesta sin cenar")
	if not sinA.is_empty():
		Diario.decir(S, "No hay agua para " + Diario.lista(_nombres(sinA)) + ". Nadie habla: hablar da sed.", "malo")
		Refugiados.moralGrupo(S, sinA, M.sinAgua, "no han bebido en todo el día" if sinA.size() > 1 else "no ha bebido en todo el día")
	if g.sinComer >= G.diasSinComerMuerte:
		Partida.terminar(S, "hambre")
		return true
	if g.sinBeber >= G.diasSinBeberMuerte:
		Partida.terminar(S, "sed")
		return true
	return false


## Apunta la noche en el registro por día de la partida (para el historial).
static func anotarNoche(S: Dictionary, nota: Dictionary) -> void:
	for k: String in ["combustible", "comida", "agua", "municion", "materiales", "medicinas", "dinero", "reputacion", "vallas", "puertas", "torre", "lampara"]:
		nota[k] = int(Js.round(S[k]))
	nota["notoriedad"] = Js.div(Js.round(S.notoriedad * 10), 10)
	nota["refugiados"] = S.refugiados.size()
	S.diario.append(nota)


## Resuelve el final del día y la noche entera: tareas, cena, luz, horda, daños.
static func night(S: Dictionary) -> Dictionary:
	if S.fin != null or S.fase != "dia":
		return S
	var C: Dictionary = Config.CONFIG
	var LZ: Dictionary = C.luz
	var R: Dictionary = C.eventos.radio
	var E: Dictionary = S.stats
	var nota := { "dia": S.dia, "luz": null, "demanda": S.demanda, "horda": 0, "defensa": 0, "dano": 0 }   # el resto de campos los pone anotarNoche
	S.informe = []
	resolverTareas(S)
	if cenar(S):
		anotarNoche(S, nota)
		return S

	# La luz
	var nivel := Dia.fijarLuz(S, S.luz)
	var L: Dictionary = LZ.niveles[nivel]
	var apagada := nivel == 0
	nota.luz = nivel
	S.combustible -= L.combustible
	var pago: Variant = L.pago
	var rep: Variant = 0
	if apagada:
		var coste: Variant = Dia.costeApagada(S)
		rep += coste
		S.apagadasCapitulo += 1
		E.nochesApagada += 1
		E.nochesPorDebajo += 1
		Diario.decir(S, ("No hay con qué encender la lámpara." if Dia.nivelMaximo(S) == 0 else "Dejas la lámpara apagada.") + " El mar queda a oscuras. Alguien, ahí fuera, te maldice: sin paga y " + Diario.sig(coste) + " de reputación"
			+ ((" (es la " + Js.texto(S.apagadasCapitulo) + ".ª noche a oscuras entre barco y barco, y la Compañía lleva la cuenta).") if S.apagadasCapitulo > 1 else "."), "noche")
	elif nivel >= S.demanda:
		rep += LZ.repCumple
		E.nochesCumple += 1
		if S.hoy.radio:
			pago *= R.factorPago
			Diario.decir(S, "El barco a la deriva ve tu luz y vira a tiempo. Pagan doble: " + Diario.chelines(pago) + ".", "bueno")
		else:
			Diario.decir(S, "Luz " + L.nombre + ". Los barcos encuentran el canal. Te apuntan " + Diario.chelines(pago) + ".", "noche")
	else:
		pago = int(Js.round(pago * LZ.factorPagoNoCumple))
		E.nochesPorDebajo += 1
		if not S.hoy.radio:
			rep += LZ.repNoCumple
		Diario.decir(S, "Luz " + L.nombre + ": con este tiempo no basta. Te pagan la mitad (" + Diario.chelines(pago) + ") y llega una queja por radio.", "noche")
	if S.hoy.radio and nivel < R.nivel:
		rep += R.repFallo
		Diario.decir(S, "El barco en apuros pedía toda la luz. No la tuvo. La radio se queda en silencio y ya no vuelve.", "malo")
	S.cobroPendiente += pago
	var hayMecanico: bool = S.refugiados.any(func(r: Dictionary) -> bool: return true if Refugiados.exp(r).get("factorDesgasteLampara") else false)
	var desgaste: Variant = LZ.desgasteLamparaPorNivel * nivel * (C.experiencias.mecanico.factorDesgasteLampara if hayMecanico else 1)
	S.lampara = Azar.clamp(S.lampara - desgaste, 0, C.limites.lampara)
	S.notoriedad = S.notoriedad * (C.notoriedad.retencionApagada if apagada else C.notoriedad.retencion) + L.atraccion
	S.apagadaAnoche = apagada

	if apagada:
		# A oscuras (v0.4): sin luz que los guíe no hay asalto, y la notoriedad se enfría más deprisa
		Diario.decir(S, ["Sin luz no hay nada que mirar desde tierra. Las sombras del istmo se quedan donde están: esta noche no viene nadie.",
			"El faro es una piedra más en la oscuridad. Los de tierra vagan lejos de las vallas, sin rumbo. Nadie ataca.",
			"A oscuras, hasta ellos pierden el camino. Oyes pasos en el istmo, que se alejan. Esta noche no hay asalto."][S.dia % 3], "noche")
	else:
		# La horda
		var H: Dictionary = C.horda
		var azar: float = H.azarMin + Azar.rand(S) * (H.azarMax - H.azarMin)
		var horda: float = (H.base + H.porDia * S.dia + S.notoriedad) * azar + S.hoy.hordaExtra
		var def := calcularDefensa(S, horda)
		S.municion -= def.usada
		nota.horda = Js.div(Js.round(horda * 10), 10)
		nota.defensa = Js.div(Js.round(def.total * 10), 10)
		var llegan: String = ["Vienen de tierra con la marea baja.", "Pasada la medianoche, el istmo se llena de sombras.", "La luz los llama y ellos acuden."][S.dia % 3]
		var gasto := ""
		if def.usada:
			gasto = (" Abajo se gastan " + Js.texto(def.usada) + " cartuchos.") if def.usada > 1 else " Abajo se gasta un cartucho."
		Diario.decir(S, llegan + " Cuentas unos " + Js.texto(Js.round(horda)) + "." + gasto, "noche")
		var dano: int = int(Js.round((horda - def.total) * H.danoPorPunto)) if horda > def.total else 0
		nota.dano = dano
		if dano <= 0:
			if def.n or def.guardia:
				Diario.decir(S, "No pasan de las vallas. Al alba solo quedan huellas en el barro." if S.vallas > 0 else "Sin vallas, los de abajo los frenan en el patio. Al alba solo quedan huellas en el barro.", "noche")
			else:
				Diario.decir(S, "Arañan las vallas un rato y se cansan. Esta vez." if S.vallas > 0 else "Rondan el patio un rato, sin encontrar por dónde, y se van. Esta vez.", "noche")
		else:
			E.asaltosConDano += 1
			var dv: Variant = min(S.vallas, dano)
			S.vallas -= dv
			dano -= dv
			var dp: Variant = min(S.puertas, dano)
			S.puertas -= dp
			dano -= dp
			var dt: Variant = min(S.torre, dano)
			S.torre -= dt
			var partes := PackedStringArray()
			if dv:
				partes.append("vallas −" + Js.texto(dv))
			if dp:
				partes.append("puertas −" + Js.texto(dp))
			if dt:
				partes.append("torre −" + Js.texto(dt))
			Diario.decir(S, "Son demasiados. Rompen: " + ", ".join(partes) + ".", "malo")
			Refugiados.moralTodos(S, C.moral.asaltoConDano, "el asalto llegó a la torre" if dt else ("el asalto llegó a las puertas" if dp else "el asalto rompió las vallas"))
			if S.puertas <= 0 and (dp > 0 or dt > 0):
				Diario.decir(S, "Las puertas ya no cierran. Entran hasta el pie de la escalera. Tú, arriba, solo oyes.", "malo")
				var caidos := []
				for r: Dictionary in S.refugiados:
					if Azar.chance(S, C.defensa.probHeridaPuertas) and Refugiados.herir(S, r, null):
						caidos.append(r)
				if not caidos.is_empty():
					Diario.decir(S, Diario.lista(_nombres(caidos)) + ": " + ("heridos" if caidos.size() > 1 else "una herida fea") + ". Hay " + Js.texto(C.heridas.diasParaMorir) + " días para curar eso.", "malo")
					var todas: bool = caidos.all(func(r: Dictionary) -> bool: return r.g == "f")
					Refugiados.moralGrupo(S, caidos, C.heridas.moral, ("salieron herid" + ("as" if todas else "os") + " del asalto") if caidos.size() > 1 else ("salió herid" + Textos.ao(caidos[0]) + " del asalto"))
			if S.torre <= 0:
				S.torre = 0
				anotarNoche(S, nota)
				return Partida.terminar(S, "torre")

	# Reloj de las mordeduras (también para quien espera en el muelle) y reputación
	for r: Dictionary in S.refugiados + S.muelle:
		if r.mordido:
			r.turnos -= 1
	Partida.cambiarRep(S, rep)
	if S.despedido:
		Diario.decir(S, "Por radio, una voz que no conoces: «Faro, manténgase a la escucha. Mañana enviamos una lancha». Nada más.", "malo")
	S.noches += 1
	anotarNoche(S, nota)
	S.fase = "noche"
	# v0.5.0: la campaña dura un año. Quien acaba en pie la noche del día 365 ha cumplido el contrato (final provisional: la
	# historia llega más adelante); si esa misma noche la Compañía le ha despedido, el final es el despido. El infinito sigue.
	if S.modo == "campana" and Calendario.esFinDeAnio(S.dia):
		if S.despedido:
			return Partida.terminar(S, "despido")
		Diario.decir(S, "Amanece. Hace un año que subiste por primera vez la escalera del faro: el contrato está cumplido.", "bueno")
		return Partida.terminar(S, "contrato")
	return S
