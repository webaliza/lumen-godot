class_name Auto
## -------------------- AUTOJUGADOR Y SIMULACIÓN --------------------
## El autojugador y la simulación: juegan partidas enteras sin interfaz para medir el equilibrio.
## Igual que src/core/auto.ts del núcleo web: mismos nombres, mismas cuentas y el mismo orden.
##
## Una estrategia de luz es un número (luz fija a ese nivel) o uno de los textos "demanda", "demandaApaga" y "ciclo"
## (ver CONFIG.sim). Ojo: en GDScript comparar un número con un texto es un error (en JavaScript, «no»), así que antes de
## comparar una estrategia con un texto se mira que sea un texto.
##
## Cómo acaba una partida simulada (simularPartida): { dias, ultimoDia, causa, dinero, ganado, puntos, adultos, ninos,
## noches, apagadas, naufragios, transformaciones, reputacion }. causa "limite": llegó viva al tope de días. dias: noches
## pasadas enteras; ultimoDia: el último día que se llegó a vivir (el de la noche en que cae la torre, por ejemplo).


## typeof x === 'number'
static func _es_numero(x: Variant) -> bool:
	return x is int or x is float


## estrategia === texto, sin el error de Godot al comparar un número con un texto.
static func _es(estrategia: Variant, texto: String) -> bool:
	return estrategia is String and estrategia == texto


static func autoOpcionEvento(S: Dictionary) -> int:
	var e: Dictionary = S.evento   # solo se llama en la fase 'evento': siempre hay uno
	if not e.decision:
		return 0
	match e.id:
		"herido":
			return 2 if e.opciones[0].get("off") else 0
		"fiebre":
			return 0
		"robo":
			return e.opciones.size() - 1
		"pelea":
			return 2
	return 0


## Nivel de luz que pide una estrategia esta noche (número = luz fija).
static func nivelEstrategia(S: Dictionary, estrategia: Variant) -> Variant:
	var A: Dictionary = Config.CONFIG.sim.adaptativa
	if _es_numero(estrategia):
		return estrategia
	if _es(estrategia, "ciclo"):
		return A.cicloNivel if Js.fmod(S.noches, A.cicloEncendidas + A.cicloApagadas) < A.cicloEncendidas else 0
	return S.demanda   # 'demanda' y 'demandaApaga'


static func nivelCompra(estrategia: Variant) -> Variant:
	return estrategia if _es_numero(estrategia) else Config.CONFIG.sim.adaptativa.nivelCompra


static func nombreEstrategia(estrategia: Variant) -> String:
	var A: Dictionary = Config.CONFIG.sim.adaptativa
	if _es_numero(estrategia):
		return "Luz " + Js.texto(estrategia) + " (" + Config.CONFIG.luz.niveles[estrategia].nombre + ")"
	if _es(estrategia, "demanda"):
		return "Luz = demanda"
	if _es(estrategia, "demandaApaga"):
		return "Demanda; apaga si previsión > defensa + " + Js.texto(A.margenApagar)
	if _es(estrategia, "ciclo"):
		return Config.CONFIG.luz.niveles[A.cicloNivel].nombre + " " + Js.texto(A.cicloEncendidas) + " noches, apagada " + Js.texto(A.cicloApagadas)
	return "null" if estrategia == null else Js.texto(estrategia)   # String(estrategia)


static func autoDia(S: Dictionary, estrategia: Variant) -> void:
	var A: Dictionary = Config.CONFIG.sim.adaptativa
	var nivel: Variant = nivelEstrategia(S, estrategia)
	autoGuardian(S, nivel)
	Dia.fijarLuz(S, nivel)
	autoTareas(S)
	if _es(estrategia, "demandaApaga") and S.luz > 0:
		# Si ni con todos defendiendo se aguanta, mejor una noche a oscuras (salvo que eso cueste el puesto)
		var pv := Noche.prevision(S, S.luz)
		if pv.max - pv.defensa > A.margenApagar and (not A.evitarDespido or S.reputacion + Dia.costeApagada(S) + Config.CONFIG.naufragio.rep > 0):
			Dia.fijarLuz(S, 0)
			autoTareas(S)


