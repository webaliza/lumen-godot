class_name Refugiados
## --------------------------- REFUGIADOS ---------------------------
## La gente del faro: moral y confianza, experiencias y tareas, heridas y mordeduras, y lo que el guardián decide sobre
## cada uno (examinar, echar, cuarentena, medicina, tarea).
## Igual que src/core/refugiados.ts del núcleo web: mismos nombres, mismas cuentas, mismos textos y las mismas tiradas en
## el mismo orden.
##
## Un refugiado es un Dictionary con las claves de la interfaz Refugiado de TypeScript, en su orden (las pone
## crearRefugiado). Tres cosas de JavaScript que aquí se escriben de otra manera:
##   · «exp» es también una función de Godot (la exponencial): la de este archivo se llama siempre con su clase delante,
##     Refugiados.exp(r), también aquí dentro.
##   · Un dato que una experiencia no tiene (e.destaca, e.autocura…) es undefined en JavaScript; aquí, e.get("destaca")
##     da null. Y «a || b» se escribe «a if a else b» (solo con números y textos: un diccionario vacío, que en
##     JavaScript vale como verdadero, en GDScript vale como falso).
##   · «===» entre dos refugiados mira si son el mismo objeto: aquí, is_same (el == de GDScript compara el contenido).


## Etiqueta de la persona: «Niña», «Médico», «Sin experiencia»…
static func tipoDe(r: Dictionary) -> String:
	return Textos.NINO[r.g] if r.tipo == "nino" else Textos.EXPERIENCIAS[r.exp][r.g]


## La misma etiqueta, lista para ir tras el nombre en una frase.
static func presentacion(r: Dictionary) -> String:
	if r.tipo == "nino":
		return Textos.NINO[r.g].to_lower()
	return "sin oficio conocido" if r.exp == "ninguna" else Textos.EXPERIENCIAS[r.exp][r.g].to_lower()


## Lo que cuenta de su vida anterior al llegar.
static func pasadoDe(r: Dictionary) -> String:
	if r.tipo == "nino":
		return "Viene sol" + Textos.ao(r) + ". No dice de dónde."
	return Textos.EXPERIENCIAS[r.exp].pasado.call(r)


## Quien tiene ese id, de los de dentro, o null. «r.id === id» de JavaScript: lo que no es un número no es el id de nadie
## (Js.mismo_numero: en GDScript, comparar un número con un texto es un error, no un «no»).
static func porId(S: Dictionary, id: Variant) -> Variant:
	for r: Dictionary in S.refugiados:
		if Js.mismo_numero(r.id, id):
			return r
	return null


## Los nombres de una lista de refugiados (el «.map(r => r.nombre)» del original, que no tiene una función para esto).
static func nombres(refs: Array) -> Array:
	return refs.map(func(r: Dictionary) -> String: return r.nombre)


static func quitar(S: Dictionary, r: Variant) -> void:
	for i in S.refugiados.size():
		if is_same(S.refugiados[i], r):
			S.refugiados.remove_at(i)
			return


static func cambiarMoral(r: Dictionary, d: Variant) -> void:
	r.moral = Azar.clamp(r.moral + d, 0, Config.CONFIG.limites.moral)


static func cambiarConfianza(r: Dictionary, d: Variant) -> void:
	r.confianza = Azar.clamp(r.confianza + d, 0, Config.CONFIG.limites.confianza)


## Cambia la moral de un grupo y lo apunta en el diario con su causa: una sola línea por causa, para no inundarlo.
## refs puede traer huecos (null), que no cuentan.
static func moralGrupo(S: Dictionary, refs: Array, d: Variant, causa: String, etiqueta: Variant = null) -> void:
	refs = refs.filter(func(r: Variant) -> bool: return r != null)
	if not d or refs.is_empty():
		return
	for r: Dictionary in refs:
		cambiarMoral(r, d)
	var quien := Diario.lista(nombres(refs))
	if refs.size() > 1:
		quien = etiqueta if etiqueta else ("todos" if refs.size() == S.refugiados.size() else quien)
	Diario.decir(S, "Moral " + Diario.sig(d) + " a " + quien + ": " + causa + ".", "moral")


