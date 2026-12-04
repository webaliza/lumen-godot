class_name Eventos
## ----------------------------- EVENTOS ----------------------------
## La lista de eventos del día (EVENTS), la tirada que elige uno y lo que pasa al resolverlo.
## Igual que src/core/eventos.ts del núcleo web: mismos nombres, mismas cuentas, mismos textos y las mismas tiradas en el
## mismo orden.
##
## Cada evento de EVENTS es un Dictionary con «id», «titulo», «hostil» y sus funciones (Callable, se llaman con .call):
##   condicion(S) -> bool                 ¿puede salir hoy?
##   aplicar(S) -> Dictionary             lo que pasa: { texto, datos (si los hay), moral (si la hay) }
##   opciones(S, d) -> Array              solo si el evento pide una decisión: las opciones ({ texto, off, nota, id })
##   elegir(S, i, d) -> void              solo si pide una decisión: lo que pasa al elegir la opción i
## Las funciones son las «static func» _<id>_<función> de más abajo. Un evento sin decisión no tiene las claves
## «opciones» ni «elegir» (se mira con .has, como el «ev.opciones ?» del original). En el original, las opciones de
## algunos eventos no reciben «d»; aquí lo reciben todas (un Callable no admite argumentos de más).
##
## Una opción sin «off», «nota» o «id» no tiene esa clave (undefined en JavaScript); se lee con .get.


## Adultos que andan sueltos por el faro (ni niños ni aislados).
static func adultosDentro(S: Dictionary) -> Array:
	return S.refugiados.filter(func(r: Dictionary) -> bool: return r.tipo != "nino" and not r.cuarentena)


## A quién puede subirle la fiebre de repente: ni a quien ya la tiene, ni a los aislados, ni a un mordido ya sabido.
static func candidatosFiebre(S: Dictionary) -> Array:
	return S.refugiados.filter(func(r: Dictionary) -> bool: return not Refugiados.tieneFiebre(r) and not r.cuarentena and r.confirmado != "mordedura")


## Cada evento solo sale si su condición encaja con lo que hay en el faro ese día (revisadas en v0.4).
static var EVENTS: Array[Dictionary] = [
	{ "id": "niebla", "titulo": "Niebla", "hostil": false,
		"condicion": _niebla_condicion, "aplicar": _niebla_aplicar },
	{ "id": "tormenta", "titulo": "Tormenta", "hostil": false,
		"condicion": _siempre, "aplicar": _tormenta_aplicar },
	{ "id": "herido", "titulo": "Herido grave en la puerta", "hostil": false,
		"condicion": _herido_condicion, "aplicar": _herido_aplicar, "opciones": _herido_opciones, "elegir": _herido_elegir },
	{ "id": "fiebre", "titulo": "Fiebre", "hostil": true,
		"condicion": _fiebre_condicion, "aplicar": _fiebre_aplicar, "opciones": _fiebre_opciones, "elegir": _fiebre_elegir },
	{ "id": "robo", "titulo": "Robo nocturno", "hostil": true,
		"condicion": _robo_condicion, "aplicar": _robo_aplicar, "opciones": _robo_opciones, "elegir": _robo_elegir },
	{ "id": "horda", "titulo": "Horda errante", "hostil": true,
		"condicion": _horda_condicion, "aplicar": _horda_aplicar },
	{ "id": "banco", "titulo": "Banco de peces", "hostil": false,
		"condicion": _siempre, "aplicar": _banco_aplicar },
	{ "id": "grieta", "titulo": "Grieta en la lámpara", "hostil": true,
		"condicion": _grieta_condicion, "aplicar": _grieta_aplicar },
	{ "id": "radio", "titulo": "Radio", "hostil": false,
		"condicion": _radio_condicion, "aplicar": _radio_aplicar },
	{ "id": "pelea", "titulo": "Pelea", "hostil": true,
		"condicion": _pelea_condicion, "aplicar": _pelea_aplicar, "opciones": _pelea_opciones, "elegir": _pelea_elegir }
]


