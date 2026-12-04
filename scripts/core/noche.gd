class_name Noche
## ------------------------------ NOCHE -----------------------------
## La defensa y su previsión, las tareas de los refugiados (orden, avisos y resolución), la cena y la noche entera.
## Igual que src/core/noche.ts del núcleo web: mismos nombres, mismas cuentas y mismos textos.
##
## DE MOMENTO SOLO ESTÁ LO QUE NECESITA EL DÍA (tarea 4 de la G0): empezarDia (dia.ts) llama a revisarTareas, y esta a
## tareaImposible, quienHace y estructuraMasDebil. El resto de noche.ts (la defensa, la previsión, la cola y los avisos de
## tareas, motivoAccion, resolverTareas, la cena y night) llega con la tarea 5, que completa este archivo; hasta entonces
## Lumen no exporta nada de aquí. Lo que hay se prueba contra el núcleo web en pruebas/pruebas.gd.


## La estructura más dañada (null si las tres están enteras): es la que arregla quien repara.
static func estructuraMasDebil(S: Dictionary) -> Variant:
	var mejor: Variant = null
	for e: String in ["vallas", "puertas", "torre"]:
		if S[e] >= Config.CONFIG.limites.estructura:
			continue
		if mejor == null or S[e] < S[mejor]:
			mejor = e
	return mejor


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