## Moral para todos los de dentro (o para todos menos uno), con su causa.
static func moralTodos(S: Dictionary, d: Variant, causa: String, salvo: Variant = null) -> void:
	moralGrupo(S, S.refugiados.filter(func(r: Dictionary) -> bool: return not is_same(r, salvo)), d, causa, "los demás" if salvo != null else "todos")


static func eficacia(r: Dictionary) -> float:
	return Config.CONFIG.moral.eficaciaBase + r.moral * Config.CONFIG.moral.eficaciaPorMoral


static func puedeTrabajar(r: Dictionary) -> bool:
	return r.tipo != "nino" and not r.herido and not r.cuarentena


static func tieneFiebre(r: Dictionary) -> bool:
	return r.gripe > 0 or (r.mordido and r.turnos <= Config.CONFIG.mordedura.visperaFiebre)


## Datos de CONFIG de la experiencia de un refugiado ({} para niños y gente sin experiencia).
## Ojo: se llama siempre Refugiados.exp(r); exp(r) a secas es la exponencial de Godot.
static func exp(r: Dictionary) -> Dictionary:
	var e: Variant = Config.CONFIG.experiencias.get(r.exp)   # un niño (exp null) cae en «ninguna»
	return e if e != null else Config.CONFIG.experiencias.ninguna


## Multiplicador de una tarea común para quien destaca en ella.
static func factorTarea(r: Dictionary, tarea: Variant) -> Variant:
	var e := Refugiados.exp(r)
	return e.factor if tarea is String and e.get("destaca") == tarea else 1


static func esExclusiva(tarea: Variant) -> bool:
	return not Config.CONFIG.tareasComunes.has(tarea)


## Tareas que esa persona puede hacer: las comunes más la exclusiva de su experiencia.
static func tareasDe(r: Dictionary) -> Array:
	if r.tipo == "nino":
		return []
	var e := Refugiados.exp(r)
	if r.herido:
		return ["curarse"] if e.get("autocura") else []   # herido: solo quien sabe curarse a sí mismo tiene tarea
	return Config.CONFIG.tareasComunes + ([e.exclusiva] if e.get("exclusiva") else [])


## Efecto de una tarea (antes de aplicar la eficacia), en texto corto y con las cifras de CONFIG.
static func describirTarea(t: Variant, r: Variant = null) -> String:
	var T: Dictionary = Config.CONFIG.tareas
	var B: Dictionary = Config.CONFIG.balas
	var e: Dictionary = Refugiados.exp(r) if r != null else {}
	var f: Variant = factorTarea(r, t) if r != null else 1
	match t:
		"defender":
			return "defensa " + Js.texto(T.defender.defensa * f) + ", +" + Js.texto(e.municion if e.get("municion") else T.defender.municion) + " con cartuchos (" + Js.texto(B.gastoMin) + "–" + Js.texto(B.gastoMax) + " la noche que dispara)"
		"pescar":
			return "+" + Js.texto(T.pescar.comida * f) + " de comida"
		"agua":
			return "+" + Js.texto(T.agua.agua) + " de agua (×" + Diario.coma(T.agua.factorLluvia) + " si llueve), sin riesgo"
		"bayas":
			return "+" + Js.texto(T.bayas.comida * f) + " de comida, sin riesgo"
		"rebuscar":
			return "botín " + Js.texto(T.rebuscar.min) + "–" + Js.texto(T.rebuscar.max) + (" ×" + Diario.coma(f) if f > 1 else "") + " (×" + Js.texto(B.porUnidad) + " si son cartuchos), " + ("sin riesgo" if e.get("sinRiesgo") else Diario.pct(T.rebuscar.probHerida) + " de herida")
		"reparar":
			return "+" + Js.texto(T.reparar.puntos * f) + " a lo más dañado, −" + Js.texto(T.reparar.materiales) + " material"
		"descansar":
			return "+" + Js.texto(T.descansar.moral) + " de moral"
		"cazar":
			return "+" + Js.texto(T.cazar.comida) + " de comida, −" + Js.texto(B.gastoMin) + "–" + Js.texto(B.gastoMax) + " cartuchos, " + Diario.pct(T.cazar.probHerida) + " de herida"
		"curar":
			var n: Variant = e.curas if e.get("curas") else T.curar.curasPorDefecto
			return "cura " + Js.texto(n) + " " + ("heridos" if n > 1 else "herido") + " al día"
		"reforzar":
			return Js.texto(T.reforzar.materiales) + " materiales → +" + Js.texto(Config.CONFIG.defensa.refuerzoPasiva) + " de defensa pasiva permanente"
		"animar":
			return "+" + Js.texto(T.animar.moral) + " de moral a todos"
		"lampara":
			return "+" + Js.texto(T.lampara.puntos) + " de lámpara, −" + Js.texto(T.lampara.materiales) + " material"
		"cocinar":
			return "−" + Diario.pct(T.cocinar.ahorroComida) + " de comida hoy, +" + Js.texto(T.cocinar.moral) + " de moral a todos"
		"curarse":
			var a: Variant = e.get("autocura")
			return "sin medicina: " + ("la herida estará cerrada mañana" if a != null and a >= 1 else Diario.pct(a if a else 0) + " de cerrar la herida cada día") + "; mientras, no atiende a otros"
	return ""