static func autoGuardian(S: Dictionary, nivel: Variant) -> void:
	var K: Dictionary = Config.CONFIG.sim
	for r: Dictionary in S.refugiados.duplicate():
		if r.confirmado == "mordedura":
			Refugiados.echar(S, r.id)
			continue
		Refugiados.ponerCuarentena(S, r.id, Refugiados.tieneFiebre(r))
	for r: Dictionary in S.refugiados:
		if r.herido and r.diasHerido >= K.medicinaDia and S.medicinas > 0:
			Refugiados.curarConMedicina(S, r.id)
	# Guardián: agua / comida / lámpara / reparar lo más débil
	var tope := 12
	while S.acciones > 0 and tope > 0:
		tope -= 1
		var bocas := Refugiados.personas(S)
		var debil: Variant = Noche.estructuraMasDebil(S)
		var ok: bool
		if S.agua < bocas * K.reservaDias:
			ok = Dia.accionAgua(S)
		elif S.comida < bocas * K.reservaDias:
			ok = Dia.accionPescar(S)
		elif nivel > 0 and S.lampara < K.lamparaMin and S.materiales >= Config.CONFIG.acciones.lampara.materiales:
			ok = Dia.accionLampara(S)
		elif debil != null and S[debil] < K.repararBajo and S.materiales >= Config.CONFIG.acciones.reparar.materiales:
			ok = Dia.accionReparar(S, debil)
		elif debil != null and S[debil] < K.rebuscarBajo and S.materiales < Config.CONFIG.acciones.reparar.materiales:
			ok = Dia.accionRebuscar(S)
		else:
			ok = Dia.accionAgua(S) if S.agua <= S.comida else Dia.accionPescar(S)
		if not ok:
			break


## Reparte las tareas según la luz ya fijada (S.luz). Se puede llamar otra vez si la luz cambia.
static func autoTareas(S: Dictionary) -> void:
	var K: Dictionary = Config.CONFIG.sim
	var T: Dictionary = Config.CONFIG.tareas
	var libres: Array = S.refugiados.filter(func(r: Dictionary) -> bool: return Refugiados.puedeTrabajar(r))
	for r: Dictionary in libres:
		Refugiados.asignarTarea(S, r.id, "pescar")
	# 1. Curar si hay heridos (médico antes que enfermero)
	if S.refugiados.any(func(r: Dictionary) -> bool: return r.herido):
		var sanadores: Array = libres.filter(func(r: Dictionary) -> bool: return true if Refugiados.exp(r).get("curas") else false)   # el filtro deja solo a quien tiene curas
		Js.ordenar(sanadores, func(a: Dictionary, b: Dictionary) -> Variant: return Refugiados.exp(b).curas - Refugiados.exp(a).curas)
		if not sanadores.is_empty():
			var sanador: Dictionary = sanadores[0]
			Refugiados.asignarTarea(S, sanador.id, "curar")
			for i in libres.size():   # libres.splice(libres.indexOf(sanador), 1)
				if is_same(libres[i], sanador):
					libres.remove_at(i)
					break
	# 2. Defender si la previsión supera la defensa: combatientes primero, especialistas los últimos
	Js.ordenar(libres, func(a: Dictionary, b: Dictionary) -> Variant:
		var d := Auto._rango(a) - Auto._rango(b)
		return d if d != 0 else Noche.valorDefensa(b) - Noche.valorDefensa(a))
	var objetivo: Variant = Noche.prevision(S, S.luz).max
	while not libres.is_empty() and Noche.calcularDefensa(S, null).total < objetivo:
		Refugiados.asignarTarea(S, libres.pop_front().id, "defender")
	# 3. El resto, cada cual a lo suyo
	var mat: Variant = S.materiales
	var mun: Variant = S.municion - Noche.defensores(S).size() * Diario.balasMedia()
	var cocina := false
	var refuerzos: Variant = S.refuerzos
	# v0.4.4: con poca agua, los que no tienen nada mejor que hacer van a por ella hasta cubrir la reserva
	var aguaPrevista: Variant = S.agua
	# v0.5.0: las cuentas de lo que rinde hoy cada tarea llevan el factor de la estación (como resolverTareas)
	var estacion: String = Calendario.fecha(S.dia).estacion
	var aguaMinima: Variant = Refugiados.personas(S) * K.aguaTareaDias
	var aguaTarea: float = T.agua.agua * (T.agua.factorLluvia if S.hoy.lluvia else 1) * Calendario.factorEstacion(estacion, "agua")
	# Lo que traería hoy un recolector de las zarzas y lo que traería pescando. Va a por bayas si hay y no rinden menos que
	# la caña: en primavera y en otoño, siempre salvo con banco de peces (lo que hacía la v0.4.6); en verano y en invierno, nunca.
	var bayasTarea: float = T.bayas.comida * Config.CONFIG.experiencias.recolector.factor * Calendario.factorEstacion(estacion, "bayas")
	var pescaTarea: float = T.pescar.comida * (Config.CONFIG.eventos.banco.factor if S.hoy.bancoPeces else 1) * Calendario.factorEstacion(estacion, "pesca")
	for r: Dictionary in libres:
		var debil: Variant = Noche.estructuraMasDebil(S)
		var hayQueReparar: bool = debil != null and S[debil] < K.repararTarea
		var t := "pescar"
		if r.moral < K.descansarMoral:
			t = "descansar"
		else:
			match r.exp:
				"cazador":
					if mun > K.cazarMunicionMin:
						t = "cazar"
						mun -= Diario.balasMedia()
				"cocinero":
					if not cocina and Refugiados.personas(S) >= K.cocinarPersonasMin:
						t = "cocinar"
						cocina = true
				"comico":
					t = "animar"
				"mecanico":
					if S.lampara < K.lamparaTarea and mat >= T.lampara.materiales:
						t = "lampara"
						mat -= T.lampara.materiales
				"carpintero":
					if refuerzos < Config.CONFIG.defensa.maxRefuerzos and mat >= T.reforzar.materiales:
						t = "reforzar"
						mat -= T.reforzar.materiales
						refuerzos += 1
				"chatarrero":
					t = "rebuscar"
				"recolector":
					if bayasTarea > 0 and bayasTarea >= pescaTarea:
						t = "bayas"
		if t == "pescar" and r.exp != "pescador" and aguaPrevista < aguaMinima:
			t = "agua"
			aguaPrevista += aguaTarea * Refugiados.eficacia(r)
		elif t == "pescar" and r.exp != "pescador" and hayQueReparar and mat >= T.reparar.materiales:
			t = "reparar"
			mat -= T.reparar.materiales
		Refugiados.asignarTarea(S, r.id, t)


