class_name Auto
## -------------------- AUTOJUGADOR Y SIMULACIÓN --------------------
## El autojugador y la simulación: juegan partidas enteras sin interfaz para medir el equilibrio.
## Igual que src/core/auto.ts del núcleo web: mismos nombres, mismas cuentas y el mismo orden.
##
## DE MOMENTO SOLO ESTÁ autoTareas (tarea 5 de la G0): el piloto del comparador la llama cada día de sus partidas, y sin
## ella ninguna pasaría de la primera tarde. El resto de auto.ts (el autojugador entero, simularPartida, runSim,
## runSimCampana y nombreEstrategia) llega con la tarea 6, que completa este archivo.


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