## Lo que rinde una tarea: la cifra de base y lo que dará hoy con la eficacia de quien la hace (hoy = null si no depende de la moral).
static func rendimientoTarea(S: Dictionary, r: Dictionary, t: Variant) -> Dictionary:
	var T: Dictionary = Config.CONFIG.tareas
	var e := Refugiados.exp(r)
	var f: Variant = factorTarea(r, t)
	var ef := eficacia(r)
	var banco: Variant = Config.CONFIG.eventos.banco.factor if S.hoy.bancoPeces else 1
	var estacion: String = Calendario.fecha(S.dia).estacion   # v0.5.0: la pesca, el agua y las bayas rinden según la estación
	var u := func(x: Variant) -> String: return Diario.coma(Js.div(Js.round(x * 10), 10))
	match t:
		"defender":
			return { "base": "defensa " + Js.texto(T.defender.defensa * f), "hoy": u.call(T.defender.defensa * f * ef) }
		"pescar":
			var n: Variant = T.pescar.comida * f * banco * Calendario.factorEstacion(estacion, "pesca")
			return { "base": "+" + u.call(n), "hoy": u.call(n * ef) }
		"agua":
			var n: Variant = T.agua.agua * (T.agua.factorLluvia if S.hoy.lluvia else 1) * Calendario.factorEstacion(estacion, "agua")
			return { "base": "+" + u.call(n) + " de agua", "hoy": u.call(n * ef) }
		"bayas":
			var n: Variant = T.bayas.comida * f * Calendario.factorEstacion(estacion, "bayas")
			return { "base": "+" + u.call(n), "hoy": u.call(n * ef) }
		"rebuscar":
			var n := func(x: Variant) -> String: return Js.texto(max(1, Js.round(x * ef * f)))
			return { "base": "botín " + Js.texto(Js.round(T.rebuscar.min * f)) + "–" + Js.texto(Js.round(T.rebuscar.max * f)), "hoy": n.call(T.rebuscar.min) + "–" + n.call(T.rebuscar.max) }
		"reparar":
			return { "base": "+" + Js.texto(T.reparar.puntos * f), "hoy": Js.texto(Js.round(T.reparar.puntos * ef * f)) }
		"descansar":
			return { "base": "+" + Js.texto(T.descansar.moral) + " de moral", "hoy": null }
		"cazar":
			return { "base": "+" + Js.texto(T.cazar.comida), "hoy": u.call(T.cazar.comida * ef) }
		"curar":
			var n: Variant = e.curas if e.get("curas") else T.curar.curasPorDefecto
			return { "base": Js.texto(n) + " " + ("curas" if n > 1 else "cura"), "hoy": u.call(n * ef) }
		"reforzar":
			return { "base": "+" + Js.texto(Config.CONFIG.defensa.refuerzoPasiva) + " de defensa fija", "hoy": null }
		"animar":
			return { "base": "+" + Js.texto(T.animar.moral) + " de moral", "hoy": Js.texto(Js.round(T.animar.moral * ef)) }
		"lampara":
			return { "base": "+" + Js.texto(T.lampara.puntos), "hoy": Js.texto(Js.round(T.lampara.puntos * ef)) }
		"cocinar":
			return { "base": "−" + Diario.pct(T.cocinar.ahorroComida) + " de comida", "hoy": null }
		"curarse":
			var a: Variant = e.get("autocura")
			return { "base": "sin medicina, mañana en pie" if a != null and a >= 1 else "sin medicina, " + Diario.pct(a if a else 0) + " al día", "hoy": null }
	return { "base": "", "hoy": null }