## La condición de los eventos que pueden salir cualquier día (tormenta y banco de peces).
static func _siempre(_S: Dictionary) -> bool:
	return true


# ------------------------------ niebla ------------------------------

static func _niebla_condicion(S: Dictionary) -> bool:
	return S.demanda < Config.CONFIG.demanda.max


static func _niebla_aplicar(S: Dictionary) -> Dictionary:
	S.hoy.niebla = true
	S.demanda = min(Config.CONFIG.demanda.max, S.demanda + Config.CONFIG.eventos.niebla.demanda)
	return { "texto": "A media tarde la niebla se cierra sobre el canal, más espesa de lo que anunciaba la mañana. Los barcos necesitarán más luz de la prevista: demanda " + Js.texto(S.demanda) + "." }


# ----------------------------- tormenta -----------------------------

static func _tormenta_aplicar(S: Dictionary) -> Dictionary:
	var t: String = (
		"La lluvia de la mañana se vuelve temporal antes del mediodía. Cae agua a cántaros: recoger agua rinde el doble. Amainará al anochecer; la demanda de luz no cambia." if S.hoy.lluvia
		else "El tiempo cambia de golpe a media mañana: el cielo se cierra y rompe a llover a cántaros. Recoger agua rinde el doble. Amainará al anochecer; la demanda de luz no cambia.")
	S.hoy.lluvia = true
	# Un barco que toca el último día del año (v0.5.0) no se retrasa: caería en el año siguiente (y en la campaña, no llegaría nunca)
	if S.retrasos < Config.CONFIG.barco.maxRetrasosPorCapitulo and not Calendario.esFinDeAnio(S.barcoDia):
		var eraHoy := Dia.esDiaDeBarco(S)
		S.barcoDia += Config.CONFIG.eventos.tormenta.retraso
		S.retrasos += 1
		t += " Por radio: el barco de suministros se retrasa un día."
		if eraHoy and not Dia.esDiaDeBarco(S) and not S.muelle.is_empty():
			t += " " + Diario.lista(S.muelle.map(func(r: Dictionary) -> String: return r.nombre)) + " " + ("pasarán" if S.muelle.size() > 1 else "pasará") + " la noche en la caseta del muelle, esperándolo."
	return { "texto": t }


# ------------------------------ herido ------------------------------

## Solo si hay una cama que darle y no es día de barco (ese día, quien llega espera en el muelle).
static func _herido_condicion(S: Dictionary) -> bool:
	return Refugiados.camasLibres(S) > 0 and not Dia.esDiaDeBarco(S)


static func _herido_aplicar(S: Dictionary) -> Dictionary:
	var r := Refugiados.crearRefugiado(S, { "adulto": true, "sano": true })
	Refugiados.ponerVendaje(S, r)
	return { "texto": r.nombre + ", " + Refugiados.presentacion(r) + ", se sostiene contra el marco. Hay sangre en " + r.zona + ". Dice que fue " + r.excusa + ". Pide una medicina y un rincón donde tumbarse.", "datos": { "ref": r } }


static func _herido_opciones(S: Dictionary, _d: Variant) -> Array:
	var lleno: bool = Refugiados.camasLibres(S) <= 0
	var sinMed: bool = S.medicinas < 1
	var cama := "ocupará la cama " + Js.texto(S.refugiados.size() + 1) + " de " + Js.texto(Config.CONFIG.camas)
	return [
		{ "texto": "Darle una medicina y abrirle", "off": lleno or sinMed, "nota": "No hay camas libres" if lleno else ("No tienes medicinas" if sinMed else "−1 medicina · " + cama) },
		{ "texto": "Abrirle sin medicina", "off": lleno, "nota": "No hay camas libres" if lleno else "Entra herido (" + Js.texto(Config.CONFIG.heridas.diasParaMorir) + " días para curarle) · " + cama },
		{ "texto": "Cerrar la puerta", "nota": Diario.sig(Config.CONFIG.moral.rechazar) + " de moral a los de dentro" if not S.refugiados.is_empty() else "Dentro no hay nadie que lo vea" }
	]


