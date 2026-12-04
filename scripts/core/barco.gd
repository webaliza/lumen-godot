class_name Barco
## ------------------------------ BARCO -----------------------------
## La llegada del barco, quién embarca y quién se queda, la tienda y la defensa que vende, y zarpar.
## Igual que src/core/barco.ts del núcleo web: mismos nombres, mismas cuentas y mismos textos.
##
## DE MOMENTO SOLO ESTÁ LO QUE NECESITAN LOS EVENTOS (tarea 4 de la G0): trasEvento (eventos.ts) llama a llegaBarco el
## día del barco. El resto de barco.ts (quién se queda, embarcar, la tienda, zarpar…) llega con la tarea 5, que completa
## este archivo; hasta entonces Lumen no exporta nada de aquí. Lo que hay se prueba contra el núcleo web en
## pruebas/pruebas.gd.
##
## «decisiones» va por id de refugiado: en JavaScript esas claves (números) salen siempre de menor a mayor, se pongan en
## el orden que se pongan. Aquí son texto y se ponen con Js.poner_clave_numerica, que las deja en ese orden.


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
