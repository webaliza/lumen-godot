class_name Dia
## ------------------------------- DÍA ------------------------------
## La mañana (parte, naufragio, clima, llegadas) y el día del guardián (sus acciones y la luz).
## Igual que src/core/dia.ts del núcleo web: mismos nombres, mismas cuentas, mismos textos y las mismas tiradas en el
## mismo orden.
##
## Cosas de JavaScript que aquí se escriben de otra manera:
##   · Dentro de una frase del original puede haber una tirada (`…en ${pick(S, ZONAS)}. ${cierreTransformado(…)}`): se
##     evalúan de izquierda a derecha. Aquí cada una va antes a su variable, en ese orden, y luego se monta la frase.
##   · «a && chance(S, p)»: la tirada solo se hace si «a» se cumple. «and» y «or» de GDScript también cortan.
##   · S.llegadas[0] de una lista vacía es undefined; aquí se mira antes si está vacía.
##   · «acoger» (resolverLlegada), «nivel» (fijarLuz), «id» y «estructura» llegan como Variant: quien llama puede pasar
##     un 0 por un false o algo que no existe, y la función tiene que contestar que no, no dar un error de Godot.
##   · Las cifras que el original redondea (Math.round, Math.floor) quedan como enteros, para que el estado siga
##     teniendo enteros donde el de JavaScript los tiene.


# ------------------------- FASE DE MAÑANA -------------------------

## Amanece: parte de la mañana, clima, demanda y llegadas.
static func morning(S: Dictionary) -> Dictionary:
	if S.fin != null:
		return S
	S.dia += 1
	# El calendario (v0.5.0): el capítulo es la semana, y avanza al empezar cada una (ya no al zarpar el barco)
	var hoy := Calendario.fecha(S.dia)
	S.anio = hoy.anio
	S.capitulo = hoy.semana
	S.informe = []
	S.hoy = { "lluvia": false, "niebla": false, "bancoPeces": false, "hordaExtra": 0, "radio": false, "cocina": false, "guardiaSinCenar": false }
	S.evento = null
	S.llegadas = []
	if S.despedido:
		Diario.decir(S, "Una lancha en el muelle. No trae víveres: trae una carta.", "malo")
		return Partida.terminar(S, "despido")
	decirFecha(S)
	if S.dia > 1:
		parteDeLaManana(S)
	naufragio(S)
	S.demanda = Azar.elegirPonderado(S, Config.CONFIG.demanda.pesos) + 1
	S.hoy.lluvia = Azar.chance(S, Calendario.factorEstacion(hoy.estacion, "lluvia"))   # v0.5.0: llueve más o menos según la estación (la misma tirada de siempre)
	Diario.decir(S, Textos.CLIMA["lluvia" if S.hoy.lluvia else "seco"][S.demanda - 1], "clima")
	if esDiaDeBarco(S):
		Diario.decir(S, "Hoy se espera el barco de suministros." + (
			" " + Diario.lista(_nombres(S.muelle)) + " " + ("siguen" if S.muelle.size() > 1 else "sigue") + " en el muelle, mirando el horizonte." if not S.muelle.is_empty() else ""), "bueno")
	generarLlegadas(S)
	S.fase = "parte"
	return S


## Los nombres de una lista de refugiados (el «.map(r => r.nombre)» del original).
static func _nombres(refs: Array) -> Array:
	return refs.map(func(r: Dictionary) -> String: return r.nombre)


## El parte de la mañana empieza por la fecha (v0.5.0): semana y día, y la estación el día en que empieza (con lo que cambia).
static func decirFecha(S: Dictionary) -> void:
	var K: Dictionary = Config.CONFIG.calendario
	var f := Calendario.fecha(S.dia)
	var anio: String = ("Año " + Js.texto(f.anio) + ". ") if f.anio > 1 else ""   # solo en el infinito: la campaña acaba con el año 1
	Diario.decir(S, anio + (
		"Semana " + Js.texto(f.semana) + ": el último día del año. " + mayuscula(Textos.ESTACION[f.estacion]) + "." if Calendario.esFinDeAnio(S.dia)
		else "Semana " + Js.texto(f.semana) + ", día " + Js.texto(f.diaSemana) + " de " + Js.texto(K.diasPorSemana) + ". " + mayuscula(Textos.ESTACION[f.estacion]) + "."), "clima")
	if S.dia > 1 and Calendario.fecha(S.dia - 1).estacion != f.estacion:
		Diario.decir(S, Textos.EMPIEZA_ESTACION[f.estacion] + " " + efectosEstacion(f.estacion), "clima")