## El «rango» de dentro de autoTareas: a quién se manda antes a defender (combatientes, gente sin oficio, los que
## destacan en algo y, los últimos, los que tienen una tarea que solo hacen ellos).
static func _rango(r: Dictionary) -> int:
	if r.exp == "combatiente":
		return 0
	if r.exp == "ninguna":
		return 1
	return 3 if Refugiados.exp(r).get("exclusiva") else 2


static func autoBarco(S: Dictionary, estrategia: Variant, retener: Variant = false) -> void:
	var K: Dictionary = Config.CONFIG.sim.compra
	var D: Dictionary = Config.CONFIG.barco.defensa
	var nivel: Variant = nivelCompra(estrategia)
	if S.barco.paso == 1:   # solo se llama en la fase 'barco': siempre hay uno
		if Barco._cierto(retener):
			for r: Dictionary in S.refugiados.duplicate():
				if r.tipo != "nino" and not r.mordido:
					Barco.pedirQuedarse(S, r.id, "comida" if S.comida >= Config.CONFIG.barco.ofertaComida + 4 else null)
		Barco.embarcar(S)
	# Lo esencial primero
	var objetivos := [
		["combustible", nivel * K.combustibleNochesPorNivel + K.combustibleMargen],
		["comida", K.comida], ["agua", K.agua], ["municion", K.municion], ["materiales", K.materiales]
	]
	for o: Array in objetivos:
		while S[o[0]] < o[1] and Barco.comprar(S, o[0], 1):
			pass   # compra de una en una
	# Con lo que sobra: vallas reforzadas (permanentes) y, si la previsión supera la defensa, un guardia a sueldo
	while S.dinero >= D.refuerzo.precio and Barco.comprarDefensa(S, "refuerzo"):
		pass   # hasta el máximo
	var pv := Noche.prevision(S, max(1, min(nivel, Dia.nivelMaximo(S))))
	if not S.guardia and pv.max > pv.defensa:
		Barco.comprarDefensa(S, "guardia")
	Barco.zarpar(S)