static func _herido_elegir(S: Dictionary, i: Variant, d: Dictionary) -> void:
	var r: Dictionary = d.ref
	var E: Dictionary = Config.CONFIG.eventos.herido
	if i == 0:
		S.medicinas -= 1
		r.moral = E.moralAgradecido
		r.confianza = E.confianzaAgradecido
		S.refugiados.append(r)
		S.stats.acogidos += 1
		Diario.decir(S, "Le das la medicina. " + r.nombre + " te agarra la muñeca un segundo, sin fuerza. Se queda.", "bueno")
	elif i == 1:
		r.herido = true
		r.diasHerido = 0
		if Refugiados.exp(r).get("autocura"):
			r.tarea = "curarse"
		S.refugiados.append(r)
		S.stats.acogidos += 1
		Diario.decir(S, "Dejas pasar a " + r.nombre + ". No hay medicina: " + ("tendrá que coserse sol" + Textos.ao(r) if Refugiados.exp(r).get("autocura") else "alguien tendrá que cuidar esa herida") + ".")
	else:
		S.stats.rechazados += 1
		Diario.decir(S, "Cierras. " + r.nombre + " resbala hasta sentarse al otro lado. Al mediodía ya no está.", "malo")
		Refugiados.moralTodos(S, Config.CONFIG.moral.rechazar, "le cerraste la puerta a " + r.nombre + ", que venía herid" + Textos.ao(r))


# ------------------------------ fiebre ------------------------------

static func _fiebre_condicion(S: Dictionary) -> bool:
	return candidatosFiebre(S).size() > 0


static func _fiebre_aplicar(S: Dictionary) -> Dictionary:
	var F: Dictionary = Config.CONFIG.eventos.fiebre
	var r: Dictionary = Azar.pick(S, candidatosFiebre(S))
	r.gripe = Azar.rInt(S, F.diasMin, F.diasMax)
	return { "texto": r.nombre + " amanece ardiendo, tiritando bajo dos mantas. Dice que es un catarro, que mañana estará bien." + (" Todavía lleva el vendaje." if r.vendaje else ""), "datos": { "id": r.id } }


static func _fiebre_opciones(S: Dictionary, _d: Variant) -> Array:
	return [
		{ "texto": "Cuarentena", "nota": "Cuarto cerrado. No trabajará" },
		{ "texto": "Echarle del faro", "nota": "La moral de los demás lo paga, salvo que fuera mordedura" if S.refugiados.size() > 1 else "No queda nadie dentro para verlo" },
		{ "texto": "Dejarlo estar", "nota": "Quizá sea un catarro" }
	]


static func _fiebre_elegir(S: Dictionary, i: Variant, d: Dictionary) -> void:
	var r: Variant = Refugiados.porId(S, d.id)
	if r == null:
		return
	if i == 0:
		if not Refugiados.ponerCuarentena(S, r.id, true):
			Diario.decir(S, r.nombre + " ya estaba en el cuarto de las redes. Sigue ahí.")
	elif i == 1:
		Refugiados.echar(S, r.id)
	else:
		Diario.decir(S, "Le dejas un vaso de agua a " + r.nombre + " y sigues con lo tuyo.")


# ------------------------------- robo -------------------------------

## Solo con al menos dos adultos sueltos dentro: con uno solo no hay a quién acusar ni de quién dudar.
static func _robo_condicion(S: Dictionary) -> bool:
	return S.comida >= Config.CONFIG.eventos.robo.min and adultosDentro(S).size() >= Config.CONFIG.eventos.robo.minAdultos