## «+4 → hoy ≈3 (moral 50)»: la cifra de base y lo que saldrá hoy de verdad.
static func textoRendimiento(S: Dictionary, r: Dictionary, t: Variant) -> String:
	var x := rendimientoTarea(S, r, t)
	return x.base if x.hoy == null else x.base + " → hoy ≈" + x.hoy + " (moral " + Js.texto(Js.round(r.moral)) + ")"


## Resumen de lo que aporta una persona, para la puerta y para la ficha.
static func notaDe(r: Dictionary) -> String:
	if r.tipo == "nino":
		return "No trabaja ni defiende; come y bebe igual; pasaje ×" + Diario.coma(Js.div(Config.CONFIG.barco.pasajeNino.dinero, Config.CONFIG.barco.pasajeAdulto.dinero))
	var e := Refugiados.exp(r)
	var p := PackedStringArray()
	if e.get("destaca"):
		p.append("Destaca en " + Textos.TAREAS[e.destaca].to_lower() + " (" + describirTarea(e.destaca, r) + ")")
	if e.get("exclusiva"):
		p.append("Tarea exclusiva: " + Textos.TAREAS[e.exclusiva].to_lower() + " (" + describirTarea(e.exclusiva, r) + ")")
	if e.get("aciertoExamen"):
		p.append("examina heridas (acierta el " + Diario.pct(e.aciertoExamen) + ")")
	if e.get("autocura"):
		p.append("si cae herid" + Textos.ao(r) + ", puede curarse sol" + Textos.ao(r) + " sin medicina (" + ("en un día" if e.autocura >= 1 else Diario.pct(e.autocura) + " cada día") + ")")
	if e.get("factorDesgasteLampara"):
		p.append("mientras esté en el faro, la lámpara se desgasta la mitad")
	if p.is_empty():
		p.append("Hace cualquier tarea común, sin destacar en ninguna")
	return "; ".join(p)


static func elegirExperiencia(S: Dictionary) -> String:
	var R: Dictionary = Config.CONFIG.repartoExperiencias
	var claves: Array = Config.CONFIG.experiencias.keys()
	var resto := claves.filter(func(k: String) -> bool: return not R.has(k))
	return claves[Azar.elegirPonderado(S, claves.map(func(k: String) -> Variant: return R[k] if R.has(k) else Js.div(R.resto, resto.size())))]


static func camasLibres(S: Dictionary) -> int:
	return Config.CONFIG.camas - S.refugiados.size()


## Bocas que comen y beben: tú, los refugiados y el guardia a sueldo si lo hay.
static func personas(S: Dictionary) -> int:
	return 1 + S.refugiados.size() + (1 if S.guardia else 0)


## Quién puede examinar una herida: el médico antes que el enfermero.
static func examinadorDisponible(S: Dictionary, salvoId: Variant) -> Variant:
	var mejor: Variant = null
	for r: Dictionary in S.refugiados:
		if not Refugiados.exp(r).get("aciertoExamen") or not puedeTrabajar(r) or Js.mismo_numero(r.id, salvoId):
			continue
		if mejor == null or Refugiados.exp(r).aciertoExamen > Refugiados.exp(mejor).aciertoExamen:
			mejor = r
	return mejor