static func mayuscula(t: String) -> String:
	return t.substr(0, 1).to_upper() + t.substr(1)


## Lo que una estación cambia en el agua, la pesca y las bayas, con las cifras de CONFIG.estaciones.
static func efectosEstacion(e: String) -> String:
	var agua := Calendario.factorEstacion(e, "agua")
	var pesca := Calendario.factorEstacion(e, "pesca")
	var bayas := Calendario.factorEstacion(e, "bayas")
	var p := []
	if agua != 1:
		p.append("recoger agua rinde ×" + Diario.coma(agua))
	if pesca != 1:
		p.append("la pesca, ×" + Diario.coma(pesca))
	if bayas <= 0:
		p.append("no hay bayas")
	elif bayas != 1:
		p.append("las bayas, ×" + Diario.coma(bayas))
	if p.is_empty():
		return "El agua, la pesca y las bayas rinden lo de siempre."
	return mayuscula("; ".join(PackedStringArray(p.slice(0, -1))) + " y " + p[-1] if p.size() > 1 else p[0]) + "."


## Lo que dará hoy pescar o recoger agua al guardián (v0.5.0): la cifra de la acción, doblada por el banco de peces o la
## lluvia, por el factor de la estación. valor es la cuenta exacta; si sale entera (siempre, en primavera y en otoño), eso
## es lo que da y min = max; si no, la acción la redondea al azar a uno de los dos enteros de alrededor (min o max), más
## veces al que quede más cerca. factor es el de la estación. No toca el estado ni el azar: es lo que enseña la interfaz
## y lo que usan las propias acciones.
## que: "pescar" o "agua". Devuelve { valor, min, max, factor }.
static func rendimientoAccion(S: Dictionary, que: String) -> Dictionary:
	var A: Dictionary = Config.CONFIG.acciones
	var base: Variant
	if que == "agua":
		base = A.agua.agua * (A.agua.factorLluvia if S.hoy.lluvia else 1)
	else:
		base = A.pescar.comida * (Config.CONFIG.eventos.banco.factor if S.hoy.bancoPeces else 1)
	var factor := Calendario.factorEstacion(Calendario.fecha(S.dia).estacion, "agua" if que == "agua" else "pesca")
	var valor: float = base * factor
	var entero := Js.round(valor)
	if absf(valor - entero) < 1e-9:
		return { "valor": int(entero), "min": int(entero), "max": int(entero), "factor": factor }
	return { "valor": valor, "min": int(floorf(valor)), "max": int(floorf(valor)) + 1, "factor": factor }


## Lo que da de verdad la acción: si la cuenta no sale entera se redondea al azar; si sale entera no se tira del azar
## (el orden de las tiradas no cambia).
static func rendimientoEstacion(S: Dictionary, que: String) -> int:
	var r := rendimientoAccion(S, que)
	return r.min if r.min == r.max else Azar.redondeoAzar(S, r.valor)


## Reputación que cuesta apagar esta noche: depende de cuántas noches a oscuras llevas desde el último barco (v0.4.1).
static func costeApagada(S: Dictionary) -> Variant:
	var t: Array = Config.CONFIG.luz.repApagada
	return t[int(min(S.apagadasCapitulo, t.size() - 1))]