static func _robo_aplicar(S: Dictionary) -> Dictionary:
	var R: Dictionary = Config.CONFIG.eventos.robo
	var n: Variant = min(S.comida, Azar.rInt(S, R.min, R.max))
	S.comida -= n
	var ladron: Variant = Azar.pick(S, adultosDentro(S)).id if Azar.chance(S, R.probLadronDentro) else null
	return { "texto": "Faltan " + Js.texto(n) + " raciones de la despensa. El candado está intacto. Alguien de dentro, o alguien que sabe trepar.", "datos": { "n": n, "ladron": ladron } }


static func _robo_opciones(S: Dictionary, _d: Variant) -> Array:
	var ops: Array = adultosDentro(S).map(func(r: Dictionary) -> Dictionary: return { "texto": "Acusar a " + r.nombre, "id": r.id })
	ops.append({ "texto": "No acusar a nadie", "nota": "La comida no vuelve" })
	return ops


static func _robo_elegir(S: Dictionary, i: Variant, d: Dictionary) -> void:
	var R: Dictionary = Config.CONFIG.eventos.robo
	var op: Variant = _opcion(S.evento.opciones, i)
	var r: Variant = Refugiados.porId(S, op.id) if op != null and op.get("id") else null
	if r == null:
		Diario.decir(S, "No dices nada. Cambias el candado de sitio. La cena es más corta.")
		return
	if _mismo_numero(d.ladron, r.id):
		var dev := int(floorf(Js.div(d.n, 2)))
		S.comida += dev
		for o: Dictionary in S.refugiados:
			if not is_same(o, r):
				Refugiados.cambiarConfianza(o, R.aciertoConfianzaOtros)
		Diario.decir(S, r.nombre + " no lo niega. Saca " + ("una ración" if dev == 1 else Js.texto(dev) + " raciones") + " de debajo del colchón; el resto ya no existe. «Tenía hambre», dice. Como todos.", "bueno")
		Refugiados.moralGrupo(S, [r], R.aciertoMoral, Textos.le(r) + " descubriste con la comida delante de todos")
	else:
		Refugiados.cambiarConfianza(r, R.errorConfianza)
		Diario.decir(S, r.nombre + " vuelca su hatillo delante de todos. No hay nada. No vuelve a mirarte en todo el día.", "malo")
		Refugiados.moralGrupo(S, [r], R.errorMoral, Textos.le(r) + " acusaste sin pruebas")
		Refugiados.moralTodos(S, R.errorMoralOtros, "la acusación sin pruebas contra " + r.nombre, r)


# ------------------------------- horda ------------------------------

## Sin lámpara que encender no habrá asalto esta noche: la horda pasa de largo.
static func _horda_condicion(S: Dictionary) -> bool:
	return Dia.nivelMaximo(S) > 0


static func _horda_aplicar(S: Dictionary) -> Dictionary:
	S.hoy.hordaExtra += Config.CONFIG.eventos.horda.extra
	return { "texto": "Desde la galería se ve un grupo grande en la carretera de la costa. Caminan sin rumbo, pero esta noche pasarán cerca: +" + Js.texto(Config.CONFIG.eventos.horda.extra) + " de horda si hay luz que los guíe." }


# ------------------------------- banco ------------------------------

static func _banco_aplicar(S: Dictionary) -> Dictionary:
	S.hoy.bancoPeces = true
	return { "texto": "El agua hierve de plata junto a las rocas. Las gaviotas enloquecen. Hoy, pescar rinde el doble." }


# ------------------------------ grieta ------------------------------

static func _grieta_condicion(S: Dictionary) -> bool:
	return S.lampara > 0


static func _grieta_aplicar(S: Dictionary) -> Dictionary:
	S.lampara = Azar.clamp(S.lampara + Config.CONFIG.eventos.grieta.lampara, 0, Config.CONFIG.limites.lampara)
	return { "texto": "Un chasquido seco arriba. Una grieta cruza la lente de lado a lado: " + Diario.sig(Config.CONFIG.eventos.grieta.lampara) + " de lámpara." }