## o: { adulto, sano } (los dos opcionales), o nada.
## Las tiradas, en este orden: niño o adulto (si no se pide adulto), la experiencia (si es adulto), el género, el nombre,
## la moral, el secreto y, si no se pide sano, la herida a la vista (y lo que tira ponerVendaje).
static func crearRefugiado(S: Dictionary, o: Variant = null) -> Dictionary:
	if o == null:
		o = {}
	var L: Dictionary = Config.CONFIG.llegadas
	var M: Dictionary = Config.CONFIG.moral
	var esNino: bool = false if o.get("adulto") else Azar.chance(S, L.probNino)
	var tipo := "nino" if esNino else "adulto"
	var experiencia: Variant = null if esNino else elegirExperiencia(S)
	var g := "f" if Azar.chance(S, 0.5) else "m"
	var enUso: Array = S.refugiados.map(func(x: Dictionary) -> String: return x.nombre) + S.llegadas.map(func(x: Dictionary) -> String: return x.nombre)
	var libres: Array = Textos.NOMBRES[g].filter(func(n: String) -> bool: return not enUso.has(n))
	var nombre: String = Azar.pick(S, libres if not libres.is_empty() else Textos.NOMBRES[g])
	# Lo que en el original se calcula dentro del literal del objeto, en el orden en que aparece allí: id, moral y secreto
	var id: int = S.sigId
	S.sigId += 1
	var moral: int = Azar.rInt(S, M.inicioMin, M.inicioMax)
	var secreto: String = Azar.pick(S, Textos.SECRETOS_NINO if esNino else Textos.SECRETOS)
	var r := {
		"id": id, "nombre": nombre, "g": g, "tipo": tipo, "exp": experiencia,
		"moral": moral, "confianza": M.confianzaInicio,
		"tarea": null if tipo == "nino" else "defender",
		"herido": false, "diasHerido": 0,
		"vendaje": false, "diasVendaje": 0, "excusa": "", "zona": "",
		"mordido": false, "turnos": 0, "gripe": 0,
		"cuarentena": false, "examen": null, "examenDe": "", "examenAcierto": 0, "confirmado": null,
		"secreto": secreto, "secretoVisto": false, "naufrago": false
	}
	if not o.get("sano") and Azar.chance(S, L.probHeridaVisible):
		ponerVendaje(S, r)
	return r


static func ponerVendaje(S: Dictionary, r: Dictionary) -> void:
	var B: Dictionary = Config.CONFIG.mordedura
	r.vendaje = true
	r.diasVendaje = Config.CONFIG.llegadas.diasVendaje
	r.excusa = Azar.pick(S, Textos.EXCUSAS)
	r.zona = Azar.pick(S, Textos.ZONAS)
	if Azar.chance(S, B.probMentira):
		r.mordido = true
		r.turnos = Azar.rInt(S, B.nochesMin, B.nochesMax)


## Hiere a alguien. causa: texto para el diario; null = no toca la moral (quien llama la apunta agrupada).
## Sin causa (o con ""), la moral baja y el diario dice «está herido»: es el «undefined» del original, que no es null.
static func herir(S: Dictionary, r: Dictionary, causa: Variant = "") -> bool:
	if r.herido:
		return false
	r.herido = true
	r.diasHerido = 0
	if Refugiados.exp(r).get("autocura"):
		r.tarea = "curarse"
	if causa != null:
		moralGrupo(S, [r], Config.CONFIG.heridas.moral, causa if causa else "está herid" + Textos.ao(r))
	return true


## Cierra una herida y devuelve a su tarea a quien se estaba curando a sí mismo.
static func sanar(r: Dictionary) -> void:
	r.herido = false
	r.diasHerido = 0
	if r.tarea == "curarse":
		var exclusiva: Variant = Refugiados.exp(r).get("exclusiva")
		r.tarea = exclusiva if exclusiva else "defender"


## La mordedura de un transformado (v0.4): quien la recibe se transformará en 1–3 noches, y todos lo saben.
static func morder(S: Dictionary, v: Dictionary) -> void:
	var B: Dictionary = Config.CONFIG.mordedura
	var n: int = Azar.rInt(S, B.nochesMin, B.nochesMax)
	v.turnos = min(v.turnos, n) if v.mordido else n
	v.mordido = true
	v.confirmado = "mordedura"
	moralGrupo(S, [v], Config.CONFIG.heridas.moral, "está mordid" + Textos.ao(v))
	Diario.decir(S, v.nombre + " está mordid" + Textos.ao(v) + ": se transformará en " + Js.texto(B.nochesMin) + "–" + Js.texto(B.nochesMax) + " noches, con fiebre la víspera. Cuarentena, echar" + Textos.le(v) + " o arriesgarte.", "malo")