## Tras una noche a oscuras, a veces el mar devuelve lo que el faro no avisó (v0.4). El naufragio llega a oídos de la Compañía (v0.4.1).
static func naufragio(S: Dictionary) -> void:
	var Nf: Dictionary = Config.CONFIG.naufragio
	if not S.apagadaAnoche:
		return
	S.apagadaAnoche = false
	if not Azar.chance(S, Nf.prob):
		return
	var n: Variant = Azar.rInt(S, Nf.materialesMin, Nf.materialesMax)
	S.materiales += n
	Diario.decir(S, Azar.pick(S, [
		"La marea ha dejado tablones, cabos y media chalupa entre las rocas. Anoche, sin luz, alguien no vio los bajos. Recoges lo que sirve: +" + Js.texto(n) + " de materiales.",
		"Al alba la cala está llena de madera rota y lona empapada. Un barco buscó el faro y no lo encontró. Aprovechas lo que flota: +" + Js.texto(n) + " de materiales.",
		"Un casco abierto contra los bajos, a media milla. En cubierta ya no se mueve nadie. La corriente te trae sus restos: +" + Js.texto(n) + " de materiales."
	]), "evento")
	Partida.cambiarRep(S, Nf.rep)
	S.stats.naufragios += 1
	Diario.decir(S, "Antes del mediodía la Compañía ya lo sabe: un barco perdido en tu tramo de costa, con el faro apagado. Lo apuntan a tu nombre: " + Diario.sig(Nf.rep) + " de reputación.", "malo")
	if Azar.chance(S, Nf.probSuperviviente):
		var r := Refugiados.crearRefugiado(S, { "sano": true })
		r.naufrago = true
		S.llegadas.append(r)
		Diario.decir(S, "Entre los restos, agarrad" + Textos.ao(r) + " a un madero, alguien respira todavía. Pide entrar.", "evento")


## Cómo se acaba con quien se ha transformado (v0.4): tú con el hacha, un adulto despierto o entre varios.
## victima: a quien ha atacado (no cuenta entre los que pueden acabar con él), o null.
static func cierreTransformado(S: Dictionary, z: Dictionary, victima: Variant) -> String:
	var capaces: Array = S.refugiados.filter(func(r: Dictionary) -> bool:
		return r.tipo != "nino" and not r.cuarentena and not r.herido and not is_same(r, victima) and not (r.mordido and r.turnos <= 0))
	var modos := ["guardian"]
	if capaces.size() >= 1:
		modos.append("uno")
	if capaces.size() >= 2:
		modos.append("varios")
	var pron := "ella" if z.g == "f" else "él"
	match Azar.pick(S, modos):
		"uno":
			var k: Dictionary = Azar.pick(S, capaces)
			return Azar.pick(S, [
				k.nombre + " estaba despiert" + Textos.ao(k) + ": " + Textos.le(z) + " tumbó con la barra de la puerta antes de que llegara a la escalera. No ha soltado la barra desde entonces.",
				k.nombre + " " + Textos.le(z) + " esperó detrás de la puerta con el hacha de la leña. Un solo golpe. Luego se sentó en el suelo y no dijo nada."
			])
		"varios":
			var nombres := Diario.lista(_nombres(capaces.slice(0, 3)))
			return Azar.pick(S, [
				"Entre " + nombres + " " + Textos.le(z) + " acorralaron contra el fogón y acabaron con " + pron + " a golpes de remo. Nadie ha dicho una palabra desde entonces.",
				nombres + " " + Textos.le(z) + " sujetaron contra el suelo hasta que alguien encontró el martillo. Lo hicieron entre todos, para que no pesara sobre nadie."
			])
	return Azar.pick(S, [
		"Bajaste tú, con el hacha de incendios. " + z.nombre + " ya no te conocía. Dos golpes; " + Textos.le(z) + " enterraste al alba, lejos del aljibe.",
		"Tuviste que bajar tú, con el hacha de incendios, y acabar con " + pron + " al pie de la escalera. Las manos te han temblado toda la mañana."
	])


## lista.indexOf(x) de JavaScript con un objeto: la posición de ese mismo diccionario (no de uno igual), o -1.
static func _indice(lista: Array, x: Variant) -> int:
	for i in lista.size():
		if is_same(lista[i], x):
			return i
	return -1