# ------------------------------- radio ------------------------------

## Sin nada que encender, la petición no tendría respuesta posible.
static func _radio_condicion(S: Dictionary) -> bool:
	return Dia.nivelMaximo(S) > 0


static func _radio_aplicar(S: Dictionary) -> Dictionary:
	S.hoy.radio = true
	S.demanda = Config.CONFIG.eventos.radio.nivel
	return { "texto": "Entre la estática, una voz de mujer: «…sin timón, a la deriva hacia los bajos. Faro, si nos oís: toda la luz que tengáis». Piden Máxima. Pagan doble si cumples; " + Diario.sig(Config.CONFIG.eventos.radio.repFallo) + " de reputación si no." }


# ------------------------------- pelea ------------------------------

## Los que pueden pelearse: adultos sueltos y sin herir.
static func _los_que_pelean(S: Dictionary) -> Array:
	return S.refugiados.filter(func(r: Dictionary) -> bool: return r.tipo != "nino" and not r.cuarentena and not r.herido)


static func _pelea_condicion(S: Dictionary) -> bool:
	return _los_que_pelean(S).size() >= 2


static func _pelea_aplicar(S: Dictionary) -> Dictionary:
	var ad := _los_que_pelean(S)
	var a: Dictionary = Azar.pick(S, ad)
	var b: Dictionary = Azar.pick(S, ad.filter(func(x: Dictionary) -> bool: return not is_same(x, a)))
	return { "texto": "Gritos en la cocina. " + a.nombre + Diario.yNombre(b.nombre) + " ruedan por el suelo; por una manta, por una palabra, por nada. " + ("Las separan. Las dos te miran" if a.g == "f" and b.g == "f" else "Los separan. Los dos te miran") + " a ti.",
			"datos": { "a": a.id, "b": b.id }, "moral": { "ids": [a.id, b.id], "d": Config.CONFIG.eventos.pelea.moral, "causa": "la pelea" } }


static func _pelea_opciones(S: Dictionary, d: Variant) -> Array:
	var a: Dictionary = Refugiados.porId(S, d.a)
	var b: Dictionary = Refugiados.porId(S, d.b)
	return [
		{ "texto": "Ponerte de parte de " + a.nombre, "nota": b.nombre + " no lo olvidará" },
		{ "texto": "Ponerte de parte de " + b.nombre, "nota": a.nombre + " no lo olvidará" },
		{ "texto": "No meterte", "nota": ("Las dos" if a.g == "f" and b.g == "f" else "Los dos") + " confiarán un poco menos en ti" }
	]


static func _pelea_elegir(S: Dictionary, i: Variant, d: Dictionary) -> void:
	var P: Dictionary = Config.CONFIG.eventos.pelea
	var a: Variant = Refugiados.porId(S, d.a)
	var b: Variant = Refugiados.porId(S, d.b)
	if a == null or b == null:
		return
	if i == 2:
		Refugiados.cambiarConfianza(a, P.neutralConfianza)
		Refugiados.cambiarConfianza(b, P.neutralConfianza)
		Diario.decir(S, "Subes a la linterna sin decir nada. Abajo, el silencio pesa más que los gritos.")
		return
	var f: Dictionary = a if i == 0 else b
	var c: Dictionary = b if i == 0 else a
	Refugiados.cambiarConfianza(f, P.favorConfianza)
	Refugiados.cambiarConfianza(c, P.contraConfianza)
	Diario.decir(S, "Le das la razón a " + f.nombre + ". " + c.nombre + " recoge su plato y cena fuera, de cara al mar.")
	Refugiados.moralGrupo(S, [f], P.favorMoral, "le diste la razón en la pelea")
	Refugiados.moralGrupo(S, [c], P.contraMoral, "te pusiste en su contra en la pelea")


# ------------------------- la tirada y la elección -------------------------

