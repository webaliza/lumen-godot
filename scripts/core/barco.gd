class_name Barco
## ------------------------------ BARCO -----------------------------
## La llegada del barco, quién embarca y quién se queda, la tienda y la defensa que vende, y zarpar.
## Igual que src/core/barco.ts del núcleo web: mismos nombres, mismas cuentas, mismos textos y las mismas tiradas en el
## mismo orden.
##
## «decisiones» va por id de refugiado: en JavaScript esas claves (números) salen siempre de menor a mayor, se pongan en
## el orden que se pongan. Aquí son texto: se ponen con Js.poner_clave_numerica, que las deja en ese orden, y se leen
## con Js.texto(id).
##
## Lo que llega de fuera (un id, la oferta, el recurso, cuántos, qué defensa) es Variant: con algo que no toca, la
## función contesta que no, como el original, en vez de dar un error de Godot.


static func llegaBarco(S: Dictionary) -> Dictionary:
	var C: Dictionary = Config.CONFIG.barco
	var cobro: Variant = S.cobroPendiente
	S.dinero += cobro
	S.stats.ganado += cobro
	S.cobroPendiente = 0
	for k: String in C.lote:
		S[k] += C.lote[k]
	var seVaGuardia: bool = S.guardia
	S.guardia = false
	S.barco = { "paso": 1, "cobro": cobro, "pasaje": 0, "rep": 0, "embarcados": 0, "descubiertos": 0, "decisiones": {} }
	S.apagadasCapitulo = 0   # con el barco, la Compañía pasa página: la próxima noche a oscuras vuelve a costar lo mínimo (también en v0.5.0, aunque el capítulo ya no empiece aquí)
	for r: Dictionary in S.refugiados + S.muelle:
		Js.poner_clave_numerica(S.barco.decisiones, r.id, { "estado": "embarca", "pedido": false })
	Diario.decir(S, "El barco fondea frente al faro. Bajan el lote y te pagan las noches de luz: " + Diario.chelines(cobro) + ".", "bueno")
	if not S.muelle.is_empty():
		Diario.decir(S, Diario.lista(S.muelle.map(func(r: Dictionary) -> String: return r.nombre)) + " " + ("esperan" if S.muelle.size() > 1 else "espera") + " ya en el muelle, con el hatillo al hombro.")
	if seVaGuardia:
		Diario.decir(S, "El guardia a sueldo recoge su fusil y sube a la chalupa sin despedirse. Su contrato acababa hoy.")
	S.fase = "barco"
	return S


static func probQuedarse(r: Dictionary, conOferta: bool) -> float:
	return Azar.clamp(Js.div(r.moral + r.confianza, 200) + (Config.CONFIG.barco.bonusOferta if conOferta else 0), 0, 1)


static func enElMuelle(S: Dictionary, id: Variant) -> Variant:
	for r: Dictionary in S.muelle:
		if Refugiados._es_su_id(r, id):
			return r
	return null


## Camas que quedarán libres cuando zarpe la chalupa: las del faro menos quienes ya han dicho que se quedan.
static func plazasBarco(S: Dictionary) -> int:
	var B: Variant = S.barco
	if B == null:
		return 0
	var quedan := 0
	for r: Dictionary in S.refugiados + S.muelle:
		var d: Variant = B.decisiones.get(Js.texto(r.id))
		if d != null and d.estado == "queda":
			quedan += 1
	return Config.CONFIG.camas - quedan