## Resuelve la fase en curso como lo hace el autojugador (un día entero, con su noche, cuenta como una fase). Devuelve
## false si no hay nada que resolver (la partida ha acabado). No está entre lo que exporta el núcleo: es para las pruebas.
static func autoPaso(S: Dictionary, estrategia: Variant, retener: Variant = false) -> bool:
	match S.fase:
		"inicio", "noche":
			Dia.morning(S)
		"parte":
			Dia.continuarParte(S)
		"llegadas":
			Dia.resolverLlegada(S, Dia.esDiaDeBarco(S) or Refugiados.camasLibres(S) > 0)
		"evento":
			Eventos.elegirEvento(S, autoOpcionEvento(S))
		"barco":
			autoBarco(S, estrategia, retener)
		"dia":
			autoDia(S, estrategia)
			Noche.night(S)
		_:
			return false
	return true


## Juega una partida entera sin interfaz con una estrategia de luz (número = luz fija; ver CONFIG.sim). modo (v0.5.0):
## sin decir nada, el infinito, hasta caer o llegar a maxDias; en 'campana' la partida acaba además la noche del día 365.
static func simularPartida(estrategia: Variant, semilla: int, maxDias: int, retener: Variant = false, modo: Variant = "infinito") -> Dictionary:
	var S := Partida.newGame(semilla, modo)
	S.mudo = true
	var tope := maxDias * 60
	while S.fin == null and S.noches < maxDias and tope > 0:
		tope -= 1
		if not autoPaso(S, estrategia, retener):
			tope = 0
	return { "dias": S.noches, "ultimoDia": S.dia, "causa": S.fin.causa if S.fin != null else "limite", "dinero": S.dinero, "ganado": S.stats.ganado, "puntos": Partida.puntuacion(S),
			"adultos": S.stats.adultosEmbarcados, "ninos": S.stats.ninosEmbarcados,
			"noches": S.diario.size(), "apagadas": S.stats.nochesApagada, "naufragios": S.stats.naufragios, "transformaciones": S.stats.transformaciones, "reputacion": S.reputacion }


## Object.assign({}, CONFIG.sim, opciones || {}): CONFIG.sim con lo que se le cambie para esta tanda (CONFIG no se toca).
static func _opciones(opciones: Variant) -> Dictionary:
	var K: Dictionary = Config.CONFIG.sim.duplicate()
	if opciones is Dictionary:
		K.merge(opciones, true)
	return K


## a.reduce((x, y) => x + y, 0)
static func _suma(a: Array) -> Variant:
	var total: Variant = 0
	for x: Variant in a:
		total += x
	return total


## a.reduce((x, y) => x + y, 0) / a.length (sin nada que sumar, 0 / 0: NaN, como en JavaScript)
static func _media(a: Array) -> float:
	return Js.div(_suma(a), a.size())


## +x.toFixed(1): el número con un solo decimal. Se saca de las cifras de toFixed, partidas entre 10: la división da el
## decimal más cercano, que es el número que lee JavaScript (el lector de números de Godot no es exacto).
static func _fijo1(x: Variant) -> float:
	var v := float(x)
	if is_nan(v) or is_inf(v) or absf(v) >= 4503599627370496.0:
		return v   # desde 2^52 todos son enteros: toFixed solo les añade «.0»
	var cifras := Js.to_fixed(v, 1)
	return Js.div(int(cifras.replace(".", "")), 10)


## res.map(r => r[clave])
static func _columna(res: Array, clave: String) -> Array:
	return res.map(func(r: Dictionary) -> Variant: return r[clave])