## opciones[i] de JavaScript: la opción en esa posición, o null si i no es una posición de la lista (undefined).
static func _opcion(opciones: Array, i: Variant) -> Variant:
	if not (i is int or i is float) or i < 0 or i >= opciones.size() or i != floorf(i):
		return null
	return opciones[int(i)]


## a === b de JavaScript entre dos números (o lo que haya en su lugar: un null no es igual a ningún número).
static func _mismo_numero(a: Variant, b: Variant) -> bool:
	return (a is int or a is float) and (b is int or b is float) and a == b


## Los sucesos hostiles pesan más cada capítulo; desde la v0.5.0 el capítulo es la semana (en el infinito, la del año en curso).
static func probEventoHostil(S: Dictionary) -> float:
	var E: Dictionary = Config.CONFIG.eventos
	return min(E.probHostilMax, E.probHostilBase + E.hostilPorCapitulo * (S.capitulo - 1))


static func tirarEvento(S: Dictionary) -> Dictionary:
	var E: Dictionary = Config.CONFIG.eventos
	if not Azar.chance(S, E.probBase):
		return trasEvento(S)
	var hostil := Azar.chance(S, probEventoHostil(S))
	var cand: Array = EVENTS.filter(func(e: Dictionary) -> bool: return e.hostil == hostil and e.condicion.call(S))
	if cand.is_empty():
		cand = EVENTS.filter(func(e: Dictionary) -> bool: return e.condicion.call(S))
	if cand.is_empty():
		return trasEvento(S)
	var ev: Dictionary = Azar.pick(S, cand)
	var res: Dictionary = ev.aplicar.call(S)
	var texto: Variant = res.get("texto")
	var datos: Variant = res.get("datos")
	S.evento = { "id": ev.id, "titulo": ev.titulo, "texto": texto if texto else "", "datos": datos if datos != null else {}, "opciones": [], "decision": false, "extra": [], "resultado": [] }
	var ops: Array = ev.opciones.call(S, S.evento.datos) if ev.has("opciones") else []
	S.evento.decision = ops.size() > 0
	S.evento.opciones = ops if not ops.is_empty() else [{ "texto": "Seguir" }]
	Diario.decir(S, ev.titulo + ". " + S.evento.texto, "evento")
	var moral: Variant = res.get("moral")
	if moral != null:
		# El cambio de moral que trae el propio suceso se apunta detrás de su texto.
		var n0: int = S.informe.size()
		Refugiados.moralGrupo(S, moral.ids.map(func(id: Variant) -> Variant: return Refugiados.porId(S, id)), moral.d, moral.causa)
		S.evento.extra = _lineas_desde(S, n0)
	S.fase = "evento"
	return S


## S.informe.slice(n0).map(x => ({ t: x.t, c: x.c })): lo que se ha escrito en el informe desde la línea n0, sin el día.
static func _lineas_desde(S: Dictionary, n0: int) -> Array:
	return S.informe.slice(n0).map(func(x: Dictionary) -> Dictionary: return { "t": x.t, "c": x.c })


## Elige una opción del evento. Si era una decisión, queda el resultado a la vista; una segunda llamada lo cierra.
static func elegirEvento(S: Dictionary, i: Variant) -> bool:
	var e: Variant = S.evento
	if S.fase != "evento" or e == null:
		return false
	if e.decision:
		var op: Variant = _opcion(e.opciones, i)
		if op == null or op.get("off"):
			return false
		var n0: int = S.informe.size()
		for x: Dictionary in EVENTS:
			if x.id == e.id:   # EVENTS.find(x => x.id === e.id): el primero con ese id
				x.elegir.call(S, i, e.datos)
				break
		e.resultado = _lineas_desde(S, n0)
		e.decision = false
		e.opciones = [{ "texto": "Seguir" }]
		return true
	S.evento = null
	trasEvento(S)
	return true


static func trasEvento(S: Dictionary) -> Dictionary:
	if S.dia >= S.barcoDia:
		return Barco.llegaBarco(S)
	return Dia.empezarDia(S)