static func parteDeLaManana(S: Dictionary) -> void:
	var B: Dictionary = Config.CONFIG.mordedura
	var M: Dictionary = Config.CONFIG.moral
	# 0. Quien esperaba en el muelle un barco retrasado: la mordedura no espera al barco
	for z: Dictionary in S.muelle.filter(func(r: Dictionary) -> bool: return r.mordido and r.turnos <= 0):
		# S.muelle.splice(S.muelle.indexOf(z), 1). (Si no estuviera, el splice(-1, 1) del original quitaría al último;
		# no puede pasar: z sale de la propia lista y solo se quita aquí.)
		var i := _indice(S.muelle, z)
		if not S.muelle.is_empty():
			S.muelle.remove_at(i if i >= 0 else S.muelle.size() - 1)
		S.stats.muertos += 1
		S.stats.transformaciones += 1
		Diario.decir(S, "En la caseta del muelle, " + z.nombre + " se transformó durante la noche. Al alba seguía arañando la puerta por dentro. Bajaste tú, con el hacha de incendios" + ("; los demás del muelle miraban desde las rocas" if not S.muelle.is_empty() else "") + ".", "malo")
	# 1. Transformaciones durante la noche: siempre hay que acabar con el transformado
	for z: Dictionary in S.refugiados.filter(func(r: Dictionary) -> bool: return r.mordido and r.turnos <= 0):
		if _indice(S.refugiados, z) < 0:
			continue
		Refugiados.quitar(S, z)
		S.stats.muertos += 1
		S.stats.transformaciones += 1
		if z.cuarentena:
			Diario.decir(S, "De madrugada, golpes en el cuarto cerrado. " + z.nombre + " ya no era " + z.nombre + ". La puerta aguantó hasta el alba; entonces abriste tú, con el hacha de incendios. Fue rápido.", "malo")
			Refugiados.moralTodos(S, B.moralTransformacionCuarentena, "una noche entera oyendo a " + z.nombre + " al otro lado de la puerta")
			continue
		var origen: String = "Todos sabíais que iba a pasar." if z.confirmado == "mordedura" else ("Lo del vendaje era mentira." if z.vendaje else "La fiebre no era un catarro.")
		var otros: Array = S.refugiados.filter(func(r: Dictionary) -> bool: return not r.cuarentena and not (r.mordido and r.turnos <= 0))
		if otros.is_empty():
			var a_solas := cierreTransformado(S, z, null)
			Diario.decir(S, z.nombre + " se transformó a solas, en la oscuridad. " + origen + " " + a_solas, "malo")
			Refugiados.moralTodos(S, B.moralTransformacion, z.nombre + " se transformó dentro")
			continue
		var v: Dictionary = Azar.pick(S, otros)
		var muere := Azar.chance(S, B.probMatar)
		if muere:
			Refugiados.quitar(S, v)
			S.stats.muertos += 1
			var cierre := cierreTransformado(S, z, v)
			Diario.decir(S, z.nombre + " se levantó en mitad de la noche. " + origen + " " + v.nombre + " dormía al lado: no llegó a gritar. " + cierre, "malo")
		else:
			# En la frase del original, primero la zona y después el cierre: las tiradas, en ese orden
			var zona: String = Azar.pick(S, Textos.ZONAS)
			var cierre := cierreTransformado(S, z, v)
			Diario.decir(S, z.nombre + " se transformó mientras dormían. " + origen + " " + v.nombre + " se " + Textos.le(z) + " quitó de encima con una silla, pero tarde: lleva los dientes marcados en " + zona + ". " + cierre, "malo")
		Refugiados.moralTodos(S, B.moralTransformacion, z.nombre + " se transformó dentro")
		if not muere:
			Refugiados.morder(S, v)
	# 2. Heridos sin curar
	for r: Dictionary in S.refugiados.duplicate():
		if not r.herido:
			continue
		r.diasHerido += 1
		if r.diasHerido > Config.CONFIG.heridas.diasParaMorir:
			Refugiados.quitar(S, r)
			S.stats.muertos += 1
			Diario.decir(S, r.nombre + " no ha despertado. La herida olía mal desde ayer. Nadie quiere su manta.", "malo")
			Refugiados.moralTodos(S, M.verMorir, "la muerte de " + r.nombre)
	# 3. Marchas por moral baja (y robos)
	for r: Dictionary in S.refugiados.duplicate():
		if r.tipo == "nino" or r.herido or r.cuarentena:
			continue
		if r.moral < M.umbralMarcha and Azar.chance(S, M.probMarcha):
			Refugiados.quitar(S, r)
			S.stats.marchados += 1
			var conStock: Array = Config.CONFIG.barco.precios.keys().filter(func(k: String) -> bool: return S[k] > 0)
			if not conStock.is_empty() and Azar.chance(S, M.probRoboAlMarchar):
				var rec: String = Azar.pick(S, conStock)
				var n: Variant = min(S[rec], Diario.enBalas(rec, Azar.rInt(S, M.roboMin, M.roboMax)))
				S[rec] -= n
				Diario.decir(S, r.nombre + " se ha ido antes del alba, con la moral por los suelos. " + ("Falta" if n == 1 else "Faltan") + " " + Diario.cuanto(rec, n) + ". No dejó nota.", "malo")
			else:
				Diario.decir(S, "La cama de " + r.nombre + " está hecha. Se fue caminando hacia tierra, con la moral por los suelos. Nadie " + Textos.le(r) + " oyó salir.", "malo")
	# 4. Vendajes que cierran y gripes que pasan
	for r: Dictionary in S.refugiados:
		if r.gripe > 0:
			r.gripe -= 1
			if r.gripe == 0 and not Refugiados.tieneFiebre(r):
				Diario.decir(S, "A " + r.nombre + " le ha bajado la fiebre. Parece que era un catarro.", "bueno")
		if r.vendaje and not r.mordido:
			r.diasVendaje -= 1
			if r.diasVendaje <= 0:
				r.vendaje = false
				r.confirmado = "limpio"
				Diario.decir(S, r.nombre + " se ha quitado el vendaje. Costra limpia. Era verdad.", "bueno")


