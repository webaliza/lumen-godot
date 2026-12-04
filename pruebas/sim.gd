extends SceneTree
## Simulación por consola: lo mismo que escribe tools/sim.cjs del repo web, con el núcleo portado.
## Primero, la tabla del modo infinito (Lumen.runSim); después, la campaña: una línea por estrategia con el % de partidas
## que llega a cada estación, el % que termina el año y de qué caen las demás (Lumen.runSimCampana).
## Uso: godot --headless --no-header --path . --script res://pruebas/sim.gd
## Tiene que salir, línea a línea, lo mismo que con «node tools/sim.cjs» del repo web y el núcleo web de referencia/
## (LUMEN_CORE=referencia/lumen-core-web-final.cjs), salvo los milisegundos de las dos líneas que dicen cuánto se ha
## tardado: lo comprueba tools/comparar-sim.cjs. No escribe ningún archivo.
## Sale con 0, o con 1 si Godot ha dado algún error mientras simulaba.

const Servidor := preload("res://pruebas/servidor_nucleo.gd")   # solo por su Oreja (cuenta los errores de Godot): no se arranca


func _init() -> void:
	# Un error de script no corta a quien llama (la función devuelve null y se sigue): se cuentan, y si hay alguno, se dice
	var oreja := Servidor.Oreja.new()
	OS.add_logger(oreja)
	_simular()
	OS.remove_logger(oreja)
	if oreja.errores:
		print("Godot ha dado %d errores mientras simulaba (están más arriba): las tablas no valen." % oreja.errores)
	quit(1 if oreja.errores else 0)


func _simular() -> void:
	var K: Dictionary = Lumen.CONFIG.sim
	var t0 := Time.get_ticks_msec()
	var filas := Lumen.runSim()
	var ms := Time.get_ticks_msec() - t0

	print("LUMEN · simulación · v" + Lumen.CONFIG.version)
	print(Js.texto(K.partidas) + " partidas por estrategia · autojugador simple · tope de " + Js.texto(K.maxDias) + " días · " + str(ms) + " ms")
	print("")
	# Mismas columnas, en el mismo orden y con los mismos títulos que la tabla de la página
	_tabla(["Estrategia", "Media de días", "Mediana", "% torre", "% despido", "% hambre/sed", "% llega a " + Js.texto(K.maxDias), "Chelines ganados (media)", "Chelines por noche", "% de noches a oscuras", "Reputación final (media)", "Puntuación media"],
		filas.map(func(f: Dictionary) -> Array: return [f.estrategia, f.mediaDias, f.mediana, f.pctTorre, f.pctDespido, f.pctHambre, f.pctLimite, f.dineroGanado, f.dineroPorNoche, f.pctApagadas, f.repFinal, f.puntos]))

	print("")
	t0 = Time.get_ticks_msec()
	var campana := Lumen.runSimCampana()
	ms = Time.get_ticks_msec() - t0
	print("Campaña · un año (" + Js.texto(Lumen.CONFIG.calendario.diasPorAnio) + " días) · las mismas " + Js.texto(K.partidas) + " partidas por estrategia · " + str(ms) + " ms")
	print("")
	_tabla(["Estrategia", "Media de días", "% llega a primavera", "% llega a verano", "% llega a otoño", "% llega a invierno", "% termina el año", "% torre", "% despido", "% hambre/sed"],
		campana.map(func(f: Dictionary) -> Array: return [f.estrategia, f.mediaDias, f.pctPrimavera, f.pctVerano, f.pctOtono, f.pctInvierno, f.pctContrato, f.pctTorre, f.pctDespido, f.pctHambre]))


## Pinta una tabla de texto: la estrategia (primera columna) a la izquierda; las cifras, a la derecha.
func _tabla(cab: Array, filas: Array) -> void:
	var celdas: Array = filas.map(func(fila: Array) -> Array: return fila.map(func(x: Variant) -> String: return Js.texto(x)))
	var ancho := []
	for i in cab.size():
		var n: int = cab[i].length()
		for fila: Array in celdas:
			n = maxi(n, fila[i].length())
		ancho.append(n)
	var linea := func(fila: Array) -> String:
		var trozos := PackedStringArray()
		for i in fila.size():
			trozos.append(fila[i].rpad(ancho[i]) if i == 0 else fila[i].lpad(ancho[i]))
		return "  ".join(trozos)
	print(linea.call(cab))
	print("  ".join(PackedStringArray(ancho.map(func(n: int) -> String: return "-".repeat(n)))))
	for fila: Array in celdas:
		print(linea.call(fila))