## Quien sabe de heridas la examina (el acierto de médico y enfermero está en CONFIG.experiencias). Sirve para refugiados y para quien espera en la puerta.
static func examinar(S: Dictionary, r: Variant) -> bool:
	if r == null or not r.vendaje or r.examen:
		return false
	var med: Variant = examinadorDisponible(S, r.id)
	if med == null:
		return false
	var acierto: float = Refugiados.exp(med).aciertoExamen
	var verdad := "mordedura" if r.mordido else "limpio"
	r.examen = verdad if Azar.chance(S, acierto) else ("limpio" if verdad == "mordedura" else "mordedura")
	r.examenDe = med.nombre
	r.examenAcierto = acierto
	Diario.decir(S, med.nombre + " levanta el vendaje de " + r.nombre + " y tarda en hablar: «Yo diría que son dientes. No pondría la mano en el fuego»." if r.examen == "mordedura"
		else med.nombre + " mira la herida de " + r.nombre + ": «Parece lo que dice. Parece».")
	return true


## Echar a alguien: gratis y en cualquier momento. Sin castigo si era una mordedura.
static func echar(S: Dictionary, id: Variant) -> bool:
	var r: Variant = porId(S, id)
	var M: Dictionary = Config.CONFIG.moral
	if r == null or S.fin != null:
		return false
	quitar(S, r)
	S.stats.echados += 1
	if S.barco != null and S.barco.get("decisiones") != null:
		S.barco.decisiones.erase(Js.texto(id))   # delete S.barco.decisiones[id]: las claves de «decisiones» son texto
	var quedan: bool = not S.refugiados.is_empty()
	if r.mordido:
		Diario.decir(S, r.nombre + " cruza la valla sin volverse. Sabe lo que lleva dentro." + (" Nadie te reprocha nada; nadie duerme tampoco." if quedan else "") if r.confirmado == "mordedura"
			else "Al cruzar la valla, a " + r.nombre + " se le cae el vendaje. Dientes." + (" Nadie te reprocha nada; nadie duerme tampoco." if quedan else " Tenías razón. No consuela."), "malo")
		moralTodos(S, M.echarMordido, "echaste a " + r.nombre + ", que estaba mordid" + Textos.ao(r))
	elif r.tipo == "nino":
		Diario.decir(S, r.nombre + " no entiende por qué. Se queda un rato al otro lado de la valla, con su hatillo." + (" En la cena nadie levanta la vista del plato." if quedan else " Cenas sin hambre."), "malo")
		moralTodos(S, M.echarNino, "echaste a " + r.nombre + ", " + ("una niña" if r.g == "f" else "un niño"))
	else:
		Diario.decir(S, r.nombre + " recoge lo suyo sin mirar a nadie. La puerta se cierra detrás." + (" Los demás lo han visto todo." if quedan else ""), "malo")
		moralTodos(S, M.echar, "echaste a " + r.nombre)
	return true


static func asignarTarea(S: Dictionary, id: Variant, tarea: Variant) -> bool:
	var r: Variant = porId(S, id)
	if r == null or not tareasDe(r).has(tarea):
		return false
	r.tarea = tarea
	return true


static func ponerCuarentena(S: Dictionary, id: Variant, si: Variant) -> bool:
	var r: Variant = porId(S, id)
	var encerrar := Js.cierto(si)   # !!si: un sí o un no de JavaScript ([] y {} encierran, NaN abre)
	if r == null or r.cuarentena == encerrar:
		return false
	r.cuarentena = encerrar
	Diario.decir(S, "Cierras a " + r.nombre + " en el cuarto de las redes. La llave pesa en el bolsillo." if encerrar else "Abres el cuarto de las redes. " + r.nombre + " sale parpadeando.")
	return true


static func curarConMedicina(S: Dictionary, id: Variant) -> bool:
	var r: Variant = porId(S, id)
	if r == null or not r.herido or S.medicinas < 1:
		return false
	S.medicinas -= 1
	sanar(r)
	Diario.decir(S, "Gastas una medicina en " + r.nombre + ". Por la tarde ya se tiene en pie.", "bueno")
	return true