## Devuelve { uno, dos }: la probabilidad de que llegue una persona y la de que lleguen dos.
static func probLlegadas(S: Dictionary) -> Dictionary:
	var L: Dictionary = Config.CONFIG.llegadas
	var p1: float = max(L.minimo, L.probUno - L.reduccionPorCapitulo * (S.capitulo - 1))
	return { "uno": p1, "dos": L.probDos * Js.div(p1, L.probUno) }


static func generarLlegadas(S: Dictionary) -> void:
	var p := probLlegadas(S)
	var x := Azar.rand(S)
	var n := 2 if x < p.dos else (1 if x < p.dos + p.uno else 0)
	for i in n:
		S.llegadas.append(Refugiados.crearRefugiado(S))


## Cierra el parte de la mañana y pasa a llegadas / evento.
static func continuarParte(S: Dictionary) -> Dictionary:
	if S.fase != "parte":
		return S
	return siguienteLlegada(S)


static func siguienteLlegada(S: Dictionary) -> Dictionary:
	if not S.llegadas.is_empty():
		S.fase = "llegadas"
		return S
	return Eventos.tirarEvento(S)


## El día del barco, quien llega no necesita cama: espera en el muelle y embarca con su pasaje (v0.4).
static func esDiaDeBarco(S: Dictionary) -> bool:
	return S.dia >= S.barcoDia


## Moral que cuesta rechazar a quien espera en la puerta (menos si de verdad no había cama).
static func penaRechazo(S: Dictionary, r: Dictionary) -> Variant:
	var M: Dictionary = Config.CONFIG.moral
	var pen: Variant = M.rechazarNino if r.tipo == "nino" else M.rechazar
	return int(Js.round(pen * M.factorRechazoSinCamas)) if not esDiaDeBarco(S) and Refugiados.camasLibres(S) <= 0 else pen


## Acoge o rechaza a quien espera en la puerta.
static func resolverLlegada(S: Dictionary, acoger: Variant) -> bool:
	if S.fase != "llegadas" or S.llegadas.is_empty():
		return false
	var r: Dictionary = S.llegadas[0]
	var alMuelle := esDiaDeBarco(S)
	if acoger:
		if not alMuelle and Refugiados.camasLibres(S) <= 0:
			return false
		S.llegadas.pop_front()
		S.stats.acogidos += 1
		if alMuelle:
			S.muelle.append(r)
			Diario.decir(S, r.nombre + (", con su vendaje en " + r.zona + "," if r.vendaje else "") + " se sienta en el muelle, de cara al mar, a esperar el barco. No pide cama ni plato.")
		else:
			S.refugiados.append(r)
			Diario.decir(S, r.nombre + " entra. Lleva un vendaje en " + r.zona + "; dice que es por " + r.excusa + "." if r.vendaje
				else r.nombre + ", " + Refugiados.presentacion(r) + ", cruza la puerta. Deja el hatillo junto a una cama.")
	else:
		var pen: Variant = penaRechazo(S, r)
		S.llegadas.pop_front()
		S.stats.rechazados += 1
		Diario.decir(S, "Le dices a " + r.nombre + " que no. Tiene ocho años, quizá nueve. Se queda mirando la puerta cerrada." + (" Dentro nadie dice nada." if not S.refugiados.is_empty() else "") if r.tipo == "nino"
			else r.nombre + " asiente despacio y vuelve por donde vino." + (" Los de dentro lo han visto." if not S.refugiados.is_empty() else ""), "malo")
		Refugiados.moralTodos(S, pen, "le cerraste la puerta a " + r.nombre + ", " + ("una niña" if r.g == "f" else "un niño") if r.tipo == "nino" else "rechazaste a " + r.nombre)
	siguienteLlegada(S)
	return true