## Pide a un adulto (del faro o del muelle) que se quede; hace falta una cama para él. oferta: null | 'comida' | 'dinero'.
static func pedirQuedarse(S: Dictionary, id: Variant, oferta: Variant = null) -> bool:
	var B: Variant = S.barco
	var C: Dictionary = Config.CONFIG.barco
	var delMuelle: Variant = enElMuelle(S, id)
	var r: Variant = Refugiados.porId(S, id)
	if r == null:
		r = delMuelle
	if S.fase != "barco" or B == null or B.paso != 1 or r == null or r.tipo == "nino":
		return false
	var d: Variant = B.decisiones.get(Js.texto(id))
	if d == null or d.pedido or plazasBarco(S) <= 0:
		return false
	var conComida: bool = oferta is String and oferta == "comida"
	var conDinero: bool = oferta is String and oferta == "dinero"
	if conComida and S.comida < C.ofertaComida:
		return false
	if conDinero and S.dinero < C.ofertaDinero:
		return false
	d.pedido = true
	if Azar.chance(S, probQuedarse(r, _cierto(oferta))):
		d.estado = "queda"
		if conComida:
			S.comida -= C.ofertaComida
		if conDinero:
			S.dinero -= C.ofertaDinero
		Diario.decir(S, r.nombre + " mira el barco, luego la torre, y deja el hatillo en el suelo. «Total, ya he llegado hasta aquí». Se queda: tendrá cama en cuanto zarpe la chalupa." if delMuelle != null
			else r.nombre + " mira el barco, luego la torre. «Una semana más», dice. Se queda.", "bueno")
	else:
		Diario.decir(S, r.nombre + " ni se lo piensa. «He venido por el barco, no por el faro». Sube a la pasarela." if delMuelle != null
			else r.nombre + " niega con la cabeza. «Aquí solo se espera». Sube a la pasarela.")
	return true


## «!!x» de JavaScript: lo que vale como «sí». Una lista o un diccionario vacíos valen como «sí» (en GDScript, como
## «no») y un NaN, como «no» (en GDScript, como «sí»).
static func _cierto(x: Variant) -> bool:
	if x is Array or x is Dictionary:
		return true
	if x is float and is_nan(x):
		return false
	return true if x else false


## Embarca a todos los que no se quedan (los del faro y los del muelle): pasaje y reputación.
static func embarcar(S: Dictionary) -> bool:
	var B: Variant = S.barco
	var C: Dictionary = Config.CONFIG.barco
	if S.fase != "barco" or B == null or B.paso != 1:
		return false
	var dinero: Variant = 0
	var rep: Variant = 0
	var nA := 0
	var nN := 0
	var desc := 0
	for r: Dictionary in S.refugiados + S.muelle:   # una lista aparte (el concat del original): dentro se quita gente de las dos
		var d: Variant = B.decisiones.get(Js.texto(r.id))
		if d != null and d.estado == "queda":
			continue
		var p: Dictionary = C.pasajeNino if r.tipo == "nino" else C.pasajeAdulto
		dinero += p.dinero
		rep += p.rep
		if r.tipo == "nino":
			nN += 1
		else:
			nA += 1
		if r.mordido and Azar.chance(S, C.probDescubrirMordido):
			desc += 1
		var i := _indice(S.muelle, r)
		if i >= 0:
			S.muelle.remove_at(i)
		else:
			Refugiados.quitar(S, r)
	# Quien esperaba en el muelle y ha aceptado quedarse ocupa ahora una de las camas libres.
	var seQuedan: Array = S.muelle.duplicate()
	S.muelle.clear()   # S.muelle.splice(0): la misma lista, vacía
	for r: Dictionary in seQuedan:
		S.refugiados.append(r)
	S.dinero += dinero
	S.stats.ganado += dinero
	S.stats.adultosEmbarcados += nA
	S.stats.ninosEmbarcados += nN
	Partida.cambiarRep(S, rep)
	if nA + nN > 0:
		Diario.decir(S, "Embarcan " + Js.texto(nA + nN) + ". Desde cubierta, alguien levanta la mano. Pasaje: " + Diario.chelines(dinero) + " y +" + Js.texto(rep) + " de reputación.", "bueno")
	else:
		Diario.decir(S, "Nadie sube al barco esta vez.")
	if desc > 0:
		Partida.cambiarRep(S, desc * C.repMordidoDescubierto)
		Diario.decir(S, "Antes de perderse de vista, el barco se detiene. Un disparo. La radio escupe tu nombre: embarcaste a un mordido. " + Diario.sig(desc * C.repMordidoDescubierto) + " de reputación.", "malo")
	B.pasaje = dinero
	B.rep = rep
	B.embarcados = nA + nN
	B.descubiertos = desc
	B.paso = 2
	return true


## lista.indexOf(x) de JavaScript con un objeto: la posición de ese mismo diccionario (no de uno igual), o -1.
static func _indice(lista: Array, x: Variant) -> int:
	for i in lista.size():
		if is_same(lista[i], x):
			return i
	return -1