## Una fila de la tabla de simulación por estrategia: el resumen de todas sus partidas.
## { estrategia, mediaDias, mediana, pctTorre, pctDespido, pctHambre, pctLimite, dineroGanado, dineroPorNoche,
##   dineroFinal, pctApagadas, repFinal, puntos }
## opciones: lo que se le puede cambiar a CONFIG.sim para una tanda de simulaciones (o nada).
static func runSim(opciones: Variant = null) -> Array:
	var K := _opciones(opciones)
	var filas := []
	for estrategia: Variant in K.estrategias:
		var res := []
		var i := 0
		while i < K.partidas:
			res.append(simularPartida(estrategia, K.semillaBase + i, K.maxDias, K.retenerAdultos))
			i += 1
		var dias := _columna(res, "dias")
		Js.ordenar(dias, func(a: Variant, b: Variant) -> Variant: return a - b)
		var pct := func(c: Array) -> float:
			return Js.round(Js.div(100 * res.filter(func(r: Dictionary) -> bool: return c.has(r.causa)).size(), res.size()))
		var n := dias.size()
		var noches: Variant = _suma(_columna(res, "noches"))
		var mediana: Variant
		if n % 2:
			mediana = dias[(n - 1) >> 1]
		elif n == 0:
			mediana = NAN   # (undefined + undefined) / 2
		else:
			mediana = Js.div(dias[(n >> 1) - 1] + dias[n >> 1], 2)
		filas.append({
			"estrategia": nombreEstrategia(estrategia),
			"mediaDias": _fijo1(_media(dias)),
			"mediana": mediana,
			"pctTorre": pct.call(["torre"]), "pctDespido": pct.call(["despido"]), "pctHambre": pct.call(["hambre", "sed"]), "pctLimite": pct.call(["limite"]),
			"dineroGanado": _fijo1(_media(_columna(res, "ganado"))),
			"dineroPorNoche": _fijo1(Js.div(_suma(_columna(res, "ganado")), noches)) if noches else 0,
			"dineroFinal": _fijo1(_media(_columna(res, "dinero"))),
			"pctApagadas": Js.round(Js.div(100 * _suma(_columna(res, "apagadas")), noches)) if noches else 0,
			"repFinal": _fijo1(_media(_columna(res, "reputacion"))),
			"puntos": _fijo1(_media(_columna(res, "puntos")))
		})
	return filas


## La campaña (v0.5.0) con cada estrategia: las mismas partidas que runSim (semillas, número, retenerAdultos), pero en modo
## campaña y con el año entero por delante (maxDias no cuenta: el tope es el día 365). Dice hasta qué estación llegan.
## Una línea por estrategia: { estrategia, mediaDias, pctPrimavera, pctVerano, pctOtono, pctInvierno, pctContrato,
## pctTorre, pctDespido, pctHambre }. pctPrimavera…pctInvierno: % de partidas que llegan a vivir algún día de esa
## estación; pctContrato: % que acaba el año.
static func runSimCampana(opciones: Variant = null) -> Array:
	var K := _opciones(opciones)
	var C: Dictionary = Config.CONFIG.calendario
	var estaciones: Array = C.estaciones.keys()
	Js.ordenar(estaciones, func(a: String, b: String) -> Variant: return C.estaciones[a][0] - C.estaciones[b][0])   # por orden en el año
	var filas := []
	for estrategia: Variant in K.estrategias:
		var res := []
		var i := 0
		while i < K.partidas:
			res.append(simularPartida(estrategia, K.semillaBase + i, C.diasPorAnio, K.retenerAdultos, "campana"))
			i += 1
		var pct := func(si: Callable) -> float:
			return Js.round(Js.div(100 * res.filter(si).size(), res.size()))
		# Llega a una estación quien vive algún día de ella (la campaña no pasa del año 1: basta comparar el orden)
		var llega := func(e: String) -> float:
			return pct.call(func(r: Dictionary) -> bool: return estaciones.find(Calendario.fecha(r.ultimoDia).estacion) >= estaciones.find(e))
		filas.append({
			"estrategia": nombreEstrategia(estrategia),
			"mediaDias": _fijo1(_media(_columna(res, "dias"))),
			"pctPrimavera": llega.call("primavera"), "pctVerano": llega.call("verano"), "pctOtono": llega.call("otono"), "pctInvierno": llega.call("invierno"),
			"pctContrato": pct.call(func(r: Dictionary) -> bool: return r.causa == "contrato"),
			"pctTorre": pct.call(func(r: Dictionary) -> bool: return r.causa == "torre"), "pctDespido": pct.call(func(r: Dictionary) -> bool: return r.causa == "despido"),
			"pctHambre": pct.call(func(r: Dictionary) -> bool: return r.causa == "hambre" or r.causa == "sed")
		})
	return filas