## Hacerle sitio (v0.4): sin camas libres, echar a alguien (coste normal de echar) para que entre quien espera.
static func hacerSitio(S: Dictionary, id: Variant) -> bool:
	var viejo: Variant = Refugiados.porId(S, id)
	if S.fase != "llegadas" or S.llegadas.is_empty() or viejo == null or esDiaDeBarco(S) or Refugiados.camasLibres(S) > 0:
		return false
	Refugiados.echar(S, id)
	return resolverLlegada(S, true)


# --------------------------- FASE DE DÍA --------------------------

static func empezarDia(S: Dictionary) -> Dictionary:
	var A: Dictionary = Config.CONFIG.acciones.rebuscar
	S.acciones = Config.CONFIG.guardian.acciones - (A.accionesPerdidas if S.guardian.heridoDias > 0 else 0)
	# v0.5.0: con cuántas empieza el día (la interfaz saca de ahí la hora). La primera vez, la clave se añade al final del
	# estado, como en JavaScript. Con corchetes: «S.accionesDia = …» crearía la clave como StringName, no como texto.
	S["accionesDia"] = S.acciones
	if S.guardian.heridoDias > 0:
		S.guardian.heridoDias -= 1
	S.luz = min(S.luz, nivelMaximo(S))
	S.fase = "dia"
	Noche.revisarTareas(S)
	return S


static func nivelMaximo(S: Dictionary) -> int:
	var L: Dictionary = Config.CONFIG.luz
	var maximo: int = L.niveles.size() - 1
	if S.lampara <= 0:
		maximo = L.nivelMaxLamparaRota
	elif S.lampara < L.umbralLamparaLimitada:
		maximo = L.nivelMaxLamparaLimitada
	while maximo > 0 and L.niveles[maximo].combustible > S.combustible:
		maximo -= 1
	return maximo


static func fijarLuz(S: Dictionary, nivel: Variant) -> int:
	S.luz = Azar.clamp(int(Js.round(nivel)), 0, nivelMaximo(S))
	return S.luz


static func puedeActuar(S: Dictionary) -> bool:
	return S.fase == "dia" and S.acciones > 0 and S.fin == null


## estructura: "vallas", "puertas" o "torre" (con cualquier otra cosa, no hace nada).
static func accionReparar(S: Dictionary, estructura: Variant) -> bool:
	var A: Dictionary = Config.CONFIG.acciones.reparar
	if not puedeActuar(S) or not Textos.ESTRUCTURA.has(estructura):
		return false
	if S.materiales < A.materiales or S[estructura] >= Config.CONFIG.limites.estructura:
		return false
	S.materiales -= A.materiales
	S.acciones -= 1
	S[estructura] = min(Config.CONFIG.limites.estructura, S[estructura] + A.puntos)
	Diario.decir(S, "Clavas tablones en " + Textos.ESTRUCTURA[estructura] + " hasta que te sangran los nudillos. +" + Js.texto(A.puntos) + ".")
	return true


static func accionLampara(S: Dictionary) -> bool:
	var A: Dictionary = Config.CONFIG.acciones.lampara
	if not puedeActuar(S) or S.materiales < A.materiales or S.lampara >= Config.CONFIG.limites.lampara:
		return false
	S.materiales -= A.materiales
	S.acciones -= 1
	S.lampara = min(Config.CONFIG.limites.lampara, S.lampara + A.puntos)
	Diario.decir(S, "Limpias la lente, cambias la mecha, engrasas el giro. La lámpara: +" + Js.texto(A.puntos) + ".")
	return true


static func accionPescar(S: Dictionary) -> bool:
	if not puedeActuar(S):
		return false
	var n := rendimientoEstacion(S, "pescar")
	S.comida += n
	S.acciones -= 1
	Diario.decir(S, "Los peces casi saltan al cubo. +" + Js.texto(n) + " de comida." if S.hoy.bancoPeces
		else ("Dos horas de caña bajo la lluvia, calado hasta los huesos. +" + Js.texto(n) + " de comida." if S.hoy.lluvia else "Dos horas de caña en las rocas. +" + Js.texto(n) + " de comida."))
	return true