## Compra n unidades en la tienda del barco.
static func comprar(S: Dictionary, recurso: Variant, n: Variant = null) -> bool:
	var precio: Variant = Config.CONFIG.barco.precios.get(recurso)
	if not _cierto(n):
		n = 1   # n || 1
	if S.fase != "barco" or S.barco == null or precio == null:
		return false
	if S.dinero < precio * n:
		return false
	S.dinero -= precio * n
	S[recurso] += Diario.enBalas(recurso, n)   # la munición se vende en paquetes de CONFIG.balas.porUnidad balas
	return true


## Defensa que vende el barco: 'refuerzo' (vallas reforzadas, permanente) o 'guardia' (a sueldo, hasta el próximo barco).
static func comprarDefensa(S: Dictionary, cual: Variant) -> bool:
	var D: Variant = Config.CONFIG.barco.defensa.get(cual)
	if S.fase != "barco" or S.barco == null or D == null or S.dinero < D.precio:
		return false
	if cual == "refuerzo":
		if S.refuerzos >= Config.CONFIG.defensa.maxRefuerzos:
			return false
		S.refuerzos += 1
		Diario.decir(S, "Los del barco clavan postes y chapa durante dos horas. Vallas reforzadas: +" + Js.texto(Config.CONFIG.defensa.refuerzoPasiva) + " de defensa pasiva, para siempre.", "bueno")
	else:
		if S.guardia:
			return false
		S.guardia = true
		# Solo cambia lo que se dice: tras el último barco de la campaña no viene otro que se lo lleve
		Diario.decir(S, "Baja de la chalupa un tipo callado con un fusil viejo. Trae sus propios cartuchos y su saco: no pide cama ni cartuchos. Cobra por adelantado, come de lo tuyo y " + ("se va con el próximo barco" if vendraOtroBarco(S) else "se queda hasta el final del contrato") + ".", "bueno")
	S.dinero -= D.precio
	return true


static func zarpar(S: Dictionary) -> bool:
	if S.fase != "barco" or S.barco == null:
		return false
	if S.barco.paso == 1:
		embarcar(S)
	# v0.5.0: el capítulo ya no avanza aquí (es la semana del calendario) y el barco vuelve a su sitio aunque este llegara tarde
	S.barcoDia = siguienteBarco(S.dia)
	S.retrasos = 0
	S.barco = null
	var faltan: int = S.barcoDia - S.dia
	Diario.decir(S, "El barco leva anclas. Es el último de tu contrato." if S.modo == "campana" and Calendario.esFinDeAnio(S.dia)
		else "El barco leva anclas. " + ("Volverá mañana." if faltan == 1 else "Volverá en " + Js.texto(faltan) + " días."))
	Dia.empezarDia(S)
	return true


## El día en que le toca al barco siguiente al que zarpa hoy (v0.5.0): el primer día de barco del calendario posterior a hoy.
## Los días de barco son el 7 de cada semana y el 365 (la semana 53). Un barco retrasado zarpa uno o dos días tarde, ya en
## la semana siguiente, y el próximo vuelve al día 7 de esa semana. Si el de la semana 52 se retrasa al día 365, ese día
## hace también de barco de la semana 53: no hay dos barcos el mismo día ni uno pendiente para después del año.
static func siguienteBarco(hoy: int) -> int:
	var deEstaSemana := Calendario.diaDelBarco(hoy)
	return deEstaSemana if deEstaSemana > hoy else Calendario.diaDelBarco(hoy + 1)


## ¿Vendrá otro barco? Con uno fondeado, otro después de ese; si no, el que se espera. En el infinito, siempre. En la
## campaña no viene ninguno después del último del contrato (el del día 365): nada debe prometer «el próximo barco».
## Solo sirve para decirlo bien: ninguna regla depende de esto.
static func vendraOtroBarco(S: Dictionary) -> bool:
	return S.modo != "campana" or (siguienteBarco(S.dia) if S.fase == "barco" and S.barco != null else S.barcoDia) <= Config.CONFIG.calendario.diasPorAnio


## Agrupa la lógica del barco bajo un solo nombre, como pide el plan. (Las funciones, como Callable: se llaman con .call.)
static var ship: Dictionary = { "llegar": llegaBarco, "pedirQuedarse": pedirQuedarse, "embarcar": embarcar, "comprar": comprar, "comprarDefensa": comprarDefensa,
	"zarpar": zarpar, "probQuedarse": probQuedarse, "plazasBarco": plazasBarco }
