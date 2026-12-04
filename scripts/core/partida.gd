class_name Partida
## ----------------------------- PARTIDA ----------------------------
## Crear una partida, puntuarla, acabarla y resumirla; y la reputación (que puede acabarla).
## Igual que src/core/partida.ts del núcleo web, menos lo de poner al día las partidas guardadas con versiones anteriores
## (versionAnterior, migrarPartida, migrarHistorial): en Godot no hay partidas antiguas que migrar.
##
## El estado de la partida es un Dictionary con las claves de la interfaz Estado de TypeScript, en el orden en que las
## pone newGame. accionesDia no está hasta que empieza el primer día (la pone empezarDia): es una clave que no existe,
## no un null.


## Crea una partida nueva. Devuelve el estado completo (serializable). El modo no cambia nada del primer día: con la misma
## semilla, la campaña y el infinito empiezan igual.
## S.rng nace como la semilla sin signo (semilla >>> 0; la 0 pasa a 1); desde la primera tirada, Azar.rand lo deja con signo.
static func newGame(semilla: int, modo: Variant = "infinito") -> Dictionary:
	var I: Dictionary = Config.CONFIG.inicio
	var sin_signo := Js.u32(semilla)
	var S := {
		"v": Config.CONFIG.version, "semilla": sin_signo, "rng": sin_signo if sin_signo else 1,
		"modo": "campana" if modo is String and modo == "campana" else "infinito",
		"dia": 0, "noches": 0, "anio": 1, "capitulo": 1, "fase": "inicio",
		"combustible": I.combustible, "comida": I.comida, "agua": I.agua, "municion": I.municion,
		"materiales": I.materiales, "medicinas": I.medicinas, "dinero": I.dinero,
		"reputacion": I.reputacion, "vallas": I.vallas, "puertas": I.puertas, "torre": I.torre, "lampara": I.lampara,
		"notoriedad": 0, "cobroPendiente": 0, "luz": I.luz, "demanda": 1,
		"refuerzos": 0, "guardia": false,
		"barcoDia": Calendario.diaDelBarco(1), "retrasos": 0,
		"guardian": { "sinComer": 0, "sinBeber": 0, "heridoDias": 0 },
		"acciones": 0, "refugiados": [], "sigId": 1,
		"hoy": { "lluvia": false, "niebla": false, "bancoPeces": false, "hordaExtra": 0, "radio": false, "cocina": false, "guardiaSinCenar": false },
		"llegadas": [], "muelle": [], "evento": null, "barco": null, "apagadaAnoche": false, "apagadasCapitulo": 0, "diario": [],
		"informe": [], "registro": [], "despedido": false, "fin": null, "mudo": false,
		"stats": { "adultosEmbarcados": 0, "ninosEmbarcados": 0, "ganado": 0, "muertos": 0, "echados": 0, "marchados": 0,
				"acogidos": 0, "rechazados": 0, "transformaciones": 0, "asaltosConDano": 0,
				"nochesCumple": 0, "nochesPorDebajo": 0, "nochesApagada": 0, "naufragios": 0 }
	}
	for i in I.refugiadosAdultos:
		S.refugiados.append(Refugiados.crearRefugiado(S, { "adulto": true, "sano": true }))
	return S


static func puntuacion(S: Dictionary) -> float:
	var P: Dictionary = Config.CONFIG.puntuacion
	return S.noches * P.porDia + S.stats.adultosEmbarcados * P.porAdulto + S.stats.ninosEmbarcados * P.porNino


## Acaba la partida. causa: "despido", "hambre", "sed", "torre" o "contrato". Devuelve el propio estado.
static func terminar(S: Dictionary, causa: String) -> Dictionary:
	S.fin = { "causa": causa, "dias": S.noches, "adultos": S.stats.adultosEmbarcados, "ninos": S.stats.ninosEmbarcados, "puntos": puntuacion(S) }
	S.fase = "fin"
	return S


## Resumen de una partida para el historial (v0.4): cifras globales y el registro de cada noche.
static func resumenPartida(S: Dictionary, fecha: Variant = null) -> Dictionary:
	var E: Dictionary = S.stats
	var conLuz: Array = S.diario.filter(func(n: Dictionary) -> bool: return n.luz != null)
	var suma: Variant = 0
	for n: Dictionary in conLuz:
		suma += n.luz
	return {
		"fecha": fecha if fecha else "", "version": Config.CONFIG.version, "semilla": S.semilla, "modo": S.modo,
		"dias": S.noches, "puntos": puntuacion(S), "causa": S.fin.causa if S.fin != null else "en curso", "capitulo": S.capitulo,
		"acogidos": E.acogidos, "rechazados": E.rechazados, "echados": E.echados, "muertos": E.muertos, "marchados": E.marchados,
		"adultosEmbarcados": E.adultosEmbarcados, "ninosEmbarcados": E.ninosEmbarcados,
		"dineroGanado": E.ganado,
		"luzMedia": Js.div(Js.round(Js.div(suma, conLuz.size()) * 100), 100) if not conLuz.is_empty() else 0,
		"nochesSobreDemanda": E.nochesCumple, "nochesBajoDemanda": E.nochesPorDebajo, "nochesApagada": E.nochesApagada,
		"asaltosConDano": E.asaltosConDano, "transformaciones": E.transformaciones,
		"diario": S.diario.duplicate()   # otra lista con las mismas notas dentro, como el slice() del original
	}


## Cambia la reputación (la tocan el naufragio, el barco y la noche). Si llega a cero, la Compañía despide al guardián.
static func cambiarRep(S: Dictionary, d: Variant) -> void:
	S.reputacion = Azar.clamp(S.reputacion + d, 0, Config.CONFIG.limites.reputacion)
	if S.reputacion <= 0:
		S.despedido = true