static func accionAgua(S: Dictionary) -> bool:
	if not puedeActuar(S):
		return false
	var n := rendimientoEstacion(S, "agua")
	S.agua += n
	S.acciones -= 1
	Diario.decir(S, "Pones todos los cubos bajo el canalón. +" + Js.texto(n) + " de agua." if S.hoy.lluvia else "Vacías el aljibe y filtras lo que queda. +" + Js.texto(n) + " de agua.")
	return true


static func accionRebuscar(S: Dictionary) -> bool:
	if not puedeActuar(S):
		return false
	var A: Dictionary = Config.CONFIG.acciones.rebuscar
	var rec: String = Azar.pick(S, A.recursos)
	var n: Variant = Diario.enBalas(rec, Azar.rInt(S, A.min, A.max))
	S[rec] += n
	S.acciones -= 1
	var t := "Cruzas el istmo con la marea baja. Vuelves con " + Diario.cuanto(rec, n) + "."
	if Azar.chance(S, A.probHerida):
		S.guardian.heridoDias = A.diasHerido
		t += " Y con un tobillo abierto: " + Js.texto(A.diasHerido) + " días con una acción menos."
		Diario.decir(S, t, "malo")
	else:
		Diario.decir(S, t)
	return true


static func accionHablar(S: Dictionary, id: Variant) -> bool:
	var r: Variant = Refugiados.porId(S, id)
	var A: Dictionary = Config.CONFIG.acciones.hablar
	if not puedeActuar(S) or r == null:
		return false
	S.acciones -= 1
	Refugiados.cambiarConfianza(r, A.confianza)
	if Azar.chance(S, A.probSecreto):
		if r.vendaje and not r.confirmado:
			if r.mordido:
				r.confirmado = "mordedura"
				Diario.decir(S, r.nombre + " calla mucho rato. Luego se sube la manga. Son dientes. «No me eches de noche», dice.", "malo")
			else:
				r.confirmado = "limpio"
				Diario.decir(S, r.nombre + " se quita el vendaje para que lo veas: fue " + r.excusa + ", de verdad. Se ríe por primera vez.", "bueno")
			return _cierreDeHablar(S, r)
		if not r.secretoVisto:
			r.secretoVisto = true
			Diario.decir(S, "Hablas con " + r.nombre + " un buen rato" + (", a través de la puerta" if r.cuarentena else "") + ". " + r.secreto)
			return _cierreDeHablar(S, r)
	Diario.decir(S, Azar.pick(S, [
		"Hablas con " + r.nombre + " a través de la puerta cerrada. Contesta. Con eso basta por hoy.",
		"Te sientas en el suelo, al otro lado de la puerta de " + r.nombre + ". Le cuentas cómo está el mar."
	] if r.cuarentena else ([
		"Le enseñas a " + r.nombre + " cómo gira la lente. Pregunta si la luz llega hasta su casa.",
		r.nombre + " te cuenta cómo se llamaba su gato. Tú escuchas. Con eso basta.",
		"Le tallas a " + r.nombre + " un barco con un trozo de corcho. Lo guarda sin decir nada."
	] if r.tipo == "nino" else [
		"Te sientas un rato con " + r.nombre + ". Habláis del mar, que es hablar de todo.",
		r.nombre + " te cuenta cómo era su calle. Tú escuchas. Con eso basta.",
		"Compartes tu tabaco con " + r.nombre + ". No hace falta decir mucho."
	])))
	return _cierreDeHablar(S, r)


## El «cierre» de accionHablar (en el original, una función dentro de la otra): la moral de quien ha hablado contigo.
static func _cierreDeHablar(S: Dictionary, r: Dictionary) -> bool:
	var A: Dictionary = Config.CONFIG.acciones.hablar
	Refugiados.moralGrupo(S, [r], A.moral, "has hablado con " + ("ella" if r.g == "f" else "él") + " (confianza " + Diario.sig(A.confianza) + ")")
	return true


static func accionCurarGuardian(S: Dictionary) -> bool:
	if S.fase != "dia" or S.guardian.heridoDias <= 0 or S.medicinas < 1:
		return false
	S.medicinas -= 1
	S.guardian.heridoDias = 0
	Diario.decir(S, "Te coses el tobillo con la última luz de la tarde. Mañana subirás la escalera sin cojear.")
	return true
